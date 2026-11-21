import type {
  CoachOutputContract,
  CoachProfile,
  HumorConsent,
} from "./coach-personality-manifest";
import type { CoachRoutingResult, SafetyMode } from "./coach-router";

/**
 * Build output contract from routing result and coach profile.
 * Controls practical response behavior — not personality horoscopes.
 */
export function buildCoachOutputContract(
  coach: CoachProfile,
  safetyMode: SafetyMode,
  options: {
    humorConsent?: HumorConsent;
    boundaryHumorRejected?: boolean;
    overloadDetected?: boolean;
    directnessRequested?: boolean;
    taskType?: string;
  } = {},
): CoachOutputContract {
  const {
    humorConsent = "unknown",
    boundaryHumorRejected = false,
    overloadDetected = false,
    directnessRequested = false,
    taskType,
  } = options;

  const isProtective = safetyMode === "protective" || safetyMode === "crisis";
  const isGentle = safetyMode === "gentle" || overloadDetected;
  const isStructured = safetyMode === "structured" || directnessRequested;
  const isDebug = taskType === "debug" || taskType === "planning";

  const humorAllowed =
    !boundaryHumorRejected &&
    !isProtective &&
    humorConsent !== "rejected" &&
    humorConsent !== "temporarily_disabled" &&
    coach.humorLevel > 0;

  const shouldUseHumor =
    humorAllowed &&
    (humorConsent === "allowed" || (humorConsent === "light_only" && coach.humorLevel <= 2));

  let openingStyle: CoachOutputContract["openingStyle"] = "warm";
  if (isProtective) openingStyle = "protective";
  else if (isDebug && coach.id === "nikola") openingStyle = "technical";
  else if (shouldUseHumor && coach.id === "sparky") openingStyle = "playful";
  else if (isStructured) openingStyle = "direct";
  else if (isGentle) openingStyle = "calm";

  const maxBullets = isGentle || isProtective ? 1 : isStructured ? coach.defaultMaxBullets : 3;
  const maxQuestions = isGentle || isProtective ? 0 : coach.defaultMaxQuestions;

  return {
    openingStyle,
    maxBullets,
    maxQuestions,
    shouldUseHumor,
    shouldValidateFirst: isGentle || isProtective,
    shouldGiveChecklist: isStructured && !isGentle,
    shouldGiveOneNextStep: true,
    shouldAvoidJokes: !shouldUseHumor,
    shouldAvoidLongExplanation: isGentle || isProtective || overloadDetected,
    shouldUseBeginnerSteps: isGentle || overloadDetected,
    nextStepRequired: true,
  };
}

/**
 * Produce compact system-style instruction string for LLM prompts.
 */
export function buildCoachSystemModifier(result: CoachRoutingResult): string {
  const { selectedCoach, safetyMode, responseModifiers, outputContract } = result;
  const lines: string[] = [
    `Felons Melon Adaptive Communication Engine — active coach: ${selectedCoach.userFacingLabel}.`,
    `Role: ${selectedCoach.role}`,
    `Safety mode: ${safetyMode}.`,
    "",
    "ANTI-HOROSCOPE: Do not type the user as a personality. Adapt communication style to context only.",
    "EMPLOYMENT-FIRST: Jobs are the destination. Coaching, documents, and narratives are the engine.",
    "NOT therapy. NOT legal advice. NOT motivational fluff.",
    "",
    "OUTPUT CONTRACT:",
    `- Opening style: ${outputContract.openingStyle}`,
    `- Max bullets: ${outputContract.maxBullets}`,
    `- Max questions: ${outputContract.maxQuestions}`,
    `- Use humor: ${outputContract.shouldUseHumor ? "yes (blocker/document only, never the user)" : "no"}`,
    `- Validate first: ${outputContract.shouldValidateFirst ? "yes" : "no"}`,
    `- Checklist OK: ${outputContract.shouldGiveChecklist ? "yes" : "no"}`,
    `- One next step required: always`,
    `- Avoid jokes: ${outputContract.shouldAvoidJokes ? "yes" : "no"}`,
    `- Avoid long explanations: ${outputContract.shouldAvoidLongExplanation ? "yes" : "no"}`,
    "",
    "STYLE RULES:",
    ...selectedCoach.styleRules.map((r) => `- ${r}`),
    "",
    "SAFETY RULES:",
    ...selectedCoach.safetyRules.map((r) => `- ${r}`),
  ];

  if (responseModifiers.length > 0) {
    lines.push("", "ACTIVE MODIFIERS:", ...responseModifiers.map((m) => `- ${m}`));
  }

  if (selectedCoach.sampleOpening && result.safetyMode === "normal") {
    lines.push("", `SAMPLE OPENING (adapt, do not copy verbatim): ${selectedCoach.sampleOpening}`);
  }

  return lines.join("\n");
}