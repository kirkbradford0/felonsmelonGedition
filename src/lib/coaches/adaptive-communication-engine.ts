/**
 * Felons Melon Adaptive Communication Engine
 *
 * Public integration surface for coach routing, boundary detection,
 * response modifiers, and memory hooks.
 *
 * Future integration points (not blocking launch):
 * - intake / free interview
 * - dashboard assistant panel
 * - resume builder
 * - proof / narrative generator
 * - job matching flow
 * - employer screening sheet generator
 */

export {
  ADAPTIVE_COACH_ID,
  COACH_PROFILES,
  FLAGSHIP_COACH_IDS,
  getCoachProfileById,
  getCoachProfileByType,
  getInternalArchetypeCoaches,
  getUserSelectableCoaches,
  NIKOLA_PROFILE,
  SPARKY_PROFILE,
  type CoachMemoryState,
  type CoachOutputContract,
  type CoachProfile,
  type CoachRiskLevel,
  type CoachTone,
  type CoachType,
  type DirectnessPreference,
  type HumorConsent,
} from "./coach-personality-manifest";

export { detectBoundarySignals, type BoundarySignalResult } from "./boundary-signals";

export {
  routeCoach,
  routeCoachWithModifier,
  type CoachRoutingInput,
  type CoachRoutingResult,
  type SafetyMode,
  type TaskType,
} from "./coach-router";

export { buildCoachOutputContract, buildCoachSystemModifier } from "./coach-response-modifiers";

import type { CoachMemoryState } from "./coach-personality-manifest";
import type { CoachRoutingInput } from "./coach-router";
import { routeCoachWithModifier } from "./coach-router";
import { detectBoundarySignals } from "./boundary-signals";

export type CoachEngineInput = CoachRoutingInput & {
  memoryState?: CoachMemoryState;
};

export type CoachEngineResult = ReturnType<typeof routeCoachWithModifier>;

/**
 * Primary entry point for FM flows. Merges message signals with memory state.
 */
export function runAdaptiveCommunicationEngine(input: CoachEngineInput): CoachEngineResult {
  const signals = detectBoundarySignals(input.userMessage);
  const memory = input.memoryState ?? {};

  const updatedMemory: CoachMemoryState = {
    ...memory,
    lastCoachId: memory.lastCoachId,
    overloadHistoryCount:
      (memory.overloadHistoryCount ?? 0) + (signals.overloadDetected ? 1 : 0),
    boundaryHistoryCount:
      (memory.boundaryHistoryCount ?? 0) + (signals.boundaryDetected ? 1 : 0),
    lastBoundarySignal: signals.matchedSignals[0] ?? memory.lastBoundarySignal,
  };

  if (signals.humorRejected) {
    updatedMemory.humorConsent = "rejected";
  } else if (signals.humorRequested) {
    updatedMemory.humorConsent = "allowed";
  }

  return routeCoachWithModifier({
    ...input,
    memoryState: updatedMemory,
    humorAllowed:
      input.humorAllowed ??
      (updatedMemory.humorConsent !== "rejected" &&
        updatedMemory.humorConsent !== "temporarily_disabled"),
    wantsDirectness: input.wantsDirectness ?? signals.directnessRequested,
    needsStructure: input.needsStructure ?? signals.structureRequested,
    userStressLevel:
      input.userStressLevel ??
      (signals.crisisSignalDetected
        ? "crisis"
        : signals.overloadDetected
          ? "high"
          : undefined),
  });
}

function hasRecoverySignal(message: string) {
  return /recovery|relapse|sober|sponsor|trigger|craving|shame|mirror|feel|emotion|anxiet|depress|overwhelm/.test(
    message,
  );
}

function hasEconomicSignal(message: string) {
  return /budget|money|income|pay|bill|debt|job|work|resume|employ|interview|hire|goal|plan|proof|packet|narrative|employer|career|skill|hvac|python|codex/.test(
    message,
  );
}

/** Infer task type from message keywords — lane-aware v2 */
export function inferTaskType(message: string): CoachRoutingInput["taskType"] {
  const n = message.toLowerCase();
  if (/hurt myself|hurt someone|danger|threat/.test(n)) return "crisis";
  if (/supabase|login|auth|deploy|debug|fix|error|api|code/.test(n)) return "debug";
  if (/plan|strategy|roadmap|architecture|goal/.test(n)) return "planning";
  if (/court|parole|probation|legal|hearing/.test(n)) return "legalish";
  if (/resume|cv|application|interview|job|hire|employ|career/.test(n)) return "jobs";
  if (/document|proof|packet|narrative|letter/.test(n)) return "documents";
  if (/budget|money|income|pay|bill|debt|financial/.test(n)) return "planning";
  if (/housing|rent|landlord|apartment/.test(n)) return "housing";
  if (hasRecoverySignal(n) && !hasEconomicSignal(n)) return "relationships";
  return "general";
}

export function inferCoachLane(message: string): "economic" | "human" | "neutral" {
  const n = message.toLowerCase();
  if (hasRecoverySignal(n) && !hasEconomicSignal(n)) return "human";
  if (hasEconomicSignal(n)) return "economic";
  return "neutral";
}