import "server-only";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_NOTES_CHARS = 24_000;

export interface TopicItem {
  topic: string;
  importance: number;
}

export interface PaperConfig {
  totalMarks: number;
  difficulty: "easy" | "medium" | "hard" | string;
  mcqCount: number;
  shortCount: number;
  longCount: number;
}

export interface PaperQuestion {
  text: string;
  marks: number;
  type: "mcq" | "short" | "long";
  options?: string[];
  answer: string;
}

export interface PaperSection {
  title: string;
  questions: PaperQuestion[];
}

export interface GeneratedPaper {
  sections: PaperSection[];
}

function getGrokConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim();

  if (!apiKey) {
    throw new Error("Missing GROQ_API_KEY environment variable.");
  }
  if (!model) {
    throw new Error("Missing GROQ_MODEL environment variable.");
  }

  return { apiKey, model };
}

function truncateNotes(notes: string): string {
  const trimmed = notes.trim();
  if (!trimmed) {
    throw new Error("Notes cannot be empty.");
  }
  if (trimmed.length <= MAX_NOTES_CHARS) {
    return trimmed;
  }

  const slice = trimmed.slice(0, MAX_NOTES_CHARS);
  const lastNewline = slice.lastIndexOf("\n");
  const cutPoint = lastNewline > MAX_NOTES_CHARS * 0.8 ? lastNewline : MAX_NOTES_CHARS;
  return `${slice.slice(0, cutPoint).trimEnd()}\n\n[...notes truncated due to length]`;
}

async function callGrokJson<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const { apiKey, model } = getGrokConfig();

  let response: Response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    throw new Error(`Failed to reach xAI API: ${message}`);
  }

  if (response.status === 429) {
    const retryAfter = response.headers.get("retry-after");
    const waitHint = retryAfter ? ` Retry after ${retryAfter}s.` : "";
    throw new Error(`xAI API rate limit exceeded.${waitHint} Please try again shortly.`);
  }

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const errBody = await response.json();
      detail = errBody?.error?.message || errBody?.message || detail;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(`xAI API error (${response.status}): ${detail}`);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("Received invalid JSON response from xAI API.");
  }

  const content = (data as { choices?: Array<{ message?: { content?: string } }> })
    ?.choices?.[0]?.message?.content;

  if (!content || typeof content !== "string") {
    throw new Error("xAI API returned an empty completion.");
  }

  try {
    return JSON.parse(content) as T;
  } catch {
    throw new Error("xAI API returned malformed JSON in completion content.");
  }
}

/**
 * Analyzes study notes and returns a list of important topics scored 1-10.
 */
export async function analyzeNotes(notes: string): Promise<TopicItem[]> {
  const safeNotes = truncateNotes(notes);

  const systemPrompt = [
    "You are an expert academic curriculum analyst.",
    "Extract the most important topics from the provided study notes.",
    "Return ONLY valid JSON matching this exact shape:",
    '{"topics": [{"topic": "string", "importance": number}]}',
    "Importance must be an integer from 1 (least important) to 10 (most important).",
  ].join(" ");

  const result = await callGrokJson<{ topics?: unknown }>(
    systemPrompt,
    `Analyze these notes and list the key topics:\n\n${safeNotes}`
  );

  if (!Array.isArray(result?.topics)) {
    throw new Error("Unexpected response format: missing topics array.");
  }

  return result.topics
    .filter(
      (item): item is { topic: string; importance: number } =>
        Boolean(item) &&
        typeof (item as TopicItem).topic === "string" &&
        typeof (item as TopicItem).importance === "number"
    )
    .map((item) => ({
      topic: item.topic.trim(),
      importance: Math.min(10, Math.max(1, Math.round(item.importance))),
    }))
    .filter((item) => item.topic.length > 0);
}

/**
 * Generates a structured student question paper from notes, topics, and config.
 */
export async function generateQuestionPaper(
  notes: string,
  topics: TopicItem[] | string[],
  config: PaperConfig
): Promise<GeneratedPaper> {
  const safeNotes = truncateNotes(notes);

  const topicList = topics
    .map((t) => (typeof t === "string" ? t : `${t.topic} (importance: ${t.importance}/10)`))
    .join(", ");

  const systemPrompt = [
    "You are an expert exam paper setter.",
    "Generate a balanced, accurate student question paper strictly based on the provided notes and topics.",
    "Return ONLY valid JSON matching this exact shape:",
    '{"sections": [{"title": "string", "questions": [{"text": "string", "marks": number, "type": "mcq" | "short" | "long", "options": ["string"], "answer": "string"}]}]}',
    "Include 'options' (4 choices) ONLY for 'mcq' questions. Omit 'options' for 'short' and 'long' questions.",
    "Ensure the sum of marks across all questions equals the requested totalMarks.",
  ].join(" ");

  const userPrompt = [
    `Configuration:`,
    `- Total Marks: ${config.totalMarks}`,
    `- Difficulty: ${config.difficulty}`,
    `- MCQ Count: ${config.mcqCount}`,
    `- Short Answer Count: ${config.shortCount}`,
    `- Long Answer Count: ${config.longCount}`,
    topicList ? `- Focus Topics: ${topicList}` : "",
    `\nStudy Notes:\n${safeNotes}`,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await callGrokJson<{ sections?: unknown }>(systemPrompt, userPrompt);

  if (!Array.isArray(result?.sections)) {
    throw new Error("Unexpected response format: missing sections array.");
  }

  const sections: PaperSection[] = result.sections
    .filter(
      (sec): sec is { title: string; questions: unknown[] } =>
        Boolean(sec) &&
        typeof (sec as PaperSection).title === "string" &&
        Array.isArray((sec as PaperSection).questions)
    )
    .map((sec) => ({
      title: sec.title.trim(),
      questions: sec.questions
        .filter(
          (q): q is PaperQuestion =>
            Boolean(q) &&
            typeof (q as PaperQuestion).text === "string" &&
            typeof (q as PaperQuestion).marks === "number" &&
            typeof (q as PaperQuestion).type === "string" &&
            typeof (q as PaperQuestion).answer === "string"
        )
        .map((q) => {
          const normalizedType =
            q.type === "mcq" || q.type === "short" || q.type === "long"
              ? q.type
              : "short";
          return {
            text: q.text.trim(),
            marks: q.marks,
            type: normalizedType,
            ...(normalizedType === "mcq" && Array.isArray(q.options)
              ? { options: q.options.map(String) }
              : {}),
            answer: q.answer.trim(),
          };
        }),
    }));

  if (sections.length === 0) {
    throw new Error("xAI API returned no valid question sections.");
  }

  return { sections };
}
