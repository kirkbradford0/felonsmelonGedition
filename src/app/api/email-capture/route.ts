// SPARKY EDITION - Email capture endpoint. Saves to Supabase email_subscribers table.
// Falls back gracefully when Supabase is not configured (dev/preview environments).
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const email =
    body && typeof body === "object" && "email" in body && typeof (body as Record<string, unknown>).email === "string"
      ? ((body as Record<string, string>).email).trim().toLowerCase()
      : "";

  const source =
    body && typeof body === "object" && "source" in body && typeof (body as Record<string, unknown>).source === "string"
      ? (body as Record<string, string>).source
      : "unknown";

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  }

  const client = getServerClient();

  if (!client) {
    // Dev / unconfigured — accept gracefully so the UI doesn't break.
    return NextResponse.json({ ok: true, stored: false, message: "Saved (Supabase not configured)." });
  }

  const { error } = await client.from("email_subscribers").upsert(
    { email, source, subscribed_at: new Date().toISOString() },
    { onConflict: "email" },
  );

  if (error) {
    return NextResponse.json({ error: "Could not save email." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, stored: true });
}
