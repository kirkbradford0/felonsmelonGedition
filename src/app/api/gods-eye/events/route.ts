import { NextResponse } from "next/server";
import {
  recordPrivacyAuditEvent,
  resolveGodsEyeApiSession,
} from "../../../../lib/gods-eye/context-repository";
import {
  buildGodsEyeEvent,
  GODS_EYE_EVENT_NAMES,
  type GodsEyeEventName,
} from "../../../../lib/gods-eye/event-contracts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await resolveGodsEyeApiSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized event submission." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    eventType?: string;
    metadata?: Record<string, unknown>;
  } | null;

  const eventType = body?.eventType as GodsEyeEventName | undefined;
  if (!eventType || !GODS_EYE_EVENT_NAMES.includes(eventType)) {
    return NextResponse.json({ ok: false, error: "Unknown God's Eye event type." }, { status: 400 });
  }

  const serialized = buildGodsEyeEvent(eventType, {
    extra: body?.metadata ?? {},
  });

  const persisted =
    session.kind === "supabase_rls"
      ? await recordPrivacyAuditEvent(session.userId, serialized)
      : false;

  return NextResponse.json({
    ok: true,
    storageMode: session.kind,
    persisted,
    event: serialized,
  });
}
