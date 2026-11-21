import { inferFMState } from "./fm-inference";
import type { FMInferenceInput } from "../types/fm-inference";

function includesAny(source: string, needles: string[]) {
  return needles.some((needle) => source.includes(needle));
}

export function scoreFMRisk({
  input,
  stateTokens,
  blockers,
}: {
  input: FMInferenceInput;
  stateTokens: string[];
  blockers: string[];
}) {
  const text = [
    input.latestMessage,
    input.housingState,
    input.legalState,
    input.financialPressure,
    input.relationshipSupportState,
    ...(input.missedActions ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const inference = inferFMState(text);

  let risk = 20;

  if (includesAny(text, ["homeless", "evict", "unsafe", "panic", "relapse", "using"])) {
    risk += 28;
  }

  if (includesAny(text, ["court", "ticket", "probation", "parole", "judge"])) {
    risk += 16;
  }

  if (includesAny(text, ["broke", "can't pay", "behind", "shut off", "no money"])) {
    risk += 14;
  }

  if (includesAny(text, ["fight", "partner", "trust", "conflict", "resent"])) {
    risk += 10;
  }

  if ((input.missedActions?.length ?? 0) >= 2) {
    risk += 10;
  }

  if (stateTokens.includes("HOUSING_AT_RISK") || stateTokens.includes("HOUSING_UNSTABLE")) {
    risk += 14;
  }

  if (stateTokens.includes("LEGAL_PRESSURE_HIGH")) {
    risk += 12;
  }

  if (stateTokens.includes("TRIGGER_PRESSURE_HIGH") || stateTokens.includes("SHAME_SPIKE")) {
    risk += 12;
  }

  if (blockers.includes("BLOCKER_TRIGGER_ENVIRONMENT")) {
    risk += 8;
  }

  if (inference.mode === "proof_packet") {
    risk += 6;
  }

  if (inference.mode === "triage") {
    risk += 10;
  }

  if (inference.social_state.urgency >= 55) {
    risk += 10;
  }

  if (inference.social_state.overwhelm >= 60) {
    risk += 8;
  }

  if (inference.social_state.shame >= 55) {
    risk += 6;
  }

  return Math.min(100, Math.max(0, risk));
}
