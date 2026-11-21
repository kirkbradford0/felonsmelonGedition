// Public unsubscribe. One-click POST only (RFC 8058 receiver shape): the GET
// page renders a confirmation button; link-scanner pre-fetches never
// unsubscribe anyone. Tokens are opaque, single-use, and the resulting
// suppression is permanent.
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// The token store lives in the operator world (fm-outreach). Shared instance
// note: in a multi-instance deploy this route must read the same store - a
// documented pre-requisite for real sends (see LAUNCH_STATUS).
export async function POST(request: Request) {
  const { unsubscribeWithTokenForRuntime } = await import(
    "../../../../lib/fm-outreach-runtime"
  );
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }
  const token =
    body && typeof body === "object" && "token" in body && typeof (body as { token: unknown }).token === "string"
      ? (body as { token: string }).token
      : "";

  if (!token || !/^[0-9a-f]{8,64}$/i.test(token)) {
    return NextResponse.json({ ok: false, error: "Valid token required." }, { status: 400 });
  }

  const result = unsubscribeWithTokenForRuntime(token);
  if (!result.ok) {
    // Deliberately generic: unknown token could be expired/unknown/already used.
    return NextResponse.json({ ok: false, error: "This unsubscribe link is no longer active. If you received mail recently, reply STOP to that message instead." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}