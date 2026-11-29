"use client";

import { useState, useRef, useCallback } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PaperPreview, type PaperData } from "@/components/PaperPreview";

const MAX_RECOMMENDED_CHARS = 10_000;

// ── File text extraction ─────────────────────────────────────────────────────

function sanitizeExtracted(text: string): string {
  const t = text.trim();
  if (t.length < 50) throw new Error(
    "This PDF has no selectable text (it looks scanned). Please paste your notes or upload a text-based PDF."
  );
  if (/\bendobj\b/i.test(t) || /%PDF-/i.test(t) || /\/Filter\s*\/[A-Za-z]+/i.test(t))
    throw new Error("Extracted text contains raw PDF data. Please upload a clean, text-based PDF.");
  return t;
}

async function extractFile(file: File): Promise<string> {
  if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
    return (await file.text()).trim();
  }
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/extract", { method: "POST", body: fd });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? "Failed to extract PDF text.");
    return sanitizeExtracted(typeof data?.text === "string" ? data.text : "");
  }
  throw new Error("Unsupported file type. Please upload a .txt or .pdf file.");
}

function fmt(n: number) { return n.toLocaleString(); }

// ── FileChip ─────────────────────────────────────────────────────────────────

function FileChip({
  file, loading, onRemove,
}: { file: File; loading: boolean; onRemove: () => void }) {
  const kb = (file.size / 1024).toFixed(1);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs text-neutral-700">
      {loading ? (
        <svg className="h-3 w-3 animate-spin text-indigo-500" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      ) : (
        <svg className="h-3 w-3 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" />
        </svg>
      )}
      <span className="max-w-[160px] truncate">{file.name}</span>
      <span className="text-neutral-400">{kb} KB</span>
      <button type="button" onClick={onRemove} className="ml-0.5 text-neutral-400 hover:text-neutral-700">✕</button>
    </span>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [notes, setNotes] = useState("");
  const [totalMarks, setTotalMarks] = useState(50);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(5);
  const [longCount, setLongCount] = useState(2);

  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [condensedNotice, setCondensedNotice] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperData | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const chars = notes.length;
  const tokens = Math.round(chars / 4);
  const overLimit = chars > MAX_RECOMMENDED_CHARS;

  // ── File handling ──────────────────────────────────────────────────────────

  async function handleFile(picked: File) {
    setFile(picked);
    setError(null);
    setExtracting(true);
    try {
      const text = await extractFile(picked);
      setNotes(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file.");
      setFile(null);
    } finally {
      setExtracting(false);
    }
  }

  function onFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  }

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);
  const onDragLeave = useCallback(() => setDragging(false), []);
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function removeFile() {
    setFile(null);
    setNotes("");
    setError(null);
  }

  // ── Generate ───────────────────────────────────────────────────────────────

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) { setError("Please paste or upload your study notes first."); return; }
    setGenerating(true);
    setError(null);
    setCondensedNotice(null);
    setPaper(null);
    try {
      const res = await fetch("/api/papers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, totalMarks, difficulty, mcqCount, shortCount, longCount }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Failed to generate question paper.");
      setPaper(data.paper);
      setCondensedNotice(data.condensedNotice ?? null);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Something went wrong.";
      // Friendly messages for common API errors
      if (/token|too large|8000|TPM/i.test(raw))
        setError("Your notes are too long. Please shorten them and try again.");
      else if (/rate limit|429|too many/i.test(raw))
        setError("Too many requests — please wait a moment and try again.");
      else
        setError(raw);
    } finally {
      setGenerating(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 print:py-0">
        {!paper ? (
          <>
            {/* Hero */}
            <div className="mb-10 space-y-2 text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
                Turn your notes into a question paper
              </h1>
              <p className="text-base text-neutral-500">
                Paste or upload your study notes and get a structured exam paper in seconds.
              </p>
            </div>

            <form onSubmit={handleGenerate} className="space-y-6 print:hidden">
              {/* Upload row */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input ref={fileRef} type="file" accept=".txt,.pdf" className="hidden" onChange={onFileInput} />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={extracting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 shadow-sm transition-colors hover:bg-neutral-50 disabled:opacity-50"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Upload PDF / TXT
                  </button>

                  {file && (
                    <FileChip file={file} loading={extracting} onRemove={removeFile} />
                  )}

                  {notes && !file && (
                    <button
                      type="button"
                      onClick={() => { setNotes(""); setError(null); }}
                      className="text-sm text-neutral-400 hover:text-neutral-600"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Textarea with drag-and-drop */}
                <textarea
                  rows={9}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Or paste your lecture notes, chapter summary, or study material here…"
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  className={`w-full resize-y rounded-xl border p-4 text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${
                    dragging
                      ? "border-dashed border-indigo-400 bg-indigo-50/40"
                      : "border-neutral-200 bg-white focus:border-indigo-400"
                  }`}
                />

                {/* Character counter */}
                {chars > 0 && (
                  <p className={`text-right text-xs ${overLimit ? "font-medium text-amber-600" : "text-neutral-400"}`}>
                    {fmt(chars)} characters / ~{fmt(tokens)} tokens
                    {overLimit && " — notes will be condensed"}
                  </p>
                )}
              </div>

              {/* Settings card */}
              <div className="rounded-xl border border-neutral-200 p-5">
                <p className="mb-4 text-xs font-medium uppercase tracking-wider text-neutral-400">Paper Settings</p>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  {[
                    { label: "Total Marks", value: totalMarks, min: 1, max: 500, onChange: (v: number) => setTotalMarks(v) },
                    { label: "MCQ", value: mcqCount, min: 0, max: 50, onChange: (v: number) => setMcqCount(v) },
                    { label: "Short Answer", value: shortCount, min: 0, max: 50, onChange: (v: number) => setShortCount(v) },
                    { label: "Long Answer", value: longCount, min: 0, max: 20, onChange: (v: number) => setLongCount(v) },
                  ].map(({ label, value, min, max, onChange }) => (
                    <label key={label} className="space-y-1.5">
                      <span className="block text-xs font-medium text-neutral-500">{label}</span>
                      <input
                        type="number"
                        min={min}
                        max={max}
                        value={value}
                        onChange={(e) => onChange(Number(e.target.value))}
                        className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                    </label>
                  ))}

                  <label className="space-y-1.5">
                    <span className="block text-xs font-medium text-neutral-500">Difficulty</span>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                  <span className="mt-0.5 text-red-500">⚠</span>
                  <p className="flex-1 text-sm text-red-700">{error}</p>
                  <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-red-600">✕</button>
                </div>
              )}

              {/* Condensed notice */}
              {condensedNotice && (
                <p className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  ⚠ {condensedNotice}
                </p>
              )}

              {/* Generate button */}
              <button
                type="submit"
                disabled={generating || extracting || !notes.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {generating ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Generating Paper…
                  </>
                ) : (
                  "Generate Question Paper"
                )}
              </button>
            </form>
          </>
        ) : (
          <PaperPreview paper={paper} onGenerateAgain={() => { setPaper(null); setCondensedNotice(null); }} />
        )}
      </main>

      <Footer />
    </div>
  );
}
