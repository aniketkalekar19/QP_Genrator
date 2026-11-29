"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { PaperPreview, type PaperData } from "@/components/PaperPreview";

async function extractTextFromFile(file: File): Promise<string> {
  if (file.type === "text/plain" || file.name.endsWith(".txt")) {
    return await file.text();
  }

  // Basic client-side text extraction for uncompressed PDF text streams
  const buffer = await file.arrayBuffer();
  const raw = new TextDecoder("latin1").decode(buffer);
  const matches = raw.match(/\(([^()\\]{2,})\)/g);
  if (!matches || matches.length === 0) {
    throw new Error(
      "Could not extract readable text from this PDF. Please paste the notes directly or upload a .txt file."
    );
  }
  return matches
    .map((m) => m.slice(1, -1))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Home() {
  const [notes, setNotes] = useState("");
  const [totalMarks, setTotalMarks] = useState(50);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(5);
  const [longCount, setLongCount] = useState(2);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const extracted = await extractTextFromFile(file);
      setNotes(extracted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) {
      setError("Please paste or upload your study notes first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/papers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          totalMarks,
          difficulty,
          mcqCount,
          shortCount,
          longCount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to generate question paper.");
      }

      setPaper(data.paper);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-8 sm:px-6 print:hidden">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-neutral-900"
        >
          Paper<span className="text-indigo-600">Gen</span>
        </Link>
        <Link
          href="/history"
          className="text-sm font-medium text-neutral-500 transition-colors hover:text-neutral-900"
        >
          History
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-10 px-4 pb-20 sm:px-6">
        <form onSubmit={handleGenerate} className="space-y-5 print:hidden">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="notes"
                className="text-sm font-medium text-neutral-700"
              >
                Study Notes
              </label>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.pdf,text/plain,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700"
                >
                  Upload .txt / .pdf
                </button>
              </div>
            </div>

            <textarea
              id="notes"
              rows={8}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your lecture notes, chapter summary, or study material here..."
              className="w-full resize-y rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <label className="space-y-1">
              <span className="block text-xs font-medium text-neutral-500">
                Total Marks
              </span>
              <input
                type="number"
                min={1}
                max={500}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-xs font-medium text-neutral-500">
                Difficulty
              </span>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "easy" | "medium" | "hard")
                }
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-xs font-medium text-neutral-500">
                MCQ
              </span>
              <input
                type="number"
                min={0}
                max={50}
                value={mcqCount}
                onChange={(e) => setMcqCount(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-xs font-medium text-neutral-500">
                Short
              </span>
              <input
                type="number"
                min={0}
                max={50}
                value={shortCount}
                onChange={(e) => setShortCount(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </label>

            <label className="col-span-2 space-y-1 sm:col-span-1">
              <span className="block text-xs font-medium text-neutral-500">
                Long
              </span>
              <input
                type="number"
                min={0}
                max={20}
                value={longCount}
                onChange={(e) => setLongCount(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {loading ? "Generating Paper..." : "Generate"}
          </button>
        </form>

        {paper && <PaperPreview paper={paper} />}
      </main>
    </div>
  );
}
