import { NextResponse } from "next/server";
import {
  getAuthenticatedOutcomeContext,
  trackOutcomeEvent,
} from "../../../../lib/fm-outcome-events-server";

export const runtime = "nodejs";

type TrackOutcomeBody = {
  eventType?: unknown;
  event_type?: unknown;
  source?: unknown;
  metadata?: unknown;
  createdAt?: unknown;
  created_at?: unknown;
};

export async function POST(request: Request) {
  const auth = await getAuthenticatedOutcomeContext(request);

  if ("error" in auth && auth.error) {
    const { body, status } = auth.error;
    return NextResponse.json(body, { status });
  }

  const body = (await request.json().catch(() => ({}))) as TrackOutcomeBody;
  const eventType =
    typeof body.eventType === "string"
      ? body.eventType
      : typeof body.event_type === "string"
        ? body.event_type
        : null;

  if (!eventType) {
    return NextResponse.json(
      { ok: false, error: "Missing outcome eventType." },
      { status: 400 },
    );
  }

  const metadata =
    body.metadata && typeof body.metadata === "object"
      ? (body.metadata as Record<string, unknown>)
      : {};
  const source =
    typeof body.source === "string" && body.source.trim()
      ? body.source.trim()
      : typeof metadata.source === "string"
        ? metadata.source
        : "reset_flow";
  const createdAt =
    typeof body.createdAt === "string"
      ? body.createdAt
      : typeof body.created_at === "string"
        ? body.created_at
        : undefined;

  try {
    const result = await trackOutcomeEvent(auth.userId, eventType, metadata, {
      source,
      createdAt,
      token: request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""),
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (issue) {
    console.error("[fm-outcomes] track failed", issue);
    return NextResponse.json(
      { ok: false, error: "Unable to track outcome event." },
      { status: 500 },
    );
  }
}
