import type { FMRecommendedRoute, FMResponseMode, FMSocialState } from "../types/fm-inference";

export function selectFMRoute({
  primaryIntent,
  riskLevel,
  stateTokens,
  actionTokens,
  proofTokens,
  socialState,
  mode,
}: {
  primaryIntent: string;
  riskLevel: number;
  stateTokens: string[];
  actionTokens: string[];
  proofTokens: string[];
  socialState: FMSocialState;
  mode: FMResponseMode;
}): FMRecommendedRoute {
  if (mode === "proof_packet") {
    return "support-packet";
  }

  if (mode === "triage") {
    return stateTokens.includes("LEGAL_ACTIVE") ? "plan" : "coach";
  }

  if (mode === "momentum_capture") {
    return proofTokens.length > 0 ? "proof" : "coach";
  }

  if (mode === "low_trust" || mode === "micro_step") {
    return "coach";
  }

  if (
    riskLevel >= 80 ||
    stateTokens.includes("HOUSING_UNSTABLE") ||
    stateTokens.includes("HOUSING_AT_RISK") ||
    stateTokens.includes("TRIGGER_PRESSURE_HIGH")
  ) {
    return "crisis";
  }

  if (stateTokens.includes("EXEC_OVERLOAD")) {
    return "plan";
  }

  if (socialState.proofNeed >= 70) {
    return "support-packet";
  }

  if (
    primaryIntent === "build-proof" &&
    (
      stateTokens.includes("HOUSING_AT_RISK") ||
      stateTokens.includes("LEGAL_ACTIVE") ||
      stateTokens.includes("JOB_SEARCH_ACTIVE") ||
      actionTokens.includes("ACTION_BUILD_DELIVERABLE")
    )
  ) {
    return "support-packet";
  }

  if (
    actionTokens.includes("ACTION_CREATE_SUPPORT_PACKET") ||
    primaryIntent === "find-job" ||
    primaryIntent === "get-raise" ||
    primaryIntent === "handle-court"
  ) {
    return primaryIntent === "find-job" ? "support-packet" : "support-packet";
  }

  if (
    actionTokens.includes("ACTION_COMPLETE_RELATIONSHIP_MODULE") ||
    primaryIntent === "repair-relationship"
  ) {
    return "partners";
  }

  if (
    proofTokens.length > 0 &&
    (
      primaryIntent === "build-proof" ||
      stateTokens.includes("MOMENTUM_BUILDING") ||
      actionTokens.includes("ACTION_CAPTURE_VERIFIED_PROOF")
    )
  ) {
    return "proof";
  }

  if (primaryIntent === "stabilize-housing") {
    return "plan";
  }

  if (primaryIntent === "reduce-chaos" || primaryIntent === "avoid-relapse") {
    return "coach";
  }

  if (stateTokens.includes("LOW_DISCLOSURE")) {
    return "coach";
  }

  return "goals";
}
