import { NextResponse } from "next/server";
import { STATE_PARTNER_DECK_SLIDES } from "../../../../lib/partner/partner-deck-slides";

export const runtime = "nodejs";

function getExpectedTokens() {
  const raw = process.env.PARTNER_ACCESS_TOKEN ?? process.env.FM_PARTNER_ACCESS_TOKEN ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export async function GET(request: Request) {
  const token = (request.headers.get("x-partner-token") ?? "").trim();
  const expected = getExpectedTokens();

  if (expected.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Partner access is not configured." },
      { status: 503 },
    );
  }

  if (!token || !expected.includes(token)) {
    return NextResponse.json({ ok: false, error: "Invalid access code." }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    slides: STATE_PARTNER_DECK_SLIDES,
  });
}