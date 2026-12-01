import { NextResponse } from "next/server";
import {
  applyGodsEyeFactDecisionInDb,
  loadGodsEyeUserRepositoryState,
  recordPrivacyAuditEvent,
  resolveGodsEyeApiSession,
  updateConsentGrantInDb,
  upsertGodsEyeFacts,
} from "../../../../lib/gods-eye/context-repository";
import {
  type FactReviewDecision,
  type GodsEyeConsentScope,
  type GodsEyeFact,
} from "../../../../lib/gods-eye/context-types";
import {
  buildGodsEyeEvent,
  eventNameForReviewAction,
} from "../../../../lib/gods-eye/event-contracts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await resolveGodsEyeApiSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in to access God's Eye context." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const cityFilter = searchParams.get("city") ?? undefined;

  if (session.kind === "local_pilot_fallback") {
    return NextResponse.json({
      ok: true,
      storageMode: "local_pilot_fallback",
      userId: session.userId,
      facts: [],
      consents: null,
      dbResources: [],
    });
  }

  const state = await loadGodsEyeUserRepositoryState(session.client, session.userId, cityFilter);
  await recordPrivacyAuditEvent(
    session.userId,
    buildGodsEyeEvent("gods_eye_context_loaded", {
      extra: { factCount: state.facts.length, resourceCount: state.dbResources.length },
    }),
  );

  return NextResponse.json({
    ok: true,
    storageMode: "supabase_rls",
    userId: session.userId,
    ...state,
  });
}

type PostBody =
  | { kind: "sync_facts"; facts: GodsEyeFact[] }
  | { kind: "review_fact"; decision: FactReviewDecision }
  | { kind: "set_consent"; scope: GodsEyeConsentScope; granted: boolean };

export async function POST(request: Request) {
  const session = await resolveGodsEyeApiSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in to update God's Eye context." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as PostBody | null;
  if (!body || typeof body !== "object" || !("kind" in body)) {
    return NextResponse.json({ ok: false, error: "Invalid context mutation payload." }, { status: 400 });
  }

  if (session.kind === "local_pilot_fallback") {
    return NextResponse.json({
      ok: true,
      storageMode: "local_pilot_fallback",
      persistedRemote: false,
    });
  }

  if (body.kind === "sync_facts" && Array.isArray(body.facts)) {
    await upsertGodsEyeFacts(session.client, session.userId, body.facts);
    await recordPrivacyAuditEvent(
      session.userId,
      buildGodsEyeEvent("gods_eye_context_loaded", {
        extra: { syncedFacts: body.facts.length },
      }),
    );
  } else if (body.kind === "review_fact" && body.decision?.factId) {
    await applyGodsEyeFactDecisionInDb(session.client, session.userId, body.decision);
    await recordPrivacyAuditEvent(
      session.userId,
      buildGodsEyeEvent(eventNameForReviewAction(body.decision.action), {
        extra: { hasCorrection: Boolean(body.decision.correctedLabel) },
      }),
    );
  } else if (body.kind === "set_consent" && body.scope) {
    await updateConsentGrantInDb(session.client, session.userId, body.scope, Boolean(body.granted));
    await recordPrivacyAuditEvent(
      session.userId,
      buildGodsEyeEvent("gods_eye_consent_updated", {
        consentScope: body.scope,
        granted: Boolean(body.granted),
      }),
    );
  } else {
    return NextResponse.json({ ok: false, error: "Unsupported context mutation kind." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    storageMode: "supabase_rls",
    persistedRemote: true,
  });
}
