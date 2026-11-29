"use client";

import { useState } from "react";
import { downloadPaperPdf } from "@/lib/pdf";

export interface TopicChip {
  topic: string;
  importance: number;
}

export interface QuestionItem {
  text: string;
  marks: number;
  type: "mcq" | "short" | "long";
  options?: string[];
  answer: string;
}

export interface SectionItem {
  title: string;
  questions: QuestionItem[];
}

export interface PaperData {
  id?: string;
  title: string;
  topics: TopicChip[];
  questions: SectionItem[];
  config?: {
    totalMarks?: number;
    difficulty?: string;
  };
  created_at?: string;
}

export function PaperPreview({ paper }: { paper: PaperData }) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [includeAnswerKeyPdf, setIncludeAnswerKeyPdf] = useState(false);

  return (
    <div className="space-y-8">
      {paper.topics && paper.topics.length > 0 && (
        <section className="space-y-3 print:hidden">
          <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Detected Topics
          </h2>
          <div className="flex flex-wrap gap-2">
            {paper.topics.map((item, idx) => (
              <span
                key={`${item.topic}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700"
              >
                <span>{item.topic}</span>
                <span className="text-indigo-600 font-semibold">
                  {item.importance}/10
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-10 print:border-0 print:p-0">
        <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-neutral-900">
              {paper.title}
            </h2>
            <p className="text-sm text-neutral-500">
              {paper.config?.totalMarks ? `Total Marks: ${paper.config.totalMarks}` : ""}
              {paper.config?.totalMarks && paper.config?.difficulty ? " · " : ""}
              {paper.config?.difficulty
                ? `Difficulty: ${paper.config.difficulty.charAt(0).toUpperCase()}${paper.config.difficulty.slice(1)}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={() => setShowAnswers((prev) => !prev)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              {showAnswers ? "Hide Answers" : "Show Answers"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              Print
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs text-neutral-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAnswerKeyPdf}
                onChange={(e) => setIncludeAnswerKeyPdf(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-neutral-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>Include Answer Key</span>
            </label>
            <button
              type="button"
              onClick={() =>
                downloadPaperPdf(paper, { includeAnswerKey: includeAnswerKeyPdf })
              }
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
            >
              Download PDF
            </button>
          </div>
        </div>

        <div className="mt-8 space-y-8">
          {paper.questions.map((section, sIdx) => (
            <div key={`${section.title}-${sIdx}`} className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-neutral-800">
                {section.title}
              </h3>

              <ol className="space-y-5">
                {section.questions.map((q, qIdx) => (
                  <li key={qIdx} className="space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm leading-relaxed text-neutral-900">
                        <span className="mr-2 font-medium text-neutral-500">
                          {qIdx + 1}.
                        </span>
                        {q.text}
                      </p>
                      <span className="shrink-0 text-xs font-medium text-neutral-500">
                        [{q.marks} {q.marks === 1 ? "mark" : "marks"}]
                      </span>
                    </div>

                    {q.type === "mcq" && q.options && q.options.length > 0 && (
                      <ul className="grid grid-cols-1 gap-1.5 pl-5 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => (
                          <li
                            key={oIdx}
                            className="text-sm text-neutral-700"
                          >
                            <span className="mr-1.5 font-medium text-neutral-400">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            {opt}
                          </li>
                        ))}
                      </ul>
                    )}

                    {showAnswers && q.answer && (
                      <div className="ml-5 rounded-md bg-indigo-50/70 px-3 py-2 text-xs leading-relaxed text-indigo-950">
                        <span className="font-semibold text-indigo-700">
                          Answer:{" "}
                        </span>
                        {q.answer}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
