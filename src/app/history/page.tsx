"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PaperData } from "@/components/PaperPreview";

export default function HistoryPage() {
  const [papers, setPapers] = useState<PaperData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPapers() {
      try {
        const res = await fetch("/api/papers");
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load history.");
        }
        setPapers(data.papers ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load history.");
      } finally {
        setLoading(false);
      }
    }

    loadPapers();
  }, []);

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-neutral-900"
        >
          Paper<span className="text-indigo-600">Gen</span>
        </Link>
        <Link
          href="/"
          className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
        >
          New Paper
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-20 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
          History
        </h1>

        {loading && (
          <p className="text-sm text-neutral-500">Loading past papers...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && papers.length === 0 && (
          <div className="rounded-xl border border-neutral-200 p-8 text-center">
            <p className="text-sm text-neutral-500">
              No question papers generated yet.
            </p>
            <Link
              href="/"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Generate your first paper
            </Link>
          </div>
        )}

        {!loading && !error && papers.length > 0 && (
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
            {papers.map((paper) => {
              const dateStr = paper.created_at
                ? new Date(paper.created_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "";

              return (
                <li key={paper.id}>
                  <Link
                    href={`/history/${paper.id}`}
                    className="flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-neutral-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-neutral-900">
                        {paper.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {paper.config?.totalMarks
                          ? `${paper.config.totalMarks} marks`
                          : ""}
                        {paper.config?.totalMarks && paper.config?.difficulty
                          ? " · "
                          : ""}
                        {paper.config?.difficulty
                          ? `${paper.config.difficulty.charAt(0).toUpperCase()}${paper.config.difficulty.slice(1)}`
                          : ""}
                      </p>
                    </div>
                    {dateStr && (
                      <span className="text-xs text-neutral-400">
                        {dateStr}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
