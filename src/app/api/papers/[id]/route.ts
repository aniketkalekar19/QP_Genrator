import { NextResponse } from "next/server";
import { getPaperByIdService } from "@/lib/paperService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const paper = await getPaperByIdService(id);
    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }
    return NextResponse.json({ paper });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load paper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
