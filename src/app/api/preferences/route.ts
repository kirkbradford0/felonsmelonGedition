import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../lib/api-auth";
import {
  SPINGO_STATEMENT_VERSION,
  validateCommunicationPreferences,
} from "../../../lib/member-workflows/schema";
import {
  isMemberWritesEnabled,
  MEMBER_WRITES_GATED_MESSAGE,
} from "../../../lib/member-workflows/gate";
import {
  ensureCommunicationPreferences,
  jsonError,
  PREFERENCE_SELECT,
  readJsonBody,
  safeUnsubscribeUrl,
  writeAuditEvent,
} from "../../../lib/member-workflows/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return jsonError(error.message, error.status);
  }

  const preferences = await ensureCommunicationPreferences(auth.client, auth.userId);

  if (!preferences) {
    return jsonError("Could not load your communication preferences.", 500);
  }

  return NextResponse.json({
    ok: true,
    preferences,
    unsubscribeUrl: safeUnsubscribeUrl(preferences.unsubscribe_token),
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

  const validation = validateCommunicationPreferences(await readJsonBody(request));

  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.errors[0] ?? "Check the preferences and try again." },
      { status: 400 },
    );
  }

  const input = validation.value;
  const current = await ensureCommunicationPreferences(auth.client, auth.userId);

  if (!current) {
    return jsonError("Could not load your communication preferences.", 500);
  }

  const now = new Date().toISOString();

  const { data, error } = await auth.client
    .from("communication_preferences")
    .update({
      email_opt_in: input.emailOptIn,
      employment_updates: input.employmentUpdates,
      narrative_updates: input.narrativeUpdates,
      campaign_opt_in: input.campaignOptIn,
      unsubscribed_at: input.unsubscribe ? now : null,
    })
    .eq("user_id", auth.userId)
    .select(PREFERENCE_SELECT)
    .single();

  if (error || !data) {
    return jsonError("Could not save your communication preferences.", 500);
  }

  const marketingConsent = input.campaignOptIn && input.emailOptIn;

  await auth.client.from("consent_events").insert({
    user_id: auth.userId,
    event_type: "marketing_email",
    statement_version: SPINGO_STATEMENT_VERSION,
    granted: marketingConsent,
    source: "settings_preferences",
  });

  await writeAuditEvent(auth.client, auth.userId, {
    action: input.unsubscribe
      ? "communication_preferences_unsubscribed"
      : "communication_preferences_saved",
    entityType: "communication_preferences",
    entityId: auth.userId,
    detail: {
      emailOptIn: input.emailOptIn,
      employmentUpdates: input.employmentUpdates,
      narrativeUpdates: input.narrativeUpdates,
      campaignOptIn: input.campaignOptIn,
      unsubscribe: input.unsubscribe,
    },
  });

  return NextResponse.json({
    ok: true,
    preferences: data,
    unsubscribeUrl: safeUnsubscribeUrl(data.unsubscribe_token),
  });
}
