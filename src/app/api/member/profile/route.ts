import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import {
  HONEST_EMPLOYMENT_NOTICE,
  isMemberProfileComplete,
  SPINGO_STATEMENT_VERSION,
  validateMemberProfile,
} from "../../../../lib/member-workflows/schema";
import {
  isMemberWritesEnabled,
  MEMBER_WRITES_GATED_MESSAGE,
} from "../../../../lib/member-workflows/gate";
import {
  ensureCommunicationPreferences,
  jsonError,
  MEMBER_PROFILE_SELECT,
  readJsonBody,
  writeAuditEvent,
} from "../../../../lib/member-workflows/server";
import type { MemberPath } from "../../../../types/member-workflows";

export const runtime = "nodejs";

function nextPathForPath(path: MemberPath | undefined) {
  if (path === "narrative") {
    return "/narrative";
  }

  if (path === "job" || path === "both") {
    return "/employment/interest";
  }

  return "/onboarding/start";
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const { data, error } = await auth.client
    .from("member_profiles")
    .select(MEMBER_PROFILE_SELECT)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error) {
    return jsonError("Could not load your member profile.", 500);
  }

  const profile = (data ?? null) as unknown as
    | { path?: MemberPath }
    | null;

  return NextResponse.json({
    ok: true,
    profile: data ?? null,
    nextPath: nextPathForPath(profile?.path),
    notice: HONEST_EMPLOYMENT_NOTICE,
  });
}

export async function PUT(request: Request) {
  if (!isMemberWritesEnabled()) {
    return jsonError(MEMBER_WRITES_GATED_MESSAGE, 503);
  }

  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const body = (await readJsonBody(request)) as Record<string, unknown> | null;
  const validation = validateMemberProfile(body);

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

  const profile = validation.value;
  const profileComplete = isMemberProfileComplete(profile);
  const warnings = [...validation.warnings];

  const { data, error } = await auth.client
    .from("member_profiles")
    .upsert(
      {
        user_id: auth.userId,
        path: profile.path,
        preferred_name: profile.preferredName,
        preferred_contact_method: profile.preferredContactMethod,
        contact_email: profile.contactEmail || null,
        contact_phone: profile.contactPhone || null,
        city: profile.city || null,
        state: profile.state || null,
        service_area: profile.serviceArea || null,
        skills: profile.skills,
        work_interests: profile.workInterests,
        availability: profile.availability,
        transportation: profile.transportation,
        transportation_notes: profile.transportationNotes || null,
        employment_narrative: profile.employmentNarrative || null,
        profile_complete: profileComplete,
      },
      { onConflict: "user_id" },
    )
    .select(MEMBER_PROFILE_SELECT)
    .single();

  if (error || !data) {
    return jsonError("Could not save your member profile. Try again.", 500);
  }

  await ensureCommunicationPreferences(auth.client, auth.userId);

  const employmentConsent = body?.employmentContactConsent === true;

  if (employmentConsent && (profile.path === "job" || profile.path === "both")) {
    await auth.client.from("consent_events").insert({
      user_id: auth.userId,
      event_type: "employment_contact",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: true,
      source: "member_profile",
    });
  }

  await writeAuditEvent(auth.client, auth.userId, {
    action: "member_profile_saved",
    entityType: "member_profiles",
    entityId: auth.userId,
    detail: {
      path: profile.path,
      profileComplete,
      employmentConsent,
    },
  });

  return NextResponse.json({
    ok: true,
    profile: data,
    profileComplete,
    warnings,
    nextPath: nextPathForPath(profile.path),
    notice: HONEST_EMPLOYMENT_NOTICE,
  });
}
