import { NextResponse } from "next/server";
import { getAuthenticatedApiContext } from "../../../../lib/api-auth";
import { hasConsentGrant } from "../../../../lib/fm-consent";
import {
  DEFAULT_USER_SESSION_CONTEXT,
  isFMLane,
  resolveNextUserFlow,
  type FMLane,
  type UserSessionContext,
} from "../../../../lib/fm-master-flow";
import { getRecruiterUnlockStatus } from "../../../../lib/fmScore";
import type { FMConsentRow } from "../../../../types/fm-consent";

export const runtime = "nodejs";

function resolveLaneFromData(rawLane: unknown): FMLane {
  if (isFMLane(rawLane)) {
    return rawLane;
  }
  if (rawLane === "long_game") {
    return "employment";
  }
  return "fresh_start";
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const fallbackCtx: UserSessionContext = {
      ...DEFAULT_USER_SESSION_CONTEXT,
    };
    const flow = resolveNextUserFlow(fallbackCtx);
    const recruiterUnlock = getRecruiterUnlockStatus(
      fallbackCtx.cleanCheckinStreak,
      fallbackCtx.fmScore,
    );

    return NextResponse.json({
      ok: true,
      authenticated: false,
      context: fallbackCtx,
      flow,
      recruiterUnlock,
    });
  }

  const { client, userId } = auth;

  const [consentRes, onboardingRes, intakeRes] = await Promise.all([
    client
      .from("user_consent")
      .select("user_id,consent_active_use,consent_data_use,consented_at")
      .eq("user_id", userId)
      .maybeSingle(),
    client
      .from("user_onboarding")
      .select("consent_complete,onboarding_complete,lane_mode")
      .eq("user_id", userId)
      .maybeSingle(),
    client
      .from("user_intake")
      .select("q_responses,substance_quarantine_complete,quarantine_profile")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const consentRow = (consentRes.data as FMConsentRow | null) ?? null;
  const onboardingRow = onboardingRes.data as
    | {
        consent_complete?: boolean | null;
        onboarding_complete?: boolean | null;
        lane_mode?: string | null;
      }
    | null;
  const intakeRow = intakeRes.data as
    | {
        q_responses?: Record<string, unknown> | null;
        substance_quarantine_complete?: boolean | null;
        quarantine_profile?: Record<string, unknown> | null;
      }
    | null;

  const qResponses = intakeRow?.q_responses ?? {};
  const consentGranted =
    hasConsentGrant(consentRow) || Boolean(onboardingRow?.consent_complete);
  const onboardingComplete = Boolean(onboardingRow?.onboarding_complete);
  const lane = resolveLaneFromData(
    qResponses.selected_lane ?? onboardingRow?.lane_mode,
  );

  const isCrisis = Boolean(qResponses.crisis_flagged);
  const corruptedStateDetected = Boolean(qResponses.corrupted_state_detected);
  const isBadDay = Boolean(qResponses.is_bad_day);
  const cleanCheckinStreak =
    typeof qResponses.clean_checkin_streak === "number"
      ? qResponses.clean_checkin_streak
      : DEFAULT_USER_SESSION_CONTEXT.cleanCheckinStreak;
  const fmScore =
    typeof qResponses.fm_score === "number"
      ? qResponses.fm_score
      : DEFAULT_USER_SESSION_CONTEXT.fmScore;

  const context: UserSessionContext = {
    userId,
    lane,
    isCrisis,
    isBadDay,
    corruptedStateDetected,
    cleanCheckinStreak,
    fmScore,
    onboardingComplete,
    consentGranted,
  };

  const flow = resolveNextUserFlow(context);
  const recruiterUnlock = getRecruiterUnlockStatus(
    context.cleanCheckinStreak,
    context.fmScore,
  );

  return NextResponse.json({
    ok: true,
    authenticated: true,
    context,
    flow,
    recruiterUnlock,
  });
}
