import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import {
  NARRATIVE_PRIVACY_NOTICE,
  SPINGO_STATEMENT_VERSION,
  validateNarrativeAction,
  validateNarrativeSave,
} from "../../../../lib/member-workflows/schema";
import {
  isMemberWritesEnabled,
  MEMBER_WRITES_GATED_MESSAGE,
} from "../../../../lib/member-workflows/gate";
import {
  isUuid,
  jsonError,
  NARRATIVE_SUMMARY_SELECT,
  readJsonBody,
  toNarrativeSummary,
  writeAuditEvent,
  type NarrativeSummaryRowLike,
} from "../../../../lib/member-workflows/server";

export const runtime = "nodejs";

const NARRATIVE_FULL_SELECT = [
  NARRATIVE_SUMMARY_SELECT,
  "draft_data",
  "generated_text",
  "shared_at",
].join(",");

type NarrativeFullRow = NarrativeSummaryRowLike & {
  draft_data: Record<string, unknown>;
  generated_text: string | null;
  shared_at: string | null;
};

function toNarrative(row: NarrativeFullRow) {
  return {
    ...toNarrativeSummary(row),
    draftData: row.draft_data,
    generatedText: row.generated_text,
    sharedAt: row.shared_at,
  };
}

type RouteContext = { params: Promise<{ id: string }> };

async function loadOwnedNarrative(
  request: Request,
  context: RouteContext,
  select: string,
) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return { error: jsonError(error.message, error.status) } as const;
  }

  const { id } = await context.params;

  if (!isUuid(id)) {
    return { error: jsonError("Narrative not found.", 404) } as const;
  }

  const { data, error } = await auth.client
    .from("narratives")
    .select(select)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error) {
    return { error: jsonError("Could not load this narrative.", 500) } as const;
  }

  if (!data) {
    return { error: jsonError("Narrative not found.", 404) } as const;
  }

  return {
    auth,
    id,
    row: data as unknown as NarrativeFullRow,
  } as const;
}

export async function GET(request: Request, context: RouteContext) {
  const result = await loadOwnedNarrative(request, context, NARRATIVE_FULL_SELECT);

  if ("error" in result) {
    return result.error;
  }

  return NextResponse.json({
    ok: true,
    narrative: toNarrative(result.row as NarrativeFullRow),
    privacyNotice: NARRATIVE_PRIVACY_NOTICE,
  });
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isMemberWritesEnabled()) {
    return jsonError(MEMBER_WRITES_GATED_MESSAGE, 503);
  }

  const result = await loadOwnedNarrative(
    request,
    context,
    "id,current_revision,status",
  );

  if ("error" in result) {
    return result.error;
  }

  const validation = validateNarrativeSave(await readJsonBody(request));

  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: validation.errors[0] ?? "Could not save this draft.",
        details: validation.errors,
      },
      { status: 400 },
    );
  }

  const save = validation.value;
  const currentRevision = Number(result.row.current_revision ?? 0);
  const nextRevision = currentRevision + 1;
  const now = new Date().toISOString();

  const narrativeUpdate: Record<string, unknown> = {
    draft_data: save.draftData,
    current_revision: nextRevision,
    title: save.title,
    narrative_type: save.narrativeType,
  };

  const { error: updateError } = await result.auth.client
    .from("narratives")
    .update(narrativeUpdate)
    .eq("id", result.id)
    .eq("user_id", result.auth.userId);

  if (updateError) {
    return jsonError("Could not save this draft. Try again.", 500);
  }

  const { error: revisionError } = await result.auth.client
    .from("narrative_revisions")
    .insert({
      narrative_id: result.id,
      user_id: result.auth.userId,
      revision_number: nextRevision,
      draft_data: save.draftData,
      reason: save.reason ?? "autosave",
    });

  if (revisionError) {
    // The draft itself is saved; surface a partial-save state rather than
    // pretending the revision history is intact.
    return NextResponse.json(
      {
        ok: false,
        error: "Draft saved, but the revision history could not be recorded.",
        saved: true,
        revision: nextRevision,
        savedAt: now,
      },
      { status: 500 },
    );
  }

  await writeAuditEvent(result.auth.client, result.auth.userId, {
    action: "narrative_draft_saved",
    entityType: "narratives",
    entityId: result.id,
    detail: { revision: nextRevision, reason: save.reason },
  });

  return NextResponse.json({
    ok: true,
    saved: true,
    id: result.id,
    revision: nextRevision,
    savedAt: now,
    privacyNotice: NARRATIVE_PRIVACY_NOTICE,
  });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isMemberWritesEnabled()) {
    return jsonError(MEMBER_WRITES_GATED_MESSAGE, 503);
  }

  const result = await loadOwnedNarrative(
    request,
    context,
    "id,current_revision,status,draft_data",
  );

  if ("error" in result) {
    return result.error;
  }

  const validation = validateNarrativeAction(await readJsonBody(request));

  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.errors[0] ?? "Unknown narrative action." },
      { status: 400 },
    );
  }

  const action = validation.value;
  const currentRevision = Number(result.row.current_revision ?? 0);
  const nextRevision = currentRevision + 1;
  const now = new Date().toISOString();
  const update: Record<string, unknown> = {
    current_revision: nextRevision,
  };
  let revisionReason: "complete" | "reopen" | "manual" = "manual";

  if (action.action === "complete") {
    update.status = "complete";
    update.generated_text = action.generatedText;
    update.generated_at = now;
    update.completed_at = now;
    if (action.title) {
      update.title = action.title;
    }
    revisionReason = "complete";
  } else if (action.action === "reopen") {
    update.status = "draft";
    update.completed_at = null;
    revisionReason = "reopen";
  } else if (action.action === "share") {
    update.is_shared = true;
    update.shared_at = now;
  } else {
    update.is_shared = false;
    update.shared_at = null;
  }

  const { error: updateError } = await result.auth.client
    .from("narratives")
    .update(update)
    .eq("id", result.id)
    .eq("user_id", result.auth.userId);

  if (updateError) {
    return jsonError("Could not update this narrative.", 500);
  }

  if (
    action.action === "complete" ||
    action.action === "reopen"
  ) {
    await result.auth.client.from("narrative_revisions").insert({
      narrative_id: result.id,
      user_id: result.auth.userId,
      revision_number: nextRevision,
      draft_data: result.row.draft_data ?? {},
      generated_text: action.generatedText ?? null,
      reason: revisionReason,
    });
  }

  if (action.action === "share" || action.action === "unshare") {
    await result.auth.client.from("consent_events").insert({
      user_id: result.auth.userId,
      event_type: "narrative_sharing",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: action.action === "share",
      source: "narrative_workspace",
    });
  }

  await writeAuditEvent(result.auth.client, result.auth.userId, {
    action: `narrative_${action.action}`,
    entityType: "narratives",
    entityId: result.id,
    detail: { revision: nextRevision },
  });

  return NextResponse.json({
    ok: true,
    id: result.id,
    action: action.action,
    revision: nextRevision,
    privacyNotice: NARRATIVE_PRIVACY_NOTICE,
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isMemberWritesEnabled()) {
    return jsonError(MEMBER_WRITES_GATED_MESSAGE, 503);
  }

  const result = await loadOwnedNarrative(
    request,
    context,
    "id,title",
  );

  if ("error" in result) {
    return result.error;
  }

  await writeAuditEvent(result.auth.client, result.auth.userId, {
    action: "narrative_deleted",
    entityType: "narratives",
    entityId: result.id,
    detail: { title: result.row.title },
  });

  const { error } = await result.auth.client
    .from("narratives")
    .delete()
    .eq("id", result.id)
    .eq("user_id", result.auth.userId);

  if (error) {
    return jsonError("Could not delete this narrative.", 500);
  }

  return NextResponse.json({ ok: true, deleted: true });
}
