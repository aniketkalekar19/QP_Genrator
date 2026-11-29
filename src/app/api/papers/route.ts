import { NextResponse } from "next/server";
import { listPapersService } from "@/lib/paperService";

export async function GET() {
  try {
    const papers = await listPapersService();
    return NextResponse.json({ papers });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load papers.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
