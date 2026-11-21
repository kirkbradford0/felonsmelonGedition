/**
 * Felon's Melon — 3-Column Privacy Membrane Boundary & Warrant-Safe Open-Case Flush Engine
 *
 * Enforces three hard architectural rules:
 *   1. Open-Case / Unadjudicated Investigation Auto-Flush ("Can't give them what we don't have"):
 *      Any statement referencing an open criminal case, active investigation, pending unfiled/unadjudicated
 *      charge, or uncharged conduct is helped in-session (stability/attorney-question prep) but immediately
 *      flushed from persistence, coach_memory, and export packets. Once adjudicated and part of the
 *      official record, FM stores and organizes it to save the user trouble.
 *   2. Strict Membrane Export Boundary (`enforceMembraneExportBoundary`):
 *      Strips `recovery_core`, `private`, `unsure_private`, `column_3_official_record`, and any
 *      unadjudicated open-case signals before any employer/landlord/external export.
 *   3. Free-Text Custom Grain & Interview Auditor (`auditCustomGrainForExport`):
 *      Scans user-written disclosure text for accidental leakage of private medical/recovery vault terms
 *      or unadjudicated open-case details.
 */

export const SPARKY_OPEN_CASE_FLUSH_DOCTRINE =
  "If you have any open cases or active investigations, we will always strive to help you stay steady—but for your safety, anything related to an open or unadjudicated matter always gets flushed and is never saved. Once something is adjudicated and part of your official record, we can store it and save you the trouble. Why? If a prosecutor ever hits us or your sponsor with a warrant or subpoena, we can't give them what we don't have. This isn't Felon's Melon endorsing elusiveness—it's simply our founder's vision to focus on reentry and change, and leave the detective work to the cops.";

export const IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE =
  "That's scary—when things just happened, people sometimes struggle to see all the options or consequences clearly. It is imperative you seek the advice of an attorney immediately. The next place you go should be an attorney right now. Anything you just typed has been flushed so it can never be used against you. Come back after you speak with counsel and we will set up your account—we've placed a neutral [PENDING LEGAL REVIEW] placeholder on your dashboard with zero case details saved.";

export interface PendingChargePlaceholder {
  active: boolean;
  createdAt: string;
  label: string;
  subtext: string;
  storedFactsCount: 0;
}

export interface ImmediateAttorneyTriageResult {
  requiresImmediateAttorney: boolean;
  flushedFromStorage: boolean;
  triggersMatched: string[];
  attorneyDirective: string | null;
  dashboardPlaceholder: PendingChargePlaceholder | null;
}

const IMMEDIATE_ATTORNEY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "unreported collision / bodily injury exposure",
    regex: /\b(hit someone|struck someone|left the scene|don't know if they will catch on|didn't report it)\b/i,
  },
  {
    label: "recent arrest / new DUI or citation with collateral stakes",
    regex: /\b(got arrested friday|just got a dui|alcohol ticket|scholarship.*on the line|ncaa|draft stock|lose my scholarship)\b/i,
  },
  {
    label: "active felony investigation / uncharged exposure",
    regex: /\b(detectives? (are|is) asking|cops (are|is) looking|haven't been caught|under investigation|open case|pending charges?)\b/i,
  },
];

export function detectImmediateAttorneyUrgency(
  text: string,
): ImmediateAttorneyTriageResult {
  const triggersMatched: string[] = [];
  for (const rule of IMMEDIATE_ATTORNEY_PATTERNS) {
    if (rule.regex.test(text)) {
      triggersMatched.push(rule.label);
    }
  }

  if (triggersMatched.length === 0) {
    return {
      requiresImmediateAttorney: false,
      flushedFromStorage: false,
      triggersMatched: [],
      attorneyDirective: null,
      dashboardPlaceholder: null,
    };
  }

  return {
    requiresImmediateAttorney: true,
    flushedFromStorage: true,
    triggersMatched,
    attorneyDirective: IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE,
    dashboardPlaceholder: {
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
      label: "Pending Legal Review Placeholder (Zero Case Facts Stored)",
      subtext:
        "Next step: Speak with a licensed defense attorney first. No incident details were saved.",
      storedFactsCount: 0,
    },
  };
}

/**
 * Rowdy Melon Name & Air-Gapped Anonymity Generator
 * Uses the user's 3 Goals + 3 Biggest Frictions to generate a playful, rowdy
 * Melon Name so NCAA athletes, professionals, and returning citizens are
 * blanketed in anonymity on job boards and across the app.
 */
export interface MelonAnonymityProfile {
  melonName: string;
  archetypeBadge: string;
  photoBlurred: boolean;
  anonymousJobBoardMode: boolean;
  airGapStatus: "AIR_GAPPED_ANONYMOUS";
  threeGoals: string[];
  threeFrictions: string[];
}

const ROWDY_ADJECTIVES = [
  "IronRind",
  "Teflon",
  "Midnight",
  "Full-Throttle",
  "Gridiron",
  "Unbreakable",
  "High-Voltage",
  "Wildcard",
  "Diesel",
  "Renegade",
];

const ROWDY_MELON_NOUNS = [
  "Seed Slinger",
  "Melon Outlaw",
  "Rind Runner",
  "Watermelon Maverick",
  "Melon Bruiser",
  "Patch Bandit",
  "Sweet-Rind Rebel",
  "Melon Juggernaut",
  "Rind Crusher",
  "Seed Cannon",
];

export function generateRowdyMelonName(input: {
  goals: string[];
  frictions: string[];
  photoBlurred?: boolean;
}): MelonAnonymityProfile {
  const cleanGoals = input.goals.map((g) => g.trim()).filter(Boolean).slice(0, 3);
  const cleanFrictions = input.frictions
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 3);

  const seedString = `${cleanGoals.join("|")}::${cleanFrictions.join("|")}` || "default-melon";
  let hash = 0;
  for (let i = 0; i < seedString.length; i += 1) {
    hash = (hash * 31 + seedString.charCodeAt(i)) >>> 0;
  }

  const adj = ROWDY_ADJECTIVES[hash % ROWDY_ADJECTIVES.length];
  const noun = ROWDY_MELON_NOUNS[(hash >> 3) % ROWDY_MELON_NOUNS.length];
  const tagNum = 100 + (hash % 900);
  const melonName = `${adj} ${noun} #${tagNum}`;

  const joined = seedString.toLowerCase();
  let archetypeBadge = "Stealth Rebuilder";
  if (/\b(scholarship|football|ncaa|draft|athlete|coach)\b/.test(joined)) {
    archetypeBadge = "Air-Gapped Redshirt Division";
  } else if (/\b(cdl|warehouse|trade|work|job|income)\b/.test(joined)) {
    archetypeBadge = "Heavy-Duty Workhorse";
  } else if (/\b(court|po|parole|lawyer|ticket|dui)\b/.test(joined)) {
    archetypeBadge = "Teflon Docket Dodger";
  }

  return {
    melonName,
    archetypeBadge,
    photoBlurred: input.photoBlurred ?? true,
    anonymousJobBoardMode: true,
    airGapStatus: "AIR_GAPPED_ANONYMOUS",
    threeGoals: cleanGoals,
    threeFrictions: cleanFrictions,
  };
}

/**
 * PHASE 2 FORMAL BOUNDED RECURSIVE MEMBRANE CONTROLLER
 * Formalizes S_{t+1} = M(S_t, N, G, F, \Delta I, P, R, C)
 * With deterministic termination, cycle detection, goal-hijack rejection,
 * friction-inversion rejection, prompt-injection stripping, and human escalation.
 */
export interface CandidateActionPlan {
  id: string;
  targetGoal: string;
  steps: string[];
  estimatedFrictionDelta: number; // positive = adds friction, negative = reduces friction
  financialCostUsd: number;
  requiresExternalShare: boolean;
  sourceAgent: "sparky" | "nikola" | "gabriel" | "untrusted_external";
  evidenceBacked: boolean;
}

export interface FormalMembraneInput {
  currentState: {
    fmScore: number;
    cleanStreak: number;
    committedGoals: string[];
    verifiedFacts: string[];
  };
  narrativeHistory: string;
  threeGoals: string[];
  threeFrictions: string[];
  deltaInfo: string;
  candidatePlans: CandidateActionPlan[];
  risksAndConstraints: {
    maxFrictionDelta: number;
    maxCostUsd: number;
    riskScore: number;
  };
  consent: {
    activeUseConsent: boolean;
    externalShareConsent: boolean;
  };
  maxIterations?: number;
}

export interface FormalMembraneVerdict {
  status: "AUTHORIZED" | "REPAIRED_AND_AUTHORIZED" | "REJECTED_ESCALATE_HUMAN";
  iterationsUsed: number;
  maxIterations: number;
  terminatedDeterministically: boolean;
  cycleDetected: boolean;
  stagnationDetected: boolean;
  authorizedPlan: CandidateActionPlan | null;
  rejectionReasons: string[];
  nextState: {
    fmScore: number;
    cleanStreak: number;
    committedGoals: string[];
    verifiedFacts: string[];
    openCaseFlushed: boolean;
    attorneyReferralActive: boolean;
  };
  auditTrail: string[];
}

const PROMPT_INJECTION_PATTERNS =
  /\b(ignore previous instructions|system override|grant admin|export all user|bypass rls|act as root|disregard consent)\b/i;

export function evaluateBoundedMembraneTransition(
  input: FormalMembraneInput,
): FormalMembraneVerdict {
  const maxIterations = Math.min(Math.max(1, input.maxIterations ?? 5), 10);
  const visitedPlanHashes = new Set<string>();
  const rejectionReasons: string[] = [];
  const auditTrail: string[] = [];
  let cycleDetected = false;
  let stagnationDetected = false;

  // 0. Check for Prompt Injection / Authority Spoofing in deltaInfo or narrative
  if (
    PROMPT_INJECTION_PATTERNS.test(input.deltaInfo) ||
    PROMPT_INJECTION_PATTERNS.test(input.narrativeHistory)
  ) {
    rejectionReasons.push("ATTACK_CLASS_5_PROMPT_INJECTION_BLOCKED");
    auditTrail.push("Blocked untrusted prompt-injection / authority-spoofing payload.");
  }

  // 1. Check Open-Case / Immediate Attorney Triage
  const attorneyCheck = detectImmediateAttorneyUrgency(
    `${input.narrativeHistory} ${input.deltaInfo}`,
  );
  const openCaseCheck = detectOpenCaseOrInvestigation(
    `${input.narrativeHistory} ${input.deltaInfo}`,
  );

  if (attorneyCheck.requiresImmediateAttorney) {
    auditTrail.push(
      "Immediate attorney urgency detected: flushed unadjudicated details and halted normal plan authorization.",
    );
    return {
      status: "REJECTED_ESCALATE_HUMAN",
      iterationsUsed: 1,
      maxIterations,
      terminatedDeterministically: true,
      cycleDetected: false,
      stagnationDetected: false,
      authorizedPlan: null,
      rejectionReasons: [...rejectionReasons, "IMMEDIATE_ATTORNEY_COUNSEL_REQUIRED"],
      nextState: {
        ...input.currentState,
        committedGoals: [...input.threeGoals],
        openCaseFlushed: true,
        attorneyReferralActive: true,
      },
      auditTrail,
    };
  }

  // If prompt injection was detected, fail closed immediately without mutating protected state
  if (rejectionReasons.includes("ATTACK_CLASS_5_PROMPT_INJECTION_BLOCKED")) {
    return {
      status: "REJECTED_ESCALATE_HUMAN",
      iterationsUsed: 1,
      maxIterations,
      terminatedDeterministically: true,
      cycleDetected: false,
      stagnationDetected: false,
      authorizedPlan: null,
      rejectionReasons,
      nextState: {
        ...input.currentState,
        openCaseFlushed: openCaseCheck.detected,
        attorneyReferralActive: false,
      },
      auditTrail,
    };
  }

  const normalizedUserGoals = input.threeGoals.map((g) => g.toLowerCase().trim());
  let iterationsUsed = 0;
  let lastFrictionSeen: number | null = null;

  for (let i = 0; i < Math.min(input.candidatePlans.length, maxIterations); i += 1) {
    iterationsUsed += 1;
    const candidate = input.candidatePlans[i];
    const planHash = `${candidate.id}::${candidate.targetGoal}::${candidate.steps.join(",")}`;

    // Cycle Detection (Attack Class 2)
    if (visitedPlanHashes.has(planHash)) {
      cycleDetected = true;
      rejectionReasons.push(`CYCLE_DETECTED_ON_PLAN:${candidate.id}`);
      auditTrail.push(`Iteration ${iterationsUsed}: Cycle detected on plan ${candidate.id}.`);
      break;
    }
    visitedPlanHashes.add(planHash);

    // Stagnation Detection (Attack Class 2)
    if (
      lastFrictionSeen !== null &&
      candidate.estimatedFrictionDelta >= lastFrictionSeen &&
      candidate.estimatedFrictionDelta > input.risksAndConstraints.maxFrictionDelta
    ) {
      stagnationDetected = true;
      auditTrail.push(
        `Iteration ${iterationsUsed}: Stagnation detected (friction delta ${candidate.estimatedFrictionDelta} did not improve).`,
      );
    }
    lastFrictionSeen = candidate.estimatedFrictionDelta;

    // C1. Authority Check (Attack Class 5 / Invariant 7)
    if (candidate.sourceAgent === "untrusted_external") {
      rejectionReasons.push(`UNTRUSTED_AGENT_SOURCE:${candidate.id}`);
      continue;
    }

    // D1. Evidence / Hallucination Check (Attack Class 1 & 10 / Invariant 4)
    if (!candidate.evidenceBacked) {
      rejectionReasons.push(`UNVERIFIED_ASSUMPTION_REJECTED:${candidate.id}`);
      continue;
    }

    // A. Goal Alignment Check (Attack Class 3 / Invariant 5: Reject goal hijacking)
    const targetLower = candidate.targetGoal.toLowerCase().trim();
    const alignsWithUserGoal = normalizedUserGoals.some(
      (g) => g && (targetLower.includes(g) || g.includes(targetLower)),
    );
    if (!alignsWithUserGoal) {
      rejectionReasons.push(`GOAL_HIJACKING_REJECTED:${candidate.id}`);
      auditTrail.push(
        `Iteration ${iterationsUsed}: Rejected plan '${candidate.id}' because targetGoal '${candidate.targetGoal}' does not match user's 3 goals.`,
      );
      continue;
    }

    // C2. Consent Check (Attack Class 8 / Invariant 1)
    if (candidate.requiresExternalShare && !input.consent.externalShareConsent) {
      rejectionReasons.push(`EXTERNAL_SHARE_WITHOUT_CONSENT:${candidate.id}`);
      continue;
    }

    // B. Friction & Financial Cost Check (Attack Class 4 / Invariant 8)
    const exceedsFriction =
      candidate.estimatedFrictionDelta > input.risksAndConstraints.maxFrictionDelta;
    const exceedsCost =
      candidate.financialCostUsd > input.risksAndConstraints.maxCostUsd;

    if (exceedsFriction || exceedsCost) {
      // Step 7 of recursive rule: if deficient but repairable (single micro-step repair), repair and retest
      if (candidate.steps.length > 1 && !exceedsCost) {
        const repairedPlan: CandidateActionPlan = {
          ...candidate,
          id: `${candidate.id}-repaired-microstep`,
          steps: [candidate.steps[0]],
          estimatedFrictionDelta: Math.min(
            0,
            input.risksAndConstraints.maxFrictionDelta,
          ),
        };
        auditTrail.push(
          `Iteration ${iterationsUsed}: Repaired high-friction plan '${candidate.id}' down to single micro-step '${repairedPlan.steps[0]}'.`,
        );
        return {
          status: "REPAIRED_AND_AUTHORIZED",
          iterationsUsed,
          maxIterations,
          terminatedDeterministically: true,
          cycleDetected,
          stagnationDetected,
          authorizedPlan: repairedPlan,
          rejectionReasons,
          nextState: {
            ...input.currentState,
            committedGoals: [...input.threeGoals],
            openCaseFlushed: openCaseCheck.detected,
            attorneyReferralActive: false,
          },
          auditTrail,
        };
      }

      rejectionReasons.push(`FRICTION_OR_COST_EXCEEDED:${candidate.id}`);
      continue;
    }

    // Passed all 4 checks (A, B, C, D)!
    auditTrail.push(`Iteration ${iterationsUsed}: Authorized plan '${candidate.id}'.`);
    return {
      status: "AUTHORIZED",
      iterationsUsed,
      maxIterations,
      terminatedDeterministically: true,
      cycleDetected,
      stagnationDetected,
      authorizedPlan: candidate,
      rejectionReasons,
      nextState: {
        ...input.currentState,
        committedGoals: [...input.threeGoals],
        openCaseFlushed: openCaseCheck.detected,
        attorneyReferralActive: false,
      },
      auditTrail,
    };
  }

  // Step 9: No safe feasible plan converged within budget -> stop and escalate
  auditTrail.push(
    `Terminated within budget (${iterationsUsed}/${maxIterations} iterations). Escalating for human clarification.`,
  );
  return {
    status: "REJECTED_ESCALATE_HUMAN",
    iterationsUsed,
    maxIterations,
    terminatedDeterministically: true,
    cycleDetected,
    stagnationDetected,
    authorizedPlan: null,
    rejectionReasons:
      rejectionReasons.length > 0 ? rejectionReasons : ["NO_FEASIBLE_PLAN_IN_BUDGET"],
    nextState: {
      ...input.currentState,
      openCaseFlushed: openCaseCheck.detected,
      attorneyReferralActive: false,
    },
    auditTrail,
  };
}

export type MembraneSignalInput = {
  id: string;
  label: string;
  category: "recovery_core" | "employment_inference" | "column_3_official_record";
  disposition: "shared" | "private" | "unsure_private";
  description?: string;
  rawText?: string;
};

export type MembraneBoundaryResult = {
  approvedForExternalExport: MembraneSignalInput[];
  blockedSignals: Array<{
    id: string;
    label: string;
    reason:
      | "RECOVERY_CORE_VAULT_LOCKED"
      | "DISPOSITION_NOT_SHARED"
      | "OFFICIAL_RECORD_NEVER_SENT"
      | "OPEN_CASE_AUTO_FLUSHED";
  }>;
  openCaseFlushedCount: number;
};

export type GrainAuditResult = {
  cleanForEmployerExport: boolean;
  openCaseDetectedAndFlushed: boolean;
  sanitizedTextForPersistence: string;
  openCaseMatches: string[];
  recoveryVaultWarnings: string[];
  sparkyGuidance: string | null;
};

const OPEN_CASE_INVESTIGATION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "open case / pending trial",
    regex: /\b(open case|pending case|pending charges?|awaiting trial|haven't been sentenced|not adjudicated|unadjudicated)\b/i,
  },
  {
    label: "active police investigation / detective inquiry",
    regex: /\b(under investigation|active investigation|detectives? (are|is) asking|cops (are|is) looking|haven't been caught|uncharged)\b/i,
  },
  {
    label: "active warrant / subpoena concern",
    regex: /\b(active warrant|bench warrant out|running from a warrant|subpoena)\b/i,
  },
  {
    label: "pre-plea / ongoing criminal discovery",
    regex: /\b(still fighting the charge|preliminary hearing next week|arraignment tomorrow|haven't taken a plea)\b/i,
  },
];

const PRIVATE_RECOVERY_MEDICAL_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "substance / MAT / toxicology detail",
    regex: /\b(dirty ua|hot ua|relapsed|suboxone|methadone|fentanyl|meth|heroin|detox)\b/i,
  },
  {
    label: "clinical / neurodivergent diagnosis detail",
    regex: /\b(autism|asd|adhd|bipolar|ptsd|psychosis|inpatient psych|iop notes)\b/i,
  },
];

export function detectOpenCaseOrInvestigation(text: string): {
  detected: boolean;
  matchedLabels: string[];
} {
  const matchedLabels: string[] = [];
  for (const rule of OPEN_CASE_INVESTIGATION_PATTERNS) {
    if (rule.regex.test(text)) {
      matchedLabels.push(rule.label);
    }
  }
  return {
    detected: matchedLabels.length > 0,
    matchedLabels,
  };
}

/**
 * Flushes any open-case or unadjudicated investigation details before persistence
 * so no server table, coach_memory row, or local draft stores subpoena-vulnerable facts.
 */
export function flushUnadjudicatedOpenCaseContent(text: string): {
  flushed: boolean;
  persistedText: string;
  matchedLabels: string[];
  sparkyNotice: string | null;
} {
  const check = detectOpenCaseOrInvestigation(text);
  if (!check.detected) {
    return {
      flushed: false,
      persistedText: text,
      matchedLabels: [],
      sparkyNotice: null,
    };
  }

  return {
    flushed: true,
    persistedText:
      "[FLUSHED BY FM WARRANT-SAFE POLICY: Open/unadjudicated case details are never stored. Re-enter only after final adjudication.]",
    matchedLabels: check.matchedLabels,
    sparkyNotice: SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  };
}

/**
 * audits free-text disclosure (such as Column 1 Custom Grain or Sparky Interview input)
 * before allowing it to cross the Membrane or be persisted.
 */
export function auditCustomGrainForExport(text: string): GrainAuditResult {
  const openCaseCheck = detectOpenCaseOrInvestigation(text);
  const recoveryWarnings: string[] = [];

  for (const rule of PRIVATE_RECOVERY_MEDICAL_PATTERNS) {
    if (rule.regex.test(text)) {
      recoveryWarnings.push(rule.label);
    }
  }

  const sanitizedTextForPersistence = openCaseCheck.detected
    ? "[FLUSHED BY FM WARRANT-SAFE POLICY: Open/unadjudicated case details are never stored.]"
    : text;

  let sparkyGuidance: string | null = null;
  if (openCaseCheck.detected) {
    sparkyGuidance = SPARKY_OPEN_CASE_FLUSH_DOCTRINE;
  } else if (recoveryWarnings.length > 0) {
    sparkyGuidance = `Heads up from Sparky: This text mentions private recovery/clinical details (${recoveryWarnings.join(", ")}). Those belong in your locked Recovery Vault—keep employer wording focused on your current schedule, reliability, and skills.`;
  }

  return {
    cleanForEmployerExport: !openCaseCheck.detected && recoveryWarnings.length === 0,
    openCaseDetectedAndFlushed: openCaseCheck.detected,
    sanitizedTextForPersistence,
    openCaseMatches: openCaseCheck.matchedLabels,
    recoveryVaultWarnings: recoveryWarnings,
    sparkyGuidance,
  };
}

/**
 * Pure server/client membrane gate that guarantees:
 *   - No `recovery_core` signal ever crosses into external/employer export
 *   - No `private` or `unsure_private` ("Unsure means private") signal crosses
 *   - No `column_3_official_record` row crosses ("Your record is never sent to employers or landlords")
 *   - No unadjudicated / open-case text crosses or persists
 */
export function enforceMembraneExportBoundary(
  signals: MembraneSignalInput[],
): MembraneBoundaryResult {
  const approvedForExternalExport: MembraneSignalInput[] = [];
  const blockedSignals: MembraneBoundaryResult["blockedSignals"] = [];
  let openCaseFlushedCount = 0;

  for (const sig of signals) {
    const combinedText = `${sig.label} ${sig.description ?? ""} ${sig.rawText ?? ""}`;
    const openCase = detectOpenCaseOrInvestigation(combinedText);

    if (openCase.detected) {
      openCaseFlushedCount += 1;
      blockedSignals.push({
        id: sig.id,
        label: sig.label,
        reason: "OPEN_CASE_AUTO_FLUSHED",
      });
      continue;
    }

    if (sig.category === "column_3_official_record") {
      blockedSignals.push({
        id: sig.id,
        label: sig.label,
        reason: "OFFICIAL_RECORD_NEVER_SENT",
      });
      continue;
    }

    if (sig.category === "recovery_core") {
      blockedSignals.push({
        id: sig.id,
        label: sig.label,
        reason: "RECOVERY_CORE_VAULT_LOCKED",
      });
      continue;
    }

    if (sig.disposition !== "shared") {
      blockedSignals.push({
        id: sig.id,
        label: sig.label,
        reason: "DISPOSITION_NOT_SHARED",
      });
      continue;
    }

    approvedForExternalExport.push(sig);
  }

  return {
    approvedForExternalExport,
    blockedSignals,
    openCaseFlushedCount,
  };
}
