import type { SupabaseClient } from "@supabase/supabase-js";
import { hasConsentGrant } from "../fm-consent";
import type { FMConsentRow } from "../../types/fm-consent";
import { FM_CONSENT_GATE_PATH } from "../fm-consent";

export type EntranceFlowSnapshot = {
  consentGranted: boolean;
  nikolaComplete: boolean;
  sparkySessionComplete: boolean;
  substanceQuarantineComplete: boolean;
  gateAComplete: boolean;
  gateBComplete: boolean;
  gateCComplete: boolean;
  onboardingComplete: boolean;
  canAccessModules: boolean;
  nextGatePath: string;
};

type IntakeRow = {
  nikola_complete?: boolean | null;
  sparky_session_complete?: boolean | null;
  substance_quarantine_complete?: boolean | null;
  gate_a_complete?: boolean | null;
  gate_b_complete?: boolean | null;
  gate_c_complete?: boolean | null;
};

export async function loadEntranceFlowSnapshot(
  client: SupabaseClient,
  userId: string,
): Promise<EntranceFlowSnapshot> {
  const [consentResult, intakeResult, profileResult, userResult] = await Promise.all([
    client
      .from("user_consent")
      .select("user_id,consent_active_use,consent_data_use,consented_at")
      .eq("user_id", userId)
      .maybeSingle(),
    client.from("user_intake").select("*").eq("user_id", userId).maybeSingle(),
    client
      .from("user_profiles")
      .select("onboarding_complete")
      .eq("user_id", userId)
      .maybeSingle(),
    client.from("users").select("onboarding_completed").eq("id", userId).maybeSingle(),
  ]);

  const consentGranted = hasConsentGrant((consentResult.data as FMConsentRow | null) ?? null);
  const intake = (intakeResult.data as IntakeRow | null) ?? null;
  const nikolaComplete = Boolean(intake?.nikola_complete);
  const sparkySessionComplete = Boolean(intake?.sparky_session_complete);
  const substanceQuarantineComplete = Boolean(intake?.substance_quarantine_complete);
  const gateA = Boolean(intake?.gate_a_complete);
  const gateB = Boolean(intake?.gate_b_complete);
  const gateC = Boolean(intake?.gate_c_complete);
  const onboardingComplete =
    Boolean(profileResult.data?.onboarding_complete) ||
    Boolean(userResult.data?.onboarding_completed);

  const canAccessModules =
    consentGranted &&
    nikolaComplete &&
    sparkySessionComplete &&
    substanceQuarantineComplete;

  let nextGatePath = "/dashboard";

  if (!consentGranted) {
    nextGatePath = `${FM_CONSENT_GATE_PATH}?next=${encodeURIComponent("/onboarding/nikola")}`;
  } else if (!nikolaComplete) {
    nextGatePath = "/onboarding/nikola";
  } else if (!sparkySessionComplete) {
    nextGatePath = "/onboarding/sparky";
  } else if (!substanceQuarantineComplete) {
    nextGatePath = "/onboarding/quarantine";
  } else if (!gateA) {
    nextGatePath = "/onboarding/intake";
  } else if (!gateB) {
    nextGatePath = "/onboarding/goals";
  } else if (!gateC) {
    nextGatePath = "/onboarding/plan";
  } else if (!onboardingComplete) {
    nextGatePath = "/onboarding/reminders";
  }

  return {
    consentGranted,
    nikolaComplete,
    sparkySessionComplete,
    substanceQuarantineComplete,
    gateAComplete: gateA,
    gateBComplete: gateB,
    gateCComplete: gateC,
    onboardingComplete,
    canAccessModules,
    nextGatePath,
  };
}