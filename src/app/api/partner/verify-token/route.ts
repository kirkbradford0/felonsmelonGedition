import { NextResponse } from "next/server";

export const runtime = "nodejs";

type VerifyBody = {
  token?: unknown;
};

function getExpectedTokens() {
  const raw = process.env.PARTNER_ACCESS_TOKEN ?? process.env.FM_PARTNER_ACCESS_TOKEN ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as VerifyBody | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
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

  return NextResponse.json({ ok: true });
}