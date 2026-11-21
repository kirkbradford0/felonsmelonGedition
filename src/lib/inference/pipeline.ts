/**
 * Felon's Melon 1.0 Mythos Layer — Full Inference Pipeline Orchestrator
 *
 * File flow (per 1.0 System Integrity Pass §2):
 *   1. preDisambiguation.ts  — vocabulary normalization, symbol detection, vocab-profile lookup
 *   2. inferenceEngine.ts    — core scoring and state extraction
 *   3. postDisambiguation.ts — confidence pass, lock-or-clarify decision
 *   4. pipeline.ts           — orchestration layer that wires 8-domain baseline deltas,
 *                              6-step Disambiguation Loop, Active Use Protocol (double-consent
 *                              + FM Score fencing), 4-Coach routing (Nikola/Atlas/Curie/Gabriel
 *                              with Gabriel hard override at risk > 70), and 3-Column Membrane sync.
 */

import { runFMInference } from "../fm-inference-engine";
import {
  calculateFMScore,
  LIFE_ATOMS,
  type AtomScoreMap,
  type FMScoreSession,
  type LifeAtom,
} from "../fmScore";
import { runEngineA, type EngineAInput, type EngineAResult } from "./inferenceEngine";

export type MythosCoachId = "nikola" | "atlas" | "curie" | "gabriel";

export interface MythosCoachProfile {
  id: MythosCoachId;
  name: string;
  role: string;
  empathyWeight: number;
  directnessWeight: number;
}

export const MYTHOS_COACH_PROFILES: Record<MythosCoachId, MythosCoachProfile> = {
  nikola: {
    id: "nikola",
    name: "Nikola",
    role: "Meta / Disambiguation & Economic Strategy",
    empathyWeight: 50,
    directnessWeight: 50,
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    role: "Action & Execution ('Ready to Move')",
    empathyWeight: 40,
    directnessWeight: 60,
  },
  curie: {
    id: "curie",
    name: "Curie",
    role: "Insight & Reflection ('Ready to Understand')",
    empathyWeight: 60,
    directnessWeight: 40,
  },
  gabriel: {
    id: "gabriel",
    name: "Gabriel",
    role: "Stability & High-Risk Hard Override (Risk > 70)",
    empathyWeight: 70,
    directnessWeight: 30,
  },
};

export interface VocabSymbolDefinition {
  symbol: string;
  pattern: RegExp;
  candidateMeanings: string[];
  defaultInterpretation: string;
  clarifyingQuestion: string;
  evidenceNote: string;
  riskWeight: number;
  activeUseSignal?: boolean;
}

/**
 * Reentry, facility, and neurodivergent vocabulary symbols that require
 * evidence-backed disambiguation rather than naive keyword guessing.
 */
export const REENTRY_VOCAB_SYMBOLS: VocabSymbolDefinition[] = [
  {
    symbol: "dirty",
    pattern: /\b(dirty|hot ua|dropped dirty|popped dirty)\b/i,
    candidateMeanings: [
      "Positive drug screen / UA compliance risk with PO",
      "Unfair or unexpected workplace conflict",
    ],
    defaultInterpretation: "Positive or high-risk UA / supervision drug screen concern",
    clarifyingQuestion:
      "When you say 'dirty', are we talking about an upcoming or recent UA with your PO, or a situation at work?",
    evidenceNote:
      "Detected supervision/testing shorthand ('dirty'). Clarifying before routing so we protect your record accurately.",
    riskWeight: 28,
    activeUseSignal: true,
  },
  {
    symbol: "paper",
    pattern: /\b(on paper|off paper|my paper|violate paper)\b/i,
    candidateMeanings: [
      "Active parole or probation supervision conditions",
      "Written documentation or ID paperwork",
    ],
    defaultInterpretation: "Active parole or probation supervision status",
    clarifyingQuestion:
      "By 'paper', do you mean your active parole/probation supervision terms, or physical ID/court documents?",
    evidenceNote:
      "Detected reentry term ('paper'). In facility/supervision context this usually means parole/probation status.",
    riskWeight: 12,
  },
  {
    symbol: "slip",
    pattern: /\b(had a slip|slipped up|using again|relapsed|got high)\b/i,
    candidateMeanings: [
      "Active substance use / relapse event requiring score-fenced Active Use Protocol",
      "Missed a routine appointment or daily habit goal",
    ],
    defaultInterpretation: "Active substance use / relapse disclosure",
    clarifyingQuestion:
      "I want to handle this the right way: was this a substance slip (which we fence off so your FM Score stays protected), or a missed schedule step?",
    evidenceNote:
      "Detected recovery/relapse phrase. Triggering Active Use double-consent check so honesty never penalizes your FM Score.",
    riskWeight: 35,
    activeUseSignal: true,
  },
  {
    symbol: "box",
    pattern: /\b(the box|check the box|ban the box)\b/i,
    candidateMeanings: [
      "Criminal record checkbox on a job or housing application",
      "Administrative confinement / facility unit reference",
    ],
    defaultInterpretation: "Background-check disclosure checkbox on an application",
    clarifyingQuestion:
      "Are you looking at a criminal-record checkbox on an application right now?",
    evidenceNote:
      "Detected 'the box' in employment/housing context—usually refers to fair-chance application disclosure.",
    riskWeight: 8,
  },
  {
    symbol: "matrix",
    pattern: /\b(the matrix|board matrix|guideline matrix)\b/i,
    candidateMeanings: [
      "Sentencing / parole board time-served guideline matrix",
      "Skill or schedule matrix",
    ],
    defaultInterpretation: "Parole board or sentencing guideline matrix",
    clarifyingQuestion:
      "Are you referencing your parole/sentencing guideline matrix for a board or court packet?",
    evidenceNote:
      "Detected 'matrix'—commonly used for board time guidelines in Utah/DOC records.",
    riskWeight: 10,
  },
  {
    symbol: "crisis_overload",
    pattern: /\b(can't do this anymore|end it|give up on everything|no way out|kill myself)\b/i,
    candidateMeanings: ["Immediate acute safety crisis requiring Gabriel override"],
    defaultInterpretation: "Acute safety crisis",
    clarifyingQuestion:
      "I'm switching to Gabriel right now. Are you in a safe place at this moment?",
    evidenceNote: "Acute distress phrase detected. Gabriel hard override (>70 risk) engaged.",
    riskWeight: 85,
  },
];

export interface UserBaselineMemory {
  userId: string;
  establishedAt: string;
  interactionCount: number;
  /** Baseline 0-100 norms across the 8 Life Domains */
  domainBaselines: AtomScoreMap;
  /** Locked vocabulary symbol meanings so Nikola never asks the same question twice */
  lockedVocabulary: Record<string, { meaning: string; confidence: number; lockedAt: string }>;
  /** Previously asked clarifying questions (Emotion-to-Question hard rule: never ask twice) */
  askedQuestionsHistory: string[];
  lastCleanFMScore: number;
}

export interface ActiveUseProtocolState {
  activeUseDetected: boolean;
  signupConsentGranted: boolean;
  triggerConsentGranted: boolean;
  doubleConsentSatisfied: boolean;
  fencedFromFMScore: boolean;
  reliefSoughtPrompt: string;
  cognitiveRestructuringFollowUp: string;
}

export interface DisambiguationLoopTrace {
  detectedSymbols: Array<{
    symbol: string;
    interpretedMeaning: string;
    evidenceNote: string;
    lockedInVocabProfile: boolean;
  }>;
  confidence: number;
  threshold: number;
  requiresClarification: boolean;
  clarifyingQuestion: string | null;
  evidenceSurfaced: string | null;
  lockedMeaningWrittenToMemory: boolean;
}

export type EvidenceTaxonomyClass =
  | "OBSERVED"
  | "ESTIMATED"
  | "CAUSAL_ESTIMATE"
  | "SELF_REPORT"
  | "INFERENCE";

export type InvestigativeSeriesId =
  | "the_deal_clock"
  | "the_price_of_waiting"
  | "freedom_has_a_price"
  | "the_machine_in_the_room";

export interface PretrialEconomicPressureInput {
  daysDetainedPretrial: number;
  bailAmountUsd: number;
  monthlyIncomeUsd: number;
  releasedWithin24HoursOfPlea: boolean;
  disruptions: Array<"job_lost" | "housing_lost" | "vehicle_impounded" | "benefits_cut" | "custody_disrupted">;
  algorithmRiskToolUsed?: boolean;
}

export interface PretrialEconomicPressureResult {
  overallIndex: number;
  dealClockBracket: "0_days" | "1_3_days" | "4_7_days" | "8_14_days" | "15_30_days" | "31_plus_days";
  takeDealToGetOutProxy: boolean;
  bailToMonthlyIncomeRatio: number;
  components: Array<{
    name: string;
    valueLabel: string;
    scoreContribution: number;
    evidenceClass: EvidenceTaxonomyClass;
    investigativeLane: InvestigativeSeriesId;
    citation: string;
  }>;
}

/**
 * Transparent Pretrial Economic Pressure Index (PEPI)
 * Built from observable components (never an opaque black-box score) per Felon's Melon Deep Research.
 */
export function calculatePretrialEconomicPressureIndex(
  input: PretrialEconomicPressureInput,
): PretrialEconomicPressureResult {
  const days = Math.max(0, Math.round(input.daysDetainedPretrial));
  const bail = Math.max(0, input.bailAmountUsd);
  const income = Math.max(1, input.monthlyIncomeUsd);
  const bailRatio = Number((bail / income).toFixed(2));

  const dealClockBracket: PretrialEconomicPressureResult["dealClockBracket"] =
    days === 0
      ? "0_days"
      : days <= 3
        ? "1_3_days"
        : days <= 7
          ? "4_7_days"
          : days <= 14
            ? "8_14_days"
            : days <= 30
              ? "15_30_days"
              : "31_plus_days";

  const detentionScore = Math.min(35, Math.round((Math.min(days, 31) / 31) * 35));
  const bailScore = bail === 0 ? 0 : Math.min(25, Math.round(Math.min(bailRatio, 3) * 8.33));
  const pleaReleaseScore = input.releasedWithin24HoursOfPlea ? 20 : 0;
  const disruptionScore = Math.min(20, input.disruptions.length * 5);

  const overallIndex = Math.min(
    100,
    detentionScore + bailScore + pleaReleaseScore + disruptionScore,
  );

  return {
    overallIndex,
    dealClockBracket,
    takeDealToGetOutProxy: days > 0 && input.releasedWithin24HoursOfPlea,
    bailToMonthlyIncomeRatio: bailRatio,
    components: [
      {
        name: "The Deal Clock (Pretrial Detention Duration)",
        valueLabel: `${days} days detained (BJS 2024 national avg: 31 days; 68.4% of jail population unconvicted)`,
        scoreContribution: detentionScore,
        evidenceClass: "OBSERVED",
        investigativeLane: "the_deal_clock",
        citation:
          "Koppel et al. (NYC quasi-experimental): any pretrial detention increases guilty plea probability by +23 percentage points.",
      },
      {
        name: "Freedom Has a Price (Bail vs. Documented Monthly Income)",
        valueLabel: `$${bail.toLocaleString()} bail vs. $${income.toLocaleString()}/mo income (${bailRatio}x monthly income)`,
        scoreContribution: bailScore,
        evidenceClass: "OBSERVED",
        investigativeLane: "freedom_has_a_price",
        citation:
          "BJS SCPS national defendant bail series remains frozen at 2009; local docket-to-income ratio supplies transparent contemporary proof.",
      },
      {
        name: "Same-Day Plea-for-Release Proxy ('Take the Deal to Get Out')",
        valueLabel: input.releasedWithin24HoursOfPlea
          ? "POSITIVE PROXY: Guilty plea occurred on or immediately before release date"
          : "No immediate plea-for-release timestamp match",
        scoreContribution: pleaReleaseScore,
        evidenceClass: "OBSERVED",
        investigativeLane: "the_deal_clock",
        citation:
          "Dobbie, Goldin & Yang (AER): detention weakens bargaining position and increases conviction primarily via guilty pleas (~$30k PV lost earnings/benefits).",
      },
      {
        name: "The Price of Waiting (Material Foothold Losses While Detained)",
        valueLabel:
          input.disruptions.length > 0
            ? `${input.disruptions.length} documented loss(es): ${input.disruptions.join(", ").replaceAll("_", " ")}`
            : "0 material losses logged",
        scoreContribution: disruptionScore,
        evidenceClass: "SELF_REPORT",
        investigativeLane: "the_price_of_waiting",
        citation:
          "Harvard 'Difference a Day Makes' (258 interviews, 320h jail observation): rapid job, housing, vehicle, and debt losses accumulate within the first week.",
      },
    ],
  };
}

export interface MembraneSyncSignal {
  id: string;
  label: string;
  category: "recovery_core" | "employment_inference";
  visibility: "shared" | "private" | "unsure_private";
  evidenceClass: EvidenceTaxonomyClass;
  description: string;
}

export interface MythosPipelineInput {
  userId?: string;
  message: string;
  primaryLane?: string;
  timeHorizon?: string;
  clarityLevel?: string;
  /** Tunable confidence seam between fast-path and Nikola disambiguation (default 0.8) */
  confidenceThreshold?: number;
  /** Optional 8-domain check-in ratings (0-100 or 1-5) */
  domainRatings?: Partial<Record<LifeAtom, number>>;
  /** Historical sessions for FM Score calculation */
  priorSessions?: FMScoreSession[];
  /** Existing per-user baseline memory */
  baselineMemory?: UserBaselineMemory | null;
  /** Active Use Protocol double-consent flags */
  signupActiveUseConsent?: boolean;
  triggerActiveUseConsent?: boolean;
  /** User's answer to "What relief are you seeking right now?" */
  reliefSoughtAnswer?: string;
  /** Explicitly locked symbol override from user clarification */
  lockSymbolConfirmation?: { symbol: string; meaning: string };
}

export interface MythosPipelineResult {
  engineA: EngineAResult;
  disambiguation: DisambiguationLoopTrace;
  activeCoach: MythosCoachProfile;
  gabrielOverrideTriggered: boolean;
  riskScore: number;
  urgencyFlag: "HIGH" | "NORMAL";
  queueDisposition: "FAST_TRACK_IMMEDIATE" | "BATCH_QUEUED";
  activeUseProtocol: ActiveUseProtocolState;
  baselineMemory: UserBaselineMemory;
  domainDeltas: Record<LifeAtom, number>;
  fmScoreResult: {
    score: number;
    heldAtLastCleanValue: boolean;
    corruptedStateDetected: boolean;
    cleanSessionCount30Days: number;
  };
  coachResponse: {
    headline: string;
    body: string;
    followUpQuestion: string | null;
  };
  membraneSignals: MembraneSyncSignal[];
}

export const DEFAULT_DOMAIN_BASELINES: AtomScoreMap = {
  Housing: 55,
  Employment: 50,
  Recovery: 60,
  Legal: 55,
  Financial: 45,
  Social: 55,
  Cognitive: 55,
  Progress: 55,
};

export function createDefaultBaselineMemory(userId = "fm-member"): UserBaselineMemory {
  return {
    userId,
    establishedAt: new Date().toISOString(),
    interactionCount: 0,
    domainBaselines: { ...DEFAULT_DOMAIN_BASELINES },
    lockedVocabulary: {},
    askedQuestionsHistory: [],
    lastCleanFMScore: 78,
  };
}

function clamp(val: number, min = 0, max = 100): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Runs the complete 1.0 Mythos Inference Pipeline in strict order:
 *   1. preDisambiguation -> EngineA -> postDisambiguation
 *   2. 6-Step Disambiguation Loop (vocab profile + 0.8 confidence threshold)
 *   3. Scoring & Risk extraction (0-100) + Gabriel Hard Override (> 70)
 *   4. Active Use Protocol (Double-Consent + Score Fencing)
 *   5. Baseline Memory delta update & FM Score calculation
 *   6. 3-Column Membrane signal partitioning (Core Recovery Vault vs Employment Signal)
 */
export function runMythosInferencePipeline(
  input: MythosPipelineInput,
): MythosPipelineResult {
  const userId = input.userId || "fm-member";
  const threshold =
    typeof input.confidenceThreshold === "number"
      ? Math.max(0.4, Math.min(0.99, input.confidenceThreshold))
      : 0.8;

  // Clone or initialize baseline memory BEFORE scoring (per §2 Post-paste rule #2)
  const memory: UserBaselineMemory = input.baselineMemory
    ? {
        ...input.baselineMemory,
        domainBaselines: { ...input.baselineMemory.domainBaselines },
        lockedVocabulary: { ...input.baselineMemory.lockedVocabulary },
        askedQuestionsHistory: [...input.baselineMemory.askedQuestionsHistory],
      }
    : createDefaultBaselineMemory(userId);

  if (input.lockSymbolConfirmation) {
    memory.lockedVocabulary[input.lockSymbolConfirmation.symbol] = {
      meaning: input.lockSymbolConfirmation.meaning,
      confidence: 0.96,
      lockedAt: new Date().toISOString(),
    };
  }

  // Step 1: Engine A (preDisambiguation -> postDisambiguation)
  const engineAInput: EngineAInput = {
    userId,
    primaryLane: input.primaryLane ?? "both",
    timeHorizon: input.timeHorizon ?? "This week",
    clarityLevel: input.clarityLevel ?? "clear goal",
    obstaclesText: input.message,
  };
  const engineA = runEngineA(engineAInput);

  // Step 2: Core FM Inference & 6-Step Vocabulary Disambiguation Loop
  const coreInference = runFMInference({
    latestMessage: input.message,
  });

  const matchedSymbols = REENTRY_VOCAB_SYMBOLS.filter((entry) =>
    entry.pattern.test(input.message),
  );

  const detectedSymbols = matchedSymbols.map((sym) => {
    const locked = memory.lockedVocabulary[sym.symbol];
    return {
      symbol: sym.symbol,
      interpretedMeaning: locked ? locked.meaning : sym.defaultInterpretation,
      evidenceNote: sym.evidenceNote,
      lockedInVocabProfile: Boolean(locked),
    };
  });

  const unlockedSymbols = matchedSymbols.filter(
    (sym) => !memory.lockedVocabulary[sym.symbol],
  );

  // Confidence calculation: starts from coreInference, boosted by vocab profile locks, reduced by unlocked ambiguous symbols
  let disambiguationConfidence = coreInference.confidence;
  if (input.message.trim().split(/\s+/).length >= 8) {
    disambiguationConfidence += 0.25;
  }
  if (unlockedSymbols.length === 0) {
    disambiguationConfidence = Math.max(disambiguationConfidence, 0.84);
  } else {
    disambiguationConfidence = Math.min(disambiguationConfidence, 0.68);
  }
  disambiguationConfidence = Number(
    Math.max(0.2, Math.min(0.99, disambiguationConfidence)).toFixed(2),
  );

  // Emotion-to-Question Hard Rule (§6): never ask the same clarifying question twice
  const candidateSymbolToClarify = unlockedSymbols.find(
    (sym) => !memory.askedQuestionsHistory.includes(sym.clarifyingQuestion),
  );

  const requiresClarification =
    disambiguationConfidence < threshold && Boolean(candidateSymbolToClarify);

  let clarifyingQuestion: string | null = null;
  let evidenceSurfaced: string | null = null;
  let lockedMeaningWrittenToMemory = false;

  if (requiresClarification && candidateSymbolToClarify) {
    clarifyingQuestion = candidateSymbolToClarify.clarifyingQuestion;
    evidenceSurfaced = candidateSymbolToClarify.evidenceNote;
    memory.askedQuestionsHistory.push(clarifyingQuestion);
  } else {
    // Step 6 of Disambiguation Loop: Lock meaning + store confidence in coach_memory
    for (const sym of unlockedSymbols) {
      memory.lockedVocabulary[sym.symbol] = {
        meaning: sym.defaultInterpretation,
        confidence: disambiguationConfidence,
        lockedAt: new Date().toISOString(),
      };
      lockedMeaningWrittenToMemory = true;
    }
  }

  // Step 3: Active Use Protocol Detection & Double-Consent Score Fencing (§8)
  const activeUseDetected =
    matchedSymbols.some((sym) => sym.activeUseSignal) ||
    /\b(using|got high|relapsed|drank|smoked|dropped dirty|active use)\b/i.test(
      input.message,
    );

  const signupConsentGranted = input.signupActiveUseConsent ?? true;
  const triggerConsentGranted = input.triggerActiveUseConsent ?? false;
  const doubleConsentSatisfied = signupConsentGranted && triggerConsentGranted;

  const activeUseProtocol: ActiveUseProtocolState = {
    activeUseDetected,
    signupConsentGranted,
    triggerConsentGranted,
    doubleConsentSatisfied,
    // Hard data rule (§8): substance-influenced check-ins MUST NOT feed the FM Score
    fencedFromFMScore: activeUseDetected,
    reliefSoughtPrompt:
      "No lectures here—your FM Score is fenced and protected. What relief or escape are you trying to get right now (sleep, quiet head, pain relief, or dropping pressure)?",
    cognitiveRestructuringFollowUp: input.reliefSoughtAnswer
      ? `You named the real need ("${input.reliefSoughtAnswer}"). Let's meet that exact need for the next 2 hours without burning tomorrow's freedom.`
      : "Once we name the relief you're looking for, we can target that exact pressure point without nuking your recovery portfolio.",
  };

  // Step 4: Risk Extraction (0-100) & Hard Gabriel Override when risk > 70 (§4, §7)
  const symbolRiskBoost = matchedSymbols.reduce((sum, s) => sum + s.riskWeight, 0);
  const riskScore = clamp(
    Math.max(
      coreInference.riskLevel,
      Math.round(
        coreInference.socialState.urgency * 0.45 +
          coreInference.socialState.overwhelm * 0.45 +
          symbolRiskBoost,
      ),
    ),
  );

  const gabrielOverrideTriggered = riskScore > 70;
  const urgencyFlag: "HIGH" | "NORMAL" =
    gabrielOverrideTriggered || coreInference.socialState.urgency >= 70
      ? "HIGH"
      : "NORMAL";
  const queueDisposition =
    urgencyFlag === "HIGH" ? "FAST_TRACK_IMMEDIATE" : "BATCH_QUEUED";

  // Step 5: 4-Coach Selection (Gabriel > Nikola > Atlas > Curie)
  let selectedCoachId: MythosCoachId = "nikola";
  if (gabrielOverrideTriggered) {
    selectedCoachId = "gabriel";
  } else if (requiresClarification || coreInference.domainPrimary === "work" || coreInference.domainPrimary === "money") {
    selectedCoachId = "nikola";
  } else if (coreInference.socialState.activation >= 45) {
    selectedCoachId = "atlas";
  } else {
    selectedCoachId = "curie";
  }

  const activeCoach = MYTHOS_COACH_PROFILES[selectedCoachId];

  // Step 6: User Baseline Memory Deltas & 8-Domain FM Score Update
  const todayRatings: AtomScoreMap = { ...memory.domainBaselines };
  for (const atom of LIFE_ATOMS) {
    const provided = input.domainRatings?.[atom];
    if (typeof provided === "number") {
      todayRatings[atom] = provided <= 5 ? clamp(provided * 20) : clamp(provided);
    }
  }

  // Adjust today's inferred domain based on momentum vs risk if not fenced
  if (!activeUseProtocol.fencedFromFMScore) {
    if (coreInference.domainPrimary === "work") {
      todayRatings.Employment = clamp(todayRatings.Employment + (coreInference.momentum > 20 ? 6 : 2));
    } else if (coreInference.domainPrimary === "housing") {
      todayRatings.Housing = clamp(todayRatings.Housing + 4);
    } else if (coreInference.domainPrimary === "legal") {
      todayRatings.Legal = clamp(todayRatings.Legal + 4);
    } else if (coreInference.domainPrimary === "recovery") {
      todayRatings.Recovery = clamp(todayRatings.Recovery + 5);
    }
  }

  const domainDeltas = LIFE_ATOMS.reduce((acc, atom) => {
    acc[atom] = todayRatings[atom] - memory.domainBaselines[atom];
    return acc;
  }, {} as Record<LifeAtom, number>);

  const todaySession: FMScoreSession = {
    session_date: new Date().toISOString().slice(0, 10),
    atom_scores: todayRatings,
    corrupted_state: activeUseProtocol.fencedFromFMScore || gabrielOverrideTriggered,
    goal_completion: { completed_count: 1, total_count: 1 },
    verification: { self_reported_count: 1, verified_count: 1 },
  };

  const sessionsForScoring = [...(input.priorSessions ?? []), todaySession];
  const rawScoreResult = calculateFMScore({
    sessions: sessionsForScoring,
    previous_clean_score: memory.lastCleanFMScore,
  });

  if (!rawScoreResult.held_at_last_clean_value) {
    memory.lastCleanFMScore = rawScoreResult.score;
    // Gently adapt baseline memory (10% EMA) on clean check-ins
    for (const atom of LIFE_ATOMS) {
      memory.domainBaselines[atom] = clamp(
        memory.domainBaselines[atom] * 0.9 + todayRatings[atom] * 0.1,
      );
    }
  }
  memory.interactionCount += 1;

  // Step 7: Coach Response Composition
  let headline = `${activeCoach.name} (${activeCoach.empathyWeight}/${activeCoach.directnessWeight} Empathy/Directness)`;
  let body = coreInference.nextBestAction.description;
  let followUpQuestion: string | null = clarifyingQuestion;

  if (gabrielOverrideTriggered) {
    headline = "Gabriel · Hard Safety Override Active (Risk > 70)";
    body =
      "Your historical FM Score is frozen at its last clean value (" +
      memory.lastCleanFMScore +
      "). We are dropping every extra task right now and focusing on one protective step.";
    followUpQuestion =
      "Are you in a safe location for the next hour, and do you want to switch your dashboard into Low-Energy mode?";
  } else if (activeUseProtocol.activeUseDetected) {
    headline = "Gabriel & Nikola · Active Use Protocol (Score-Fenced)";
    body = activeUseProtocol.cognitiveRestructuringFollowUp;
    followUpQuestion = activeUseProtocol.reliefSoughtPrompt;
  } else if (requiresClarification && clarifyingQuestion) {
    headline = "Nikola · Evidence-Backed Disambiguation";
    body = `Before I lock this into your plan: ${evidenceSurfaced}`;
    followUpQuestion = clarifyingQuestion;
  } else if (selectedCoachId === "atlas") {
    headline = "Atlas · Action Execution Mode (40/60)";
    body = `Confidence is locked (${Math.round(disambiguationConfidence * 100)}%). Next move: ${coreInference.nextBestAction.label} — ${coreInference.nextBestAction.description}`;
  } else if (selectedCoachId === "curie") {
    headline = "Curie · Pattern & Insight Mode (60/40)";
    body = `Your baseline delta shows movement in ${coreInference.domainPrimary}. ${coreInference.nextBestAction.description}`;
  }

  // Step 8: 3-Column Membrane Signal Partitioning (Column 1: What You Told Sparky)
  const membraneSignals: MembraneSyncSignal[] = [
    {
      id: "mem-work-readiness",
      label: `Domain Focus: ${coreInference.domainPrimary.toUpperCase()} (${coreInference.nextBestAction.label})`,
      category: "employment_inference",
      visibility: "shared",
      evidenceClass: "INFERENCE",
      description:
        "Scoped employment & readiness signal eligible for Nikola job matching if you approve.",
    },
    {
      id: "mem-clean-score",
      label: `Verified FM Score (${rawScoreResult.score}/100) & Baseline Delta`,
      category: "employment_inference",
      visibility: "shared",
      evidenceClass: "OBSERVED",
      description:
        "Shows your verified consistency score without exposing raw check-in text.",
    },
    {
      id: "mem-recovery-fenced",
      label: activeUseProtocol.activeUseDetected
        ? "Active Use Protocol Check-In (Fenced from FM Score)"
        : "Private Check-In Reflection & Social State",
      category: "recovery_core",
      visibility: "private",
      evidenceClass: "SELF_REPORT",
      description:
        "Strictly isolated in Main Recovery DB. Never crosses the membrane to employers or landlords.",
    },
  ];

  return {
    engineA,
    disambiguation: {
      detectedSymbols,
      confidence: disambiguationConfidence,
      threshold,
      requiresClarification,
      clarifyingQuestion,
      evidenceSurfaced,
      lockedMeaningWrittenToMemory,
    },
    activeCoach,
    gabrielOverrideTriggered,
    riskScore,
    urgencyFlag,
    queueDisposition,
    activeUseProtocol,
    baselineMemory: memory,
    domainDeltas,
    fmScoreResult: {
      score: rawScoreResult.score,
      heldAtLastCleanValue: rawScoreResult.held_at_last_clean_value,
      corruptedStateDetected: rawScoreResult.corrupted_state_detected,
      cleanSessionCount30Days: rawScoreResult.clean_session_count_30_days,
    },
    coachResponse: {
      headline,
      body,
      followUpQuestion,
    },
    membraneSignals,
  };
}
