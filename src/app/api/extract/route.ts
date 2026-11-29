import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "No PDF file uploaded. Please provide a file in the form data." },
        { status: 400 }
      );
    }

    // Read the file as an ArrayBuffer, never as text
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractedText = "";
    let parser: InstanceType<typeof PDFParse> | null = null;

    try {
      parser = new PDFParse({ data: buffer });
      const result = await parser.getText();

      // Extract text from pages or overall text, joining pages with newlines
      if (Array.isArray(result?.pages) && result.pages.length > 0) {
        extractedText = result.pages
          .map((p: { text?: string }) => (typeof p.text === "string" ? p.text.trim() : ""))
          .filter(Boolean)
          .join("\n\n");
      } else if (typeof result?.text === "string") {
        extractedText = result.text.trim();
      }
    } catch (parseErr) {
      const msg = parseErr instanceof Error ? parseErr.message : "Failed to parse PDF";
      return NextResponse.json(
        { error: `Could not parse PDF file: ${msg}` },
        { status: 400 }
      );
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }

    const trimmed = extractedText.trim();

    // 1. Check if PDF yields almost no text (scanned / image-only)
    if (trimmed.length < 50) {
      return NextResponse.json(
        {
          error:
            "This PDF has no selectable text (it looks scanned). Please paste your notes or upload a text-based PDF.",
        },
        { status: 400 }
      );
    }

    // 2. Sanity check: check for raw PDF markers or excessive non-printable chars
    if (
      /\bendobj\b/i.test(trimmed) ||
      /%PDF-/i.test(trimmed) ||
      /\/Filter\s*\/[A-Za-z0-9]+/i.test(trimmed) ||
      /\bxref\b/i.test(trimmed) ||
      /\bstream\s*[\r\n]/i.test(trimmed)
    ) {
      return NextResponse.json(
        {
          error:
            "Extracted text appears to contain raw PDF syntax or corrupted data. Please upload a clean, text-based PDF or paste your notes directly.",
        },
        { status: 400 }
      );
    }

    // Check non-printable character ratio (excluding normal whitespace)
    let nonPrintableCount = 0;
    for (let i = 0; i < trimmed.length; i++) {
      const code = trimmed.charCodeAt(i);
      if (
        (code < 32 && code !== 9 && code !== 10 && code !== 13) ||
        (code >= 127 && code < 160)
      ) {
        nonPrintableCount++;
      }
    }

    const nonPrintableRatio = nonPrintableCount / trimmed.length;
    if (nonPrintableRatio > 0.05) {
      return NextResponse.json(
        {
          error:
            "Extracted text contains excessive binary/unreadable characters. Please paste your notes or upload a text-based PDF.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ text: trimmed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to extract text from PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
