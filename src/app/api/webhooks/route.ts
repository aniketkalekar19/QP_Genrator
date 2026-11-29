import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { VALID_WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/webhooks";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const [{ data: webhooks, error: whErr }, { data: logs, error: logErr }] =
      await Promise.all([
        supabase
          .from("pg_webhooks")
          .select("id, url, events, is_active, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("pg_webhook_logs")
          .select("id, webhook_id, event, status_code, created_at")
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    if (whErr) {
      return NextResponse.json({ error: whErr.message }, { status: 500 });
    }
    if (logErr) {
      return NextResponse.json({ error: logErr.message }, { status: 500 });
    }

    return NextResponse.json({
      webhooks: webhooks ?? [],
      logs: logs ?? [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load webhooks.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const url = typeof body?.url === "string" ? body.url.trim() : "";

    try {
      new URL(url);
    } catch {
      return NextResponse.json(
        { error: "Please enter a valid HTTP/HTTPS URL." },
        { status: 400 }
      );
    }

    const events = Array.isArray(body?.events)
      ? body.events.filter((e: unknown): e is WebhookEvent =>
          VALID_WEBHOOK_EVENTS.includes(e as WebhookEvent)
        )
      : [];

    if (events.length === 0) {
      return NextResponse.json(
        { error: "Select at least one event." },
        { status: 400 }
      );
    }

    const secret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
    const supabase = getSupabaseServerClient();

    const { data, error } = await supabase
      .from("pg_webhooks")
      .insert({
        url,
        secret,
        events,
        is_active: true,
      })
      .select("id, url, secret, events, is_active, created_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create webhook." },
        { status: 500 }
      );
    }

    return NextResponse.json({ webhook: data }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create webhook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Webhook id is required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("pg_webhooks").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete webhook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
