import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();

    const { data, error } = await supabase
      .from("pg_api_keys")
      .update({ is_active: false })
      .eq("id", id)
      .select("id, name, key_prefix, is_active, created_at, last_used_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "API key not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ key: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to revoke API key.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
