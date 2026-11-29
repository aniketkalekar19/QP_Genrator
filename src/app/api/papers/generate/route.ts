import { NextResponse } from "next/server";
import {
  createAndSavePaperService,
  validateNotes,
  validatePaperConfig,
  ValidationError,
} from "@/lib/paperService";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const payload = body as {
      notes?: unknown;
      title?: unknown;
      totalMarks?: unknown;
      difficulty?: unknown;
      distribution?: unknown;
      mcqCount?: unknown;
      shortCount?: unknown;
      longCount?: unknown;
    };

    const notes = validateNotes(payload.notes);
    const config = validatePaperConfig({
      totalMarks: payload.totalMarks,
      difficulty: payload.difficulty,
      distribution: payload.distribution,
      mcqCount: payload.mcqCount,
      shortCount: payload.shortCount,
      longCount: payload.longCount,
    });
    const title = typeof payload.title === "string" ? payload.title : undefined;

    const { paper, condensedNotice } = await createAndSavePaperService(notes, config, title);
    return NextResponse.json({ paper, condensedNotice });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message =
      err instanceof Error ? err.message : "Failed to generate question paper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
