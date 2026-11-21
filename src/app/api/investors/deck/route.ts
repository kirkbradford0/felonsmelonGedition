import { NextResponse } from "next/server";
import { getSupabaseServiceClient } from "../../../../lib/supabase/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const pin = request.headers.get("x-investor-pin")?.trim() ?? "";
  const expected = (process.env.INVESTOR_PIN ?? "").trim();

  if (!expected || pin !== expected) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Deck unavailable." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("pitch_deck")
    .select("id, slide_order, slide_title, slide_content, slide_type, updated_at")
    .eq("is_active", true)
    .order("slide_order", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, slides: data ?? [] });
}