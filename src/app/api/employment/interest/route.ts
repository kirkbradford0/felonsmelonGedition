import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import {
  HONEST_EMPLOYMENT_NOTICE,
  validateEmploymentInterest,
} from "../../../../lib/member-workflows/schema";
import {
  isMemberWritesEnabled,
  MEMBER_WRITES_GATED_MESSAGE,
} from "../../../../lib/member-workflows/gate";
import {
  jsonError,
  readJsonBody,
  writeAuditEvent,
} from "../../../../lib/member-workflows/server";

export const runtime = "nodejs";

const EMPLOYMENT_INTEREST_SELECT = [
  "id",
  "user_id",
  "status",
  "desired_roles",
  "skills",
  "work_interests",
  "availability",
  "transportation",
  "location",
  "preferred_contact_method",
  "note",
  "submitted_at",
  "created_at",
  "updated_at",
].join(",");

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const { data, error } = await auth.client
    .from("employment_interests")
    .select(EMPLOYMENT_INTEREST_SELECT)
    .eq("user_id", auth.userId)
    .in("status", ["draft", "submitted"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return jsonError("Could not load your employment interest.", 500);
  }

  return NextResponse.json({
    ok: true,
    interest: data ?? null,
    notice: HONEST_EMPLOYMENT_NOTICE,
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

  const validation = validateEmploymentInterest(await readJsonBody(request));

  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: validation.errors[0] ?? "Check the form and try again.",
        details: validation.errors,
      },
      { status: 400 },
    );
  }

  const interest = validation.value;
  const now = new Date().toISOString();

  const existing = await auth.client
    .from("employment_interests")
    .select("id,status")
    .eq("user_id", auth.userId)
    .in("status", ["draft", "submitted"])
    .maybeSingle();

  if (existing.error) {
    return jsonError("Could not read your saved employment interest.", 500);
  }

  const existingRow = (existing.data ?? null) as unknown as {
    id: string;
    status: string;
  } | null;

  const payload = {
    user_id: auth.userId,
    status: interest.submit ? ("submitted" as const) : ("draft" as const),
    desired_roles: interest.desiredRoles,
    skills: interest.skills,
    work_interests: interest.workInterests,
    availability: interest.availability,
    transportation: interest.transportation,
    location: interest.location,
    preferred_contact_method: interest.preferredContactMethod,
    note: interest.note || null,
    submitted_at: interest.submit ? now : null,
  };

  const query = existingRow?.id
    ? auth.client
        .from("employment_interests")
        .update(payload)
        .eq("id", existingRow.id)
        .eq("user_id", auth.userId)
    : auth.client.from("employment_interests").insert(payload);

  const { data, error } = await query
    .select(EMPLOYMENT_INTEREST_SELECT)
    .single();

  if (error || !data) {
    return jsonError("Could not save your employment interest. Try again.", 500);
  }

  const savedRow = data as unknown as { id: string; status: string };

  await writeAuditEvent(auth.client, auth.userId, {
    action: interest.submit
      ? "employment_interest_submitted"
      : "employment_interest_draft_saved",
    entityType: "employment_interests",
    entityId: savedRow.id,
    detail: {
      status: savedRow.status,
      desiredRoleCount: interest.desiredRoles.length,
      skillCount: interest.skills.length,
    },
  });

  return NextResponse.json({
    ok: true,
    interest: data,
    submitted: interest.submit,
    warnings: validation.warnings,
    notice: HONEST_EMPLOYMENT_NOTICE,
  });
}
