import { NextResponse } from "next/server";

export const runtime = "nodejs";

type VerifyBody = {
  pin?: unknown;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as VerifyBody | null;
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
  const expected = (process.env.INVESTOR_PIN ?? "").trim();

  if (!expected) {
    return NextResponse.json(
      { ok: false, error: "Investor access is not configured." },
      { status: 503 },
    );
  }

  if (!pin || pin !== expected) {
    return NextResponse.json({ ok: false, error: "Invalid PIN." }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}