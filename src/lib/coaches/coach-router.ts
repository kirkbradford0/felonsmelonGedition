import { detectBoundarySignals } from "./boundary-signals";
import { buildCoachOutputContract, buildCoachSystemModifier } from "./coach-response-modifiers";
import {
  ADAPTIVE_COACH_ID,
  type CoachMemoryState,
  type CoachOutputContract,
  type CoachProfile,
  COACH_PROFILES,
  getCoachProfileById,
  NIKOLA_PROFILE,
  SPARKY_PROFILE,
} from "./coach-personality-manifest";

export type SafetyMode = "normal" | "gentle" | "structured" | "protective" | "crisis";

export type TaskType =
  | "jobs"
  | "resume"
  | "legalish"
  | "relationships"
  | "debug"
  | "planning"
  | "housing"
  | "documents"
  | "crisis"
  | "general";

export interface CoachRoutingInput {
  userMessage: string;
  userStressLevel?: "low" | "medium" | "high" | "crisis";
  taskType?: TaskType;
  humorAllowed?: boolean;
  wantsDirectness?: boolean;
  needsStructure?: boolean;
  userPreferredCoachId?: string;
  regionContext?: string;
  isFirstInteraction?: boolean;
  memoryState?: CoachMemoryState;
}

export interface CoachRoutingResult {
  selectedCoach: CoachProfile;
  reason: string;
  boundaryDetected: boolean;
  safetyMode: SafetyMode;
  responseModifiers: string[];
  outputContract: CoachOutputContract;
  boundarySignals: ReturnType<typeof detectBoundarySignals>;
  effectiveHumorConsent: CoachMemoryState["humorConsent"];
}

function getProfile(id: string): CoachProfile {
  return getCoachProfileById(id) ?? SPARKY_PROFILE;
}

function resolveHumorConsent(
  input: CoachRoutingInput,
  signals: ReturnType<typeof detectBoundarySignals>,
): CoachMemoryState["humorConsent"] {
  if (signals.humorRejected) return "rejected";
  if (input.humorAllowed === false) return "temporarily_disabled";
  if (signals.humorRequested) return "allowed";
  return input.memoryState?.humorConsent ?? "unknown";
}

function hasPreferredCoachConflict(
  preferredId: string,
  signals: ReturnType<typeof detectBoundarySignals>,
  stressLevel?: CoachRoutingInput["userStressLevel"],
): boolean {
  if (signals.crisisSignalDetected || stressLevel === "crisis") return true;
  if (signals.humorRejected && preferredId === "sparky") return true;
  if (signals.overloadDetected && preferredId === "nikola") return true;
  return false;
}

/**
 * Route to the best communication archetype based on context, boundaries, and memory.
 * Does NOT require a 16-type quiz. Infers from signals only.
 */
export function routeCoach(input: CoachRoutingInput): CoachRoutingResult {
  const signals = detectBoundarySignals(input.userMessage);
  const memory = input.memoryState ?? {};
  const responseModifiers: string[] = [];

  const humorConsent = resolveHumorConsent(input, signals);
  const preferredId = input.userPreferredCoachId ?? memory.preferredCoachId;

  // Crisis / protective routing
  if (signals.crisisSignalDetected || input.userStressLevel === "crisis" || input.taskType === "crisis") {
    const coach = getProfile("harbor");
    const safetyMode: SafetyMode = "crisis";
    responseModifiers.push(
      "Crisis signal detected: no jokes, no sass, supportive safety language.",
      "Encourage immediate human or emergency support. Do not claim services were contacted.",
      "Do not provide clinical diagnosis or legal advice.",
    );
    return {
      selectedCoach: coach,
      reason: "Crisis or safety signal — routing to Harbor protective mode.",
      boundaryDetected: true,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        boundaryHumorRejected: true,
        overloadDetected: true,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: "rejected",
    };
  }

  // Preferred coach when safe
  if (preferredId && preferredId !== ADAPTIVE_COACH_ID && !hasPreferredCoachConflict(preferredId, signals, input.userStressLevel)) {
    const coach = getProfile(preferredId);
    const safetyMode: SafetyMode = signals.overloadDetected ? "gentle" : "normal";
    return {
      selectedCoach: coach,
      reason: `User preferred coach ${coach.userFacingLabel} with no boundary conflict.`,
      boundaryDetected: signals.boundaryDetected,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        boundaryHumorRejected: signals.humorRejected,
        overloadDetected: signals.overloadDetected,
        directnessRequested: signals.directnessRequested || input.wantsDirectness,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Economic hemisphere takes priority over overload when task type is explicit
  if (
    input.taskType === "jobs" ||
    input.taskType === "resume" ||
    input.taskType === "documents" ||
    input.taskType === "planning"
  ) {
    const coach = NIKOLA_PROFILE;
    const safetyMode: SafetyMode = signals.overloadDetected ? "gentle" : "structured";
    responseModifiers.push(
      "Economic hemisphere: Nikola owns employment, budgeting, goals, and proof architecture.",
      "Employment-first: one disambiguated next action.",
    );
    if (signals.overloadDetected) {
      responseModifiers.push("Overload present: keep to one step only.");
    }
    return {
      selectedCoach: coach,
      reason: "Economic task — routing to Nikola Systems Builder (lane doctrine).",
      boundaryDetected: signals.boundaryDetected,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        taskType: input.taskType,
        overloadDetected: signals.overloadDetected,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Overload → Harbor
  if (signals.overloadDetected || input.userStressLevel === "high") {
    const coach = getProfile("harbor");
    const safetyMode: SafetyMode = "gentle";
    responseModifiers.push("Overload detected: one step only, calm tone, no long lists.");
    return {
      selectedCoach: coach,
      reason: "Overload detected — routing to Harbor for one-step stabilization.",
      boundaryDetected: true,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        boundaryHumorRejected: signals.humorRejected,
        overloadDetected: true,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Gentleness requested → Harbor or Lantern
  if (signals.gentlenessRequested) {
    const coach = getProfile("lantern");
    const safetyMode: SafetyMode = "gentle";
    responseModifiers.push("Gentleness requested: validate pressure, one step, no jokes.");
    return {
      selectedCoach: coach,
      reason: "Gentleness requested — routing to Lantern/Meaning Mode.",
      boundaryDetected: true,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        boundaryHumorRejected: true,
        overloadDetected: false,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Humor rejected → never Sparky sass
  if (signals.humorRejected || humorConsent === "rejected" || humorConsent === "temporarily_disabled") {
    const coach =
      signals.directnessRequested || input.wantsDirectness
        ? getProfile("foreman")
        : getProfile("harbor");
    const safetyMode: SafetyMode = "gentle";
    responseModifiers.push("Humor boundary detected: drop sass immediately, respect boundary.");
    return {
      selectedCoach: coach,
      reason: "Humor rejected — routing away from Sparky to stabilizing/direct mode.",
      boundaryDetected: true,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent: "rejected",
        boundaryHumorRejected: true,
        directnessRequested: signals.directnessRequested,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: "rejected",
    };
  }

  // Directness / structure requested
  if (signals.directnessRequested || input.wantsDirectness || signals.structureRequested || input.needsStructure) {
    const coach =
      input.taskType === "debug"
        ? NIKOLA_PROFILE
        : input.taskType === "legalish" || signals.urgencyDetected
          ? getProfile("ledger")
          : getProfile("foreman");
    const safetyMode: SafetyMode = "structured";
    responseModifiers.push("Directness requested: commands, checklist, one next action.");
    if (input.taskType === "legalish") {
      responseModifiers.push("Legalish context: practical prep only, no legal advice.");
    }
    return {
      selectedCoach: coach,
      reason: `Directness/structure requested — routing to ${coach.userFacingLabel}.`,
      boundaryDetected: signals.boundaryDetected,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        directnessRequested: true,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Debug → Nikola
  if (input.taskType === "debug") {
    const coach = NIKOLA_PROFILE;
    const safetyMode: SafetyMode = "structured";
    responseModifiers.push("Debug/planning mode: exact files, checks, commands when possible.");
    return {
      selectedCoach: coach,
      reason: "Debug or planning task — routing to Nikola Systems Builder.",
      boundaryDetected: signals.boundaryDetected,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Human hemisphere — recovery / relationships without economic signal
  if (input.taskType === "relationships") {
    const coach = SPARKY_PROFILE;
    const safetyMode: SafetyMode = signals.overloadDetected ? "gentle" : "normal";
    responseModifiers.push(
      "Human hemisphere: Sparky mirrors pressure and recovery context — no job planning here.",
    );
    return {
      selectedCoach: coach,
      reason: "Recovery/human task — routing to Sparky.",
      boundaryDetected: signals.boundaryDetected,
      safetyMode,
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, safetyMode, {
        humorConsent,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Housing → Neighbor
  if (input.taskType === "housing") {
    const coach = getProfile("neighbor");
    return {
      selectedCoach: coach,
      reason: "Housing task — routing to Community Mode.",
      boundaryDetected: signals.boundaryDetected,
      safetyMode: "normal",
      responseModifiers: ["Focus on one resource lane and one referral action."],
      outputContract: buildCoachOutputContract(coach, "normal", { humorConsent, taskType: input.taskType }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Sparky roast with consent (humor rejection already handled above)
  if (signals.humorRequested) {
    const coach = SPARKY_PROFILE;
    responseModifiers.push("Humor requested: roast document/blocker only, never the user.");
    return {
      selectedCoach: coach,
      reason: "Humor/roast requested with consent — routing to Sparky.",
      boundaryDetected: signals.boundaryDetected,
      safetyMode: "normal",
      responseModifiers,
      outputContract: buildCoachOutputContract(coach, "normal", {
        humorConsent: "allowed",
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: "allowed",
    };
  }

  // First interaction — Nikola opens every relationship (doctrine)
  if (input.isFirstInteraction) {
    return {
      selectedCoach: NIKOLA_PROFILE,
      reason: "First interaction — Nikola disambiguates before Sparky mirrors.",
      boundaryDetected: signals.boundaryDetected,
      safetyMode: "structured",
      responseModifiers: [
        "Open with three-obstacle framing. Ask what lane needs FM first.",
      ],
      outputContract: buildCoachOutputContract(NIKOLA_PROFILE, "structured", {
        humorConsent,
        taskType: input.taskType,
      }),
      boundarySignals: signals,
      effectiveHumorConsent: humorConsent,
    };
  }

  // Default adaptive: Nikola for neutral/general economic-adjacent; Sparky only with humor consent
  const defaultCoach =
    humorConsent === "allowed" || signals.humorRequested ? SPARKY_PROFILE : NIKOLA_PROFILE;

  const defaultSafetyMode: SafetyMode =
    defaultCoach.id === "nikola" ? "structured" : "normal";

  return {
    selectedCoach: defaultCoach,
    reason:
      defaultCoach.id === "nikola"
        ? "Default adaptive route — Nikola structures the lane."
        : "Humor consent present — Sparky for momentum.",
    boundaryDetected: signals.boundaryDetected,
    safetyMode: defaultSafetyMode,
    responseModifiers,
    outputContract: buildCoachOutputContract(SPARKY_PROFILE, "normal", {
      humorConsent,
      taskType: input.taskType,
    }),
    boundarySignals: signals,
    effectiveHumorConsent: humorConsent,
  };
}

/** Integration helper: full routing + system modifier string */
export function routeCoachWithModifier(
  input: CoachRoutingInput,
): CoachRoutingResult & { systemModifier: string } {
  const result = routeCoach(input);
  return {
    ...result,
    systemModifier: buildCoachSystemModifier(result),
  };
}

export { COACH_PROFILES, ADAPTIVE_COACH_ID };