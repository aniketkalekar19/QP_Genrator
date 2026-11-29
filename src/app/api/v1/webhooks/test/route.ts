import { authenticateApiKey } from "@/lib/apiKeyAuth";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import { sendTestWebhook } from "@/lib/webhooks";

export async function POST(request: Request) {
  const auth = await authenticateApiKey(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const webhookId =
      body && typeof body === "object" && typeof (body as { webhook_id?: unknown }).webhook_id === "string"
        ? (body as { webhook_id: string }).webhook_id.trim()
        : undefined;

    const result = await sendTestWebhook(webhookId);
    return apiSuccess(result, 200);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send test webhook.";
    return apiError(message, 500);
  }
}
