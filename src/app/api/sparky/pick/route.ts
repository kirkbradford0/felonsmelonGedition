// SPARKY EDITION - Records user preference pick for training data.
// Which response landed better becomes the label in the Layered training dataset.
import { NextResponse } from "next/server";
import { recordUserPick } from "../../../../lib/sparky-session-store";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const runId =
    body && typeof body === "object" && "runId" in body && typeof (body as Record<string, unknown>).runId === "string"
      ? (body as Record<string, string>).runId
      : "";

  const pick =
    body && typeof body === "object" && "pick" in body
      ? (body as Record<string, unknown>).pick
      : null;

  if (!runId || (pick !== "sparky" && pick !== "nikola")) {
    return NextResponse.json({ error: "runId and pick (sparky|nikola) required." }, { status: 400 });
  }

  await recordUserPick(runId, pick as "sparky" | "nikola");

  return NextResponse.json({ ok: true });
}
