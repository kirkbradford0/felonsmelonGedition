import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../lib/api-auth";
import {
  getDefaultNarrativeDraftData,
  NARRATIVE_PRIVACY_NOTICE,
  NARRATIVE_LIMITS_NOTICE,
  validateNarrativeSave,
} from "../../../lib/member-workflows/schema";
import {
  isMemberWritesEnabled,
  MEMBER_WRITES_GATED_MESSAGE,
} from "../../../lib/member-workflows/gate";
import {
  jsonError,
  NARRATIVE_SUMMARY_SELECT,
  readJsonBody,
  toNarrativeSummary,
  writeAuditEvent,
  type NarrativeSummaryRowLike,
} from "../../../lib/member-workflows/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const { data, error } = await auth.client
    .from("narratives")
    .select(NARRATIVE_SUMMARY_SELECT)
    .eq("user_id", auth.userId)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) {
    return jsonError("Could not load your narratives.", 500);
  }

  return NextResponse.json({
    ok: true,
    narratives: ((data ?? []) as unknown as NarrativeSummaryRowLike[]).map(
      toNarrativeSummary,
    ),
    privacyNotice: NARRATIVE_PRIVACY_NOTICE,
    limitsNotice: NARRATIVE_LIMITS_NOTICE,
  });
}

export async function POST(request: Request) {
  if (!isMemberWritesEnabled()) {
    return jsonError(MEMBER_WRITES_GATED_MESSAGE, 503);
  }

  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const body = (await readJsonBody(request)) as Record<string, unknown> | null;
  const validation = validateNarrativeSave(
    body && body.draftData ? body : { draftData: getDefaultNarrativeDraftData(), ...(body ?? {}) },
  );

  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.errors[0] ?? "Could not start this draft." },
      { status: 400 },
    );
  }

  const save = validation.value;

  const { data, error } = await auth.client
    .from("narratives")
    .insert({
      user_id: auth.userId,
      title: save.title ?? "Untitled narrative",
      narrative_type: save.narrativeType ?? "general",
      draft_data: save.draftData,
      current_revision: 0,
    })
    .select(NARRATIVE_SUMMARY_SELECT)
    .single();

  if (error || !data) {
    return jsonError("Could not start your narrative draft. Try again.", 500);
  }

  await writeAuditEvent(auth.client, auth.userId, {
    action: "narrative_created",
    entityType: "narratives",
    entityId: (data as unknown as NarrativeSummaryRowLike).id,
    detail: { title: save.title, narrativeType: save.narrativeType },
  });

  return NextResponse.json({
    ok: true,
    narrative: toNarrativeSummary(data as unknown as NarrativeSummaryRowLike),
    privacyNotice: NARRATIVE_PRIVACY_NOTICE,
  });
}
