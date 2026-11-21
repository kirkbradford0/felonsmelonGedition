import { inferFMState } from "./fm-inference";
import { getFMNextBestAction } from "./fm-next-action";
import { scoreFMMomentum } from "./fm-momentum-score";
import { scoreFMRisk } from "./fm-risk-score";
import { selectFMRoute } from "./fm-route-selector";
import { reconcileFMTokens } from "./fm-state-reconciler";
import type {
  FMDomainPrimary,
  FMInferenceInput,
  FMInferenceResult,
  FMResponseMode,
  FMSocialState,
} from "../types/fm-inference";

function includesAny(source: string, needles: string[]) {
  return needles.some((needle) => source.includes(needle));
}

function pushUnique(target: string[], value: string | null) {
  if (value && !target.includes(value)) {
    target.push(value);
  }
}

function inferPrimaryIntent(text: string) {
  if (
    includesAny(text, [
      "need something i can show",
      "show my landlord",
      "by friday",
      "proof packet",
      "verification packet",
    ])
  ) {
    return "build-proof";
  }

  if (includesAny(text, ["job", "resume", "employer", "application", "hired", "better job", "professional", "sell myself"])) {
    return "find-job";
  }

  if (includesAny(text, ["raise", "promotion", "more pay", "better pay", "deserve more pay"])) {
    return "get-raise";
  }

  if (includesAny(text, ["partner", "wife", "husband", "girlfriend", "boyfriend", "relationship", "conflict", "trust", "sex", "intimacy", "sober dating"])) {
    return "repair-relationship";
  }

  if (includesAny(text, ["proof", "verify", "certificate", "show what i did"])) {
    return "build-proof";
  }

  if (includesAny(text, ["court", "ticket", "probation", "parole", "mitigation", "explain myself"])) {
    return "handle-court";
  }

  if (includesAny(text, ["housing", "rent", "landlord", "shelter", "eviction"])) {
    return "stabilize-housing";
  }

  if (includesAny(text, ["relapse", "trigger", "using", "craving", "chaos"])) {
    return "avoid-relapse";
  }

  return "reduce-chaos";
}

function inferSecondaryIntents(text: string, primaryIntent: string) {
  const intents = new Set<string>();

  if (primaryIntent !== "build-proof" && includesAny(text, ["proof", "document", "show", "verify"])) {
    intents.add("build-proof");
  }

  if (primaryIntent !== "repair-relationship" && includesAny(text, ["partner", "relationship", "trust", "sex", "intimacy", "recovery"])) {
    intents.add("repair-relationship");
  }

  if (primaryIntent !== "find-job" && includesAny(text, ["job", "work", "resume", "professional", "sell myself"])) {
    intents.add("find-job");
  }

  if (primaryIntent !== "handle-court" && includesAny(text, ["court", "ticket", "mitigation", "explain myself"])) {
    intents.add("handle-court");
  }

  return Array.from(intents);
}

function buildTokenSets(input: FMInferenceInput) {
  const stateTokens: string[] = [];
  const actionTokens: string[] = [];
  const proofTokens: string[] = [];
  const blockers: string[] = [];
  const strengths: string[] = [];
  const needs: string[] = [];
  const opportunities: string[] = [];

  const text = [
    input.latestMessage,
    input.employmentState,
    input.housingState,
    input.legalState,
    input.financialPressure,
    input.relationshipSupportState,
    ...(input.recentCheckIns ?? []),
    ...(input.activeGoals ?? []),
    ...(input.completedActions ?? []),
    ...(input.missedActions ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (includesAny(text, ["job", "resume", "application", "employer", "interview", "better job", "professional", "sell myself", "look more professional"])) {
    pushUnique(stateTokens, "JOB_SEARCH_ACTIVE");
    pushUnique(actionTokens, "ACTION_CREATE_SUPPORT_PACKET");
    pushUnique(opportunities, "Support Packet can turn work history and progress into something stronger.");
    pushUnique(needs, "A clearer work story");
    pushUnique(blockers, "BLOCKER_NO_RESUME");
  }

  if (includesAny(text, ["raise", "promotion", "more pay", "better pay", "deserve more pay"])) {
    pushUnique(stateTokens, "WAGE_GROWTH_NEEDED");
    pushUnique(actionTokens, "ACTION_CREATE_SUPPORT_PACKET");
    pushUnique(opportunities, "You may have enough traction to present a stronger case for better pay.");
  }

  if (includesAny(text, ["partner", "relationship", "conflict", "trust", "resentment", "love", "sex", "intimacy", "sober dating", "meth", "trigger"])) {
    pushUnique(stateTokens, "RELATIONSHIP_STRAINED");
    pushUnique(actionTokens, "ACTION_COMPLETE_RELATIONSHIP_MODULE");
    pushUnique(needs, "A calmer relationship plan");
    pushUnique(blockers, "BLOCKER_PARTNER_CONFLICT");
    pushUnique(opportunities, "Partners can turn conflict into something more structured and less reactive.");
  }

  if (includesAny(text, ["support", "sponsor", "friend helped", "showed up for me"])) {
    pushUnique(stateTokens, "SUPPORT_PRESENT");
    pushUnique(strengths, "Support is present");
  }

  if (includesAny(text, ["alone", "isolated", "nobody", "no support"])) {
    pushUnique(stateTokens, "SUPPORT_ABSENT");
    pushUnique(stateTokens, "ISOLATION_RISK");
    pushUnique(needs, "Stable support");
  }

  const latestWordCount = input.latestMessage.trim().split(/\s+/).filter(Boolean).length;
  if (
    latestWordCount <= 3 ||
    includesAny(text, ["fine", "okay i guess", "doing okay i guess", "i guess"])
  ) {
    pushUnique(stateTokens, "LOW_DISCLOSURE");
    pushUnique(needs, "A narrower prompt");
    pushUnique(opportunities, "A forced-choice prompt may recover usable detail without sounding pushy.");
  }

  if (includesAny(text, ["housing", "rent", "eviction", "landlord", "shelter"])) {
    pushUnique(stateTokens, "HOUSING_AT_RISK");
    pushUnique(needs, "Housing stability");
    pushUnique(proofTokens, "PROOF_HOUSING_OUTREACH");
  }

  if (includesAny(text, ["court", "ticket", "probation", "parole", "judge", "mitigation", "explain myself"])) {
    pushUnique(stateTokens, "LEGAL_ACTIVE");
    pushUnique(stateTokens, "LEGAL_PRESSURE_HIGH");
    pushUnique(actionTokens, "ACTION_CREATE_SUPPORT_PACKET");
    pushUnique(opportunities, "A mitigation-style support packet can organize progress into one credible summary.");
  }

  if (includesAny(text, ["broke", "behind", "can't pay", "no money", "shut off"])) {
    pushUnique(stateTokens, "FINANCIAL_PRESSURE_HIGH");
    pushUnique(blockers, "BLOCKER_NO_MONEY");
  } else if (input.financialPressure?.trim()) {
    pushUnique(stateTokens, "FINANCIAL_PRESSURE_MODERATE");
  }

  if (
    includesAny(text, [
      "stressed",
      "panicked",
      "overwhelmed",
      "pressure",
      "afraid of consequences",
      "don't even know what to fix first",
    ])
  ) {
    pushUnique(stateTokens, "ANXIETY_PRESSURE_HIGH");
    pushUnique(needs, "Immediate control");
  }

  if (includesAny(text, ["trigger", "craving", "using", "relapse", "meth"])) {
    pushUnique(stateTokens, "TRIGGER_PRESSURE_HIGH");
    pushUnique(blockers, "BLOCKER_TRIGGER_ENVIRONMENT");
    pushUnique(needs, "Stability before escalation");
  }

  if (
    includesAny(text, [
      "ashamed",
      "embarrassed",
      "worthless",
      "i blew it",
      "messing everything up",
      "sick of myself",
      "guilty",
      "discouraged",
    ])
  ) {
    pushUnique(stateTokens, "SHAME_SPIKE");
    pushUnique(blockers, "BLOCKER_LOW_CONFIDENCE");
    pushUnique(needs, "Evidence of effort");
  }

  if (
    includesAny(text, [
      "nobody gives a damn",
      "victim",
      "blamed",
      "combative",
      "employers see my record",
      "that's the end of it",
    ])
  ) {
    pushUnique(stateTokens, "DEFENSIVE_PRESSURE_HIGH");
    pushUnique(blockers, "BLOCKER_TRUST_LOW");
    pushUnique(needs, "Respect and leverage");
    pushUnique(opportunities, "A proof-forward response can redirect blame energy into positioning.");
  }

  if (includesAny(text, ["record", "background", "felony", "employers see my record"])) {
    pushUnique(stateTokens, "REENTRY_BARRIER_ACTIVE");
    pushUnique(actionTokens, "ACTION_CREATE_SUPPORT_PACKET");
    pushUnique(proofTokens, "PROOF_WORK_READINESS");
    pushUnique(opportunities, "A stronger work story can build around reentry barriers instead of ignoring them.");
  }

  const pressureDomainCount = [
    includesAny(text, ["court", "probation", "parole", "po", "judge"]),
    includesAny(text, ["housing", "rent", "landlord", "stay", "shelter"]),
    includesAny(text, ["job", "work", "hours", "pay", "money", "income"]),
  ].filter(Boolean).length;

  if (pressureDomainCount >= 2) {
    pushUnique(stateTokens, "EXEC_OVERLOAD");
    pushUnique(blockers, "BLOCKER_TOO_MANY_ACTIVE_PROBLEMS");
    pushUnique(needs, "One highest-risk priority");
  }

  if (
    includesAny(text, [
      "good day",
      "got to work on time",
      "made two calls",
      "worked on time",
      "follow-through",
      "actually had a good day",
    ])
  ) {
    pushUnique(stateTokens, "MOMENTUM_BUILDING");
    pushUnique(strengths, "Active follow-through");
    pushUnique(proofTokens, "PROOF_RECENT_PROGRESS");
    pushUnique(actionTokens, "ACTION_CAPTURE_VERIFIED_PROOF");
  }

  if (
    includesAny(text, [
      "didn't do the stuff i said i'd do",
      "didnt do the stuff i said i'd do",
      "didn't do it",
      "i didn't do",
    ])
  ) {
    pushUnique(blockers, "BLOCKER_FOLLOW_THROUGH_SLIP");
    pushUnique(needs, "Diagnose the miss before resetting the plan");
  }

  if (
    includesAny(text, [
      "need something i can show",
      "show my landlord",
      "by friday",
      "can be verified",
      "proof now",
    ])
  ) {
    pushUnique(actionTokens, "ACTION_BUILD_DELIVERABLE");
    pushUnique(proofTokens, "PROOF_DELIVERABLE_URGENT");
    pushUnique(needs, "A usable proof packet");
    pushUnique(opportunities, "Switching into deliverable mode will help more than broad coaching.");
  }

  if ((input.completedActions?.length ?? 0) > 0) {
    pushUnique(stateTokens, "MOMENTUM_BUILDING");
    pushUnique(strengths, "Recent follow-through");
    pushUnique(proofTokens, "PROOF_GOAL_COMPLETION");
    pushUnique(actionTokens, "ACTION_CAPTURE_VERIFIED_PROOF");
  }

  if (includesAny(text, ["meeting", "class", "session", "attendance"])) {
    pushUnique(proofTokens, "PROOF_MEETING_ATTENDANCE");
  }

  if (includesAny(text, ["showed up", "worked", "shift", "on time"])) {
    pushUnique(proofTokens, "PROOF_SHIFT_CONSISTENCY");
    pushUnique(strengths, "Consistency signals");
  }

  if ((input.activeGoals?.length ?? 0) > 0) {
    pushUnique(strengths, "Clear goals on record");
  }

  if ((input.missedActions?.length ?? 0) >= 2) {
    pushUnique(blockers, "BLOCKER_EXEC_FUNCTION_OVERLOAD");
    pushUnique(needs, "One simpler next move");
  }

  if (proofTokens.length > 0) {
    pushUnique(opportunities, "There is real movement here that can become visible proof.");
  }

  return {
    text,
    stateTokens,
    actionTokens,
    proofTokens,
    blockers,
    strengths,
    needs,
    opportunities,
  };
}

function scoreConfidence(input: FMInferenceInput, secondaryIntents: string[]) {
  let confidence = 0.45;

  if (input.latestMessage.trim().length > 20) {
    confidence += 0.1;
  }

  if ((input.completedActions?.length ?? 0) > 0) {
    confidence += 0.1;
  }

  if ((input.activeGoals?.length ?? 0) > 0) {
    confidence += 0.08;
  }

  if ((input.priorInferredTokens?.length ?? 0) > 0) {
    confidence += 0.08;
  }

  if (secondaryIntents.length > 2) {
    confidence -= 0.08;
  }

  return Math.min(1, Math.max(0.2, confidence));
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function inferDomainPrimary(primaryIntent: string, stateTokens: string[]): FMDomainPrimary {
  if (primaryIntent === "find-job" || primaryIntent === "get-raise" || stateTokens.includes("JOB_SEARCH_ACTIVE")) {
    return "work";
  }

  if (primaryIntent === "stabilize-housing" || stateTokens.includes("HOUSING_AT_RISK")) {
    return "housing";
  }

  if (primaryIntent === "handle-court" || stateTokens.includes("LEGAL_ACTIVE")) {
    return "legal";
  }

  if (stateTokens.includes("FINANCIAL_PRESSURE_HIGH") || stateTokens.includes("FINANCIAL_PRESSURE_MODERATE")) {
    return "money";
  }

  if (primaryIntent === "repair-relationship" || stateTokens.includes("RELATIONSHIP_STRAINED")) {
    return "relationships";
  }

  if (primaryIntent === "avoid-relapse" || stateTokens.includes("TRIGGER_PRESSURE_HIGH")) {
    return "recovery";
  }

  return "general";
}

function inferDomainSecondary(primaryIntent: string, stateTokens: string[]): FMDomainPrimary[] {
  const secondary = new Set<FMDomainPrimary>();

  if (stateTokens.includes("HOUSING_AT_RISK") && primaryIntent !== "stabilize-housing") secondary.add("housing");
  if (stateTokens.includes("LEGAL_ACTIVE") && primaryIntent !== "handle-court") secondary.add("legal");
  if (stateTokens.includes("JOB_SEARCH_ACTIVE") && primaryIntent !== "find-job") secondary.add("work");
  if (stateTokens.includes("FINANCIAL_PRESSURE_HIGH") || stateTokens.includes("FINANCIAL_PRESSURE_MODERATE")) secondary.add("money");
  if (stateTokens.includes("RELATIONSHIP_STRAINED")) secondary.add("relationships");
  if (stateTokens.includes("TRIGGER_PRESSURE_HIGH")) secondary.add("recovery");

  return Array.from(secondary);
}

function scoreSocialState(args: {
  input: FMInferenceInput;
  stateTokens: string[];
  proofTokens: string[];
  blockers: string[];
  riskLevel: number;
  momentum: number;
}) {
  const { input, stateTokens, proofTokens, blockers, riskLevel, momentum } = args;
  const text = [
    input.latestMessage,
    input.housingState,
    input.legalState,
    input.financialPressure,
    ...(input.recentCheckIns ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const defensiveness = clamp(
    (stateTokens.includes("DEFENSIVE_PRESSURE_HIGH") ? 70 : 10) +
      (blockers.includes("BLOCKER_TRUST_LOW") ? 15 : 0) +
      (includesAny(text, ["whatever", "don't want fluff", "victim"]) ? 10 : 0),
  );

  const overwhelm = clamp(
    (stateTokens.includes("EXEC_OVERLOAD") ? 45 : 0) +
      (stateTokens.includes("ANXIETY_PRESSURE_HIGH") ? 30 : 0) +
      (stateTokens.includes("LOW_DISCLOSURE") ? 10 : 0) +
      (blockers.includes("BLOCKER_EXEC_FUNCTION_OVERLOAD") ? 15 : 0) +
      (riskLevel >= 70 ? 10 : 0),
  );

  const shame = clamp(
    (stateTokens.includes("SHAME_SPIKE") ? 70 : 5) +
      (blockers.includes("BLOCKER_LOW_CONFIDENCE") ? 15 : 0) +
      (includesAny(text, ["embarrassed", "ashamed", "sick of myself"]) ? 10 : 0),
  );

  const urgency = clamp(
    (includesAny(text, ["by friday", "today", "now", "deadline", "urgent"]) ? 40 : 10) +
      (stateTokens.includes("LEGAL_PRESSURE_HIGH") ? 20 : 0) +
      (stateTokens.includes("HOUSING_AT_RISK") ? 20 : 0) +
      (stateTokens.includes("ANXIETY_PRESSURE_HIGH") ? 10 : 0) +
      (riskLevel >= 70 ? 15 : 0),
  );

  const trust = clamp(
    75 -
      (stateTokens.includes("DEFENSIVE_PRESSURE_HIGH") ? 30 : 0) -
      (stateTokens.includes("LOW_DISCLOSURE") ? 20 : 0) -
      (stateTokens.includes("SHAME_SPIKE") ? 10 : 0) +
      (momentum > 20 ? 5 : 0),
  );

  const proofNeed = clamp(
    (proofTokens.length > 0 ? 25 : 0) +
      (includesAny(text, ["show", "landlord", "employer", "court", "packet", "verify"]) ? 30 : 0) +
      (includesAny(text, ["by friday", "need something i can show", "document"]) ? 25 : 0) +
      (stateTokens.includes("REENTRY_BARRIER_ACTIVE") ? 10 : 0),
  );

  const activation = clamp(
    (stateTokens.includes("MOMENTUM_BUILDING") ? 40 : 10) +
      (momentum > 15 ? 20 : 0) +
      (includesAny(text, ["good day", "made two calls", "on time", "ready", "determined"]) ? 20 : 0) -
      (stateTokens.includes("SHAME_SPIKE") ? 10 : 0),
  );

  const engagement = clamp(
    45 +
      (input.latestMessage.trim().split(/\s+/).filter(Boolean).length >= 12 ? 20 : 0) +
      (proofTokens.length > 0 ? 10 : 0) -
      (stateTokens.includes("LOW_DISCLOSURE") ? 35 : 0) -
      (stateTokens.includes("DEFENSIVE_PRESSURE_HIGH") ? 10 : 0),
  );

  const socialState: FMSocialState = {
    defensiveness,
    overwhelm,
    shame,
    urgency,
    trust,
    proofNeed,
    activation,
    engagement,
  };

  return socialState;
}

function inferMode(socialState: FMSocialState, stateTokens: string[], proofTokens: string[]): FMResponseMode {
  if (
    socialState.proofNeed >= 70 ||
    (socialState.urgency >= 70 &&
      (stateTokens.includes("HOUSING_AT_RISK") || stateTokens.includes("LEGAL_ACTIVE") || proofTokens.length > 0))
  ) {
    return "proof_packet";
  }

  if (socialState.overwhelm >= 70) {
    return "triage";
  }

  if (socialState.trust <= 35 || socialState.defensiveness >= 65) {
    return "low_trust";
  }

  if (socialState.activation >= 70 && proofTokens.length > 0) {
    return "momentum_capture";
  }

  if (socialState.shame >= 65 || (socialState.overwhelm >= 50 && socialState.activation <= 35)) {
    return "micro_step";
  }

  return "standard_coaching";
}

export function runFMInference(input: FMInferenceInput): FMInferenceResult {
  const {
    text,
    stateTokens,
    actionTokens,
    proofTokens,
    blockers,
    strengths,
    needs,
    opportunities,
  } = buildTokenSets(input);

  const primaryIntent = inferPrimaryIntent(text);
  const secondaryIntents = inferSecondaryIntents(text, primaryIntent);
  const confidence = scoreConfidence(input, secondaryIntents);
  const riskLevel = scoreFMRisk({ input, stateTokens, blockers });
  const momentum = scoreFMMomentum({ input, proofTokens, stateTokens });
  const inferenceText = [
    input.latestMessage,
    input.employmentState,
    input.housingState,
    input.legalState,
    input.financialPressure,
    input.relationshipSupportState,
    ...(input.recentCheckIns ?? []),
    ...(input.activeGoals ?? []),
    ...(input.completedActions ?? []),
    ...(input.missedActions ?? []),
  ]
    .filter(Boolean)
    .join(" ");
  const schemaInference = inferFMState(inferenceText);
  const fallbackSocialState = scoreSocialState({
    input,
    stateTokens,
    proofTokens,
    blockers,
    riskLevel,
    momentum,
  });
  const socialState: FMSocialState = {
    defensiveness: Math.max(schemaInference.social_state.defensiveness, fallbackSocialState.defensiveness),
    overwhelm: Math.max(schemaInference.social_state.overwhelm, fallbackSocialState.overwhelm),
    shame: Math.max(schemaInference.social_state.shame, fallbackSocialState.shame),
    urgency: Math.max(schemaInference.social_state.urgency, fallbackSocialState.urgency),
    trust: Math.min(schemaInference.social_state.trust, fallbackSocialState.trust),
    proofNeed: Math.max(schemaInference.social_state.proof_need, fallbackSocialState.proofNeed),
    activation: Math.max(schemaInference.social_state.activation, fallbackSocialState.activation),
    engagement: schemaInference.social_state.engagement,
  };
  const domainPrimary = schemaInference.domain_primary || inferDomainPrimary(primaryIntent, stateTokens);
  const domainSecondary =
    schemaInference.domain_secondary.length > 0
      ? schemaInference.domain_secondary
      : inferDomainSecondary(primaryIntent, stateTokens);
  const mode =
    schemaInference.mode !== "standard_coaching"
      ? schemaInference.mode
      : inferMode(socialState, stateTokens, proofTokens);
  const stabilityLevel = Math.min(
    100,
    Math.max(
      0,
      55 + momentum / 2 - riskLevel / 3 + ((input.completedActions?.length ?? 0) * 4),
    ),
  );
  const recommendedRoute = selectFMRoute({
    primaryIntent,
    riskLevel,
    stateTokens,
    actionTokens,
    proofTokens,
    socialState,
    mode,
  });
  const nextBestAction = getFMNextBestAction({
    route: recommendedRoute,
    primaryIntent,
    input,
    proofTokens,
  });

  const reconciliation = reconcileFMTokens(input.priorInferredTokens, stateTokens);

  const proofSuggestion =
    proofTokens.length > 0
      ? {
          type: proofTokens[0],
          reason:
            recommendedRoute === "support-packet"
              ? "This packet gets stronger when you attach visible evidence of recent forward movement."
              : "You already have activity that can become a documented proof point.",
        }
      : undefined;

  const escalation =
    recommendedRoute === "crisis"
      ? {
          kind: "crisis" as const,
          reason: "Risk signals are high enough that stabilization should come before optimization.",
        }
      : riskLevel >= 65
        ? {
            kind: "coach-review" as const,
            reason: "Pressure is elevated. Keep the next move simple and grounded.",
          }
        : {
            kind: "none" as const,
            reason: reconciliation.conflicting.length
              ? "Some state signals conflict, so treat this as a conservative read."
              : "No escalation needed.",
          };

  return {
    domainPrimary,
    domainSecondary,
    socialState,
    mode,
    primaryIntent,
    secondaryIntents,
    stabilityLevel,
    riskLevel,
    momentum,
    confidence,
    blockers,
    strengths,
    needs,
    opportunities,
    stateTokens,
    actionTokens,
    proofTokens,
    recommendedRoute,
    nextBestAction,
    proofSuggestion,
    escalation,
  };
}
