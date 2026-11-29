import { NextResponse } from "next/server";
import { createRawApiKey } from "@/lib/apiKeyAuth";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("pg_api_keys")
      .select("id, name, key_prefix, is_active, created_at, last_used_at")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: `Failed to load API keys: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ keys: data ?? [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load API keys.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Key name is required." },
        { status: 400 }
      );
    }

    const { rawKey, keyHash, keyPrefix } = createRawApiKey();
    const supabase = getSupabaseServerClient();

    const { data, error } = await supabase
      .from("pg_api_keys")
      .insert({
        name,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        is_active: true,
      })
      .select("id, name, key_prefix, is_active, created_at, last_used_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Failed to create API key: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ rawKey, key: data }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create API key.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
