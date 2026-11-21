import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getDeckSlides,
  logPartnerAccess,
  resolvePartnerToken,
} from "../../../../lib/partner/partner-tokens";

export const runtime = "nodejs";

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

type AccessBody = {
  token?: string;
  eventType?: "open" | "heartbeat" | "slide_view" | "close";
  slideIndex?: number;
  secondsElapsed?: number;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as AccessBody | null;
  const token = body?.token?.trim() ?? "";

  if (!token) {
    return NextResponse.json({ ok: false, error: "Token required." }, { status: 400 });
  }

  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ ok: false, error: "Partner access not configured." }, { status: 503 });
  }

  const resolved = await resolvePartnerToken(client, token);
  if (!resolved.ok) {
    return NextResponse.json({ ok: false, error: resolved.error }, { status: 401 });
  }

  const eventType = body?.eventType ?? "heartbeat";

  await logPartnerAccess(client, resolved.row.id, {
    event_type: eventType,
    slide_index: body?.slideIndex,
    seconds_elapsed: body?.secondsElapsed,
  });

  if (eventType === "open" || eventType === "heartbeat") {
    return NextResponse.json({
      ok: true,
      contactName: resolved.row.contact_name,
      contactOrg: resolved.row.contact_org,
      deckType: resolved.row.deck_type,
      expiresAt: resolved.row.expires_at,
      slides: getDeckSlides(resolved.row.deck_type),
    });
  }

  return NextResponse.json({ ok: true });
}