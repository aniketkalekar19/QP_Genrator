import { NextResponse } from "next/server";
import { sendTestWebhook } from "@/lib/webhooks";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const webhookId =
      typeof body?.webhook_id === "string" ? body.webhook_id.trim() : undefined;

    const result = await sendTestWebhook(webhookId);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send test webhook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
