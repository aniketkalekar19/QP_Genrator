"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PaperPreview, type PaperData } from "@/components/PaperPreview";

export default function PaperDetailPage() {
  const params = useParams<{ id: string }>();
  const [paper, setPaper] = useState<PaperData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPaper() {
      try {
        const res = await fetch(`/api/papers/${params.id}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Paper not found.");
        }
        setPaper(data.paper);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load paper.");
      } finally {
        setLoading(false);
      }
    }

    if (params.id) {
      loadPaper();
    }
  }, [params.id]);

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
          Back to History
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-20 sm:px-6">
        {loading && (
          <p className="text-sm text-neutral-500">Loading paper...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {paper && <PaperPreview paper={paper} />}
      </main>
    </div>
  );
}
