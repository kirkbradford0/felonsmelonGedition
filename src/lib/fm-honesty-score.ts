export type HonestyEmploymentSignal = "strong" | "building" | "caution";

/** How intake/behavior patterns read — descriptive, not moral. */
export type HonestyPatternMode =
  | "aligned"
  | "self_drift"
  | "presentation_gap"
  | "mixed"
  | "insufficient_data";

export type HonestyScoreSession = {
  session_date: string;
  corrupted_state?: boolean | null;
  verification?: {
    self_reported_count?: number;
    verified_count?: number;
  } | null;
};

export type HonestyScoreBreakdown = {
  session_integrity: number;
  proof_truth_ratio: number;
  intake_consistency: number;
  disclosure_alignment: number;
};

/** Two-axis read on the same intake data. Higher = stronger signal, not a verdict. */
export type HonestyDimensions = {
  /** Cross-field contradictions that look unexamined — story to others may match a story to self. */
  self_narrative_drift: number;
  /** Disclosure/audience/urgency splits that look tactical — aware mismatch for this problem. */
  presentation_gap: number;
  mode: HonestyPatternMode;
};

export type HonestyScoreResult = {
  score: number;
  breakdown: HonestyScoreBreakdown;
  dimensions: HonestyDimensions;
  employmentSignal: HonestyEmploymentSignal;
  label: "Truthfulness";
  privateOnly: true;
};

export type HonestyScoreInput = {
  sessions: HonestyScoreSession[];
  intakeResponses?: Record<string, string | string[]>;
  self_reported_count?: number;
  verified_count?: number;
  reference_date?: Date | string;
};

export const HONESTY_SCORE_WEIGHT = 0.25;

export const FM_SCORE_WEIGHTS = {
  honesty: HONESTY_SCORE_WEIGHT,
  checkin: 0.25,
  atom: 0.25,
  goal: 0.25,
} as const;

const DAY_IN_MS = 86_400_000;

function clamp(value: number, min = 0, max = 100) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.max(min, Math.min(max, value));
}

function clampScore(value: number) {
  return Math.round(clamp(value));
}

function normalizeDateKey(value: Date | string) {
  const date =
    value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function getReferenceDateKey(sessions: HonestyScoreSession[], referenceDate?: Date | string) {
  const explicit = referenceDate ? normalizeDateKey(referenceDate) : null;
  if (explicit) {
    return explicit;
  }

  const newest = [...sessions]
    .map((session) => normalizeDateKey(session.session_date))
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);

  return newest ?? normalizeDateKey(new Date()) ?? "";
}

function getDaysBetween(startKey: string, endKey: string) {
  const start = new Date(`${startKey}T00:00:00.000Z`).getTime();
  const end = new Date(`${endKey}T00:00:00.000Z`).getTime();
  return Math.floor((end - start) / DAY_IN_MS);
}

function getThirtyDaySessions(sessions: HonestyScoreSession[], referenceDate?: Date | string) {
  const referenceDateKey = getReferenceDateKey(sessions, referenceDate);

  return sessions.filter((session) => {
    const sessionDateKey = normalizeDateKey(session.session_date);
    if (!sessionDateKey) {
      return false;
    }

    const daysAgo = getDaysBetween(sessionDateKey, referenceDateKey);
    return daysAgo >= 0 && daysAgo < 30;
  });
}

function isCorruptedSession(session: HonestyScoreSession) {
  return session.corrupted_state === true;
}

function calculateProofTruthRatio(input: HonestyScoreInput) {
  const sessionCounts = input.sessions
    .filter((session) => !isCorruptedSession(session))
    .reduce(
      (counts, session) => {
        counts.selfReported += session.verification?.self_reported_count ?? 0;
        counts.verified += session.verification?.verified_count ?? 0;
        return counts;
      },
      { selfReported: 0, verified: 0 },
    );

  const selfReported = input.self_reported_count ?? sessionCounts.selfReported;
  const verified = input.verified_count ?? sessionCounts.verified;
  const total = selfReported + verified;

  if (total <= 0) {
    return 0;
  }

  return clampScore((verified / total) * 100);
}

function readText(responses: Record<string, string | string[]>, key: string) {
  const value = responses[key];
  return typeof value === "string" ? value.trim() : "";
}

function readChoice(responses: Record<string, string | string[]>, key: string) {
  return readText(responses, key).toLowerCase();
}

function containsAny(text: string, needles: string[]) {
  const normalized = text.toLowerCase();
  return needles.some((needle) => normalized.includes(needle));
}

export function calculateSessionIntegrityScore(
  sessions: HonestyScoreSession[],
  referenceDate?: Date | string,
) {
  const windowSessions = getThirtyDaySessions(sessions, referenceDate);
  const corruptedCount = windowSessions.filter(isCorruptedSession).length;

  if (!windowSessions.length) {
    return 70;
  }

  return clampScore(100 - corruptedCount * 25);
}

export function calculateIntakeConsistencyScore(responses: Record<string, string | string[]> | undefined) {
  if (!responses || !Object.keys(responses).length) {
    return 60;
  }

  let score = 100;
  const employmentStatus = readChoice(responses, "employment_status");
  const isUnemployed = employmentStatus.includes("unemployed");
  const isEmployed =
    !isUnemployed &&
    (employmentStatus.includes("employed") || employmentStatus.includes("working"));
  const obstacles = [
    readText(responses, "obstacle_1_draft"),
    readText(responses, "obstacle_2_draft"),
    readText(responses, "obstacle_3_draft"),
    readText(responses, "obstacles_open"),
  ].join(" ");

  if (
    isEmployed &&
    containsAny(obstacles, ["unemployed", "need a job", "need job", "no income", "can't find work"])
  ) {
    score -= 18;
  }

  if (employmentStatus.includes("not looking") && readChoice(responses, "urgency_window") === "today") {
    score -= 20;
  }

  if (!readText(responses, "skills_top")) {
    score -= 12;
  }

  if (!readText(responses, "city_state")) {
    score -= 8;
  }

  if (
    readChoice(responses, "recovery_status") === "not in recovery" &&
    readText(responses, "substance_risk").length > 12
  ) {
    score -= 10;
  }

  return clampScore(score);
}

export function calculateDisclosureAlignmentScore(responses: Record<string, string | string[]> | undefined) {
  if (!responses || !Object.keys(responses).length) {
    return 62;
  }

  const disclosure = readChoice(responses, "record_disclosure_ready");
  const felonyDisclosure = readChoice(responses, "felony_disclosure");
  const audience = readChoice(responses, "narrative_audience");

  let score = 68;

  if (disclosure === "ready to disclose" || felonyDisclosure === "ready now") {
    score = audience.includes("employer") ? 88 : 82;
  } else if (disclosure.includes("need help") || felonyDisclosure.includes("help")) {
    score = audience.includes("employer") ? 76 : 72;
  } else if (disclosure === "not ready yet" || felonyDisclosure.includes("avoid")) {
    score = audience.includes("employer") ? 58 : 64;
  } else if (felonyDisclosure.includes("case by case")) {
    score = 70;
  }

  return clampScore(score);
}

export function getHonestyEmploymentSignal(score: number): HonestyEmploymentSignal {
  if (score >= 75) {
    return "strong";
  }

  if (score >= 55) {
    return "building";
  }

  return "caution";
}

function hasIntakeDepth(responses: Record<string, string | string[]> | undefined) {
  if (!responses) {
    return false;
  }

  const keys = ["employment_status", "record_disclosure_ready", "narrative_audience", "urgency_window"];
  return keys.filter((key) => readText(responses, key).length > 0).length >= 3;
}

function goalsText(responses: Record<string, string | string[]>) {
  return [
    readText(responses, "goal_1_draft"),
    readText(responses, "goal_2_draft"),
    readText(responses, "goal_3_draft"),
    readText(responses, "destination_big"),
  ].join(" ");
}

function disclosurePosture(responses: Record<string, string | string[]>) {
  const record = readChoice(responses, "record_disclosure_ready");
  const felony = readChoice(responses, "felony_disclosure");

  const ready = record === "ready to disclose" || felony === "ready now";
  const avoid = record === "not ready yet" || felony.includes("avoid");
  const help = record.includes("need help") || felony.includes("need help");
  const caseByCase = felony.includes("case by case");

  return { record, felony, ready, avoid, help, caseByCase };
}

export function calculateSelfNarrativeDrift(input: HonestyScoreInput) {
  const responses = input.intakeResponses;
  if (!responses || !Object.keys(responses).length) {
    return 0;
  }

  let drift = 0;
  const employmentStatus = readChoice(responses, "employment_status");
  const isUnemployed = employmentStatus.includes("unemployed");
  const isEmployed =
    !isUnemployed &&
    (employmentStatus.includes("employed") || employmentStatus.includes("working"));
  const isNotLooking = employmentStatus.includes("not looking");
  const obstacles = [
    readText(responses, "obstacle_1_draft"),
    readText(responses, "obstacle_2_draft"),
    readText(responses, "obstacle_3_draft"),
    readText(responses, "obstacles_open"),
  ].join(" ");
  const urgency = readChoice(responses, "urgency_window");
  const goals = goalsText(responses);

  if (
    isEmployed &&
    containsAny(obstacles, ["unemployed", "need a job", "need job", "no income", "can't find work"])
  ) {
    drift += 28;
  }

  if (isNotLooking && containsAny(urgency, ["today", "1–3 days", "1-3 days", "this week"])) {
    drift += 24;
  }

  if (
    isNotLooking &&
    containsAny(goals, ["job", "work", "employ", "income", "hire", "career"])
  ) {
    drift += 16;
  }

  if (
    readChoice(responses, "recovery_status") === "not in recovery" &&
    readText(responses, "substance_risk").length > 12
  ) {
    drift += 18;
  }

  if (
    readChoice(responses, "housing_status") === "stable housing" &&
    readChoice(responses, "housing_deadline") === "eviction / leave date soon"
  ) {
    drift += 18;
  }

  if (
    containsAny(obstacles, ["evict", "homeless", "nowhere to stay"]) &&
    readChoice(responses, "housing_status") === "stable housing"
  ) {
    drift += 14;
  }

  const proofTruth = calculateProofTruthRatio(input);
  const totalProof = (input.self_reported_count ?? 0) + (input.verified_count ?? 0);
  const posture = disclosurePosture(responses);

  if (totalProof >= 3 && proofTruth > 0 && proofTruth < 25 && !posture.help) {
    drift += 12;
  }

  return clampScore(drift);
}

export function calculatePresentationGap(input: HonestyScoreInput) {
  const responses = input.intakeResponses;
  if (!responses || !Object.keys(responses).length) {
    return 0;
  }

  let gap = 0;
  const posture = disclosurePosture(responses);
  const audience = readChoice(responses, "narrative_audience");
  const urgency = readChoice(responses, "urgency_window");
  const employerFacing = audience.includes("employer");

  if (posture.ready && posture.avoid) {
    gap += 35;
  } else if (posture.ready && posture.caseByCase) {
    gap += 12;
  }

  if (posture.record === "not ready yet" && posture.felony === "ready now") {
    gap += 30;
  }

  if (employerFacing && posture.avoid) {
    gap += 22;
  }

  if (employerFacing && posture.record === "not ready yet") {
    gap += 20;
  }

  if (employerFacing && posture.help && posture.ready) {
    gap += 14;
  }

  if (employerFacing && containsAny(urgency, ["today", "1–3 days", "1-3 days"]) && posture.avoid) {
    gap += 18;
  }

  if (
    employerFacing &&
    containsAny(urgency, ["today", "1–3 days", "1-3 days"]) &&
    posture.record === "not ready yet"
  ) {
    gap += 16;
  }

  if (posture.caseByCase && employerFacing && !posture.help) {
    gap += 10;
  }

  return clampScore(gap);
}

export function resolveHonestyPatternMode(
  selfDrift: number,
  presentationGap: number,
  responses: Record<string, string | string[]> | undefined,
): HonestyPatternMode {
  if (!hasIntakeDepth(responses)) {
    return "insufficient_data";
  }

  const driftSignal = selfDrift >= 30;
  const gapSignal = presentationGap >= 30;

  if (!driftSignal && !gapSignal) {
    return "aligned";
  }

  if (driftSignal && gapSignal) {
    return "mixed";
  }

  if (selfDrift > presentationGap) {
    return "self_drift";
  }

  return "presentation_gap";
}

export function calculateHonestyDimensions(input: HonestyScoreInput): HonestyDimensions {
  const self_narrative_drift = calculateSelfNarrativeDrift(input);
  const presentation_gap = calculatePresentationGap(input);

  return {
    self_narrative_drift,
    presentation_gap,
    mode: resolveHonestyPatternMode(
      self_narrative_drift,
      presentation_gap,
      input.intakeResponses,
    ),
  };
}

export function calculateHonestyScore(input: HonestyScoreInput): HonestyScoreResult {
  const proofTruth = calculateProofTruthRatio(input);

  const breakdown: HonestyScoreBreakdown = {
    session_integrity: calculateSessionIntegrityScore(input.sessions, input.reference_date),
    proof_truth_ratio: proofTruth > 0 ? proofTruth : 58,
    intake_consistency: calculateIntakeConsistencyScore(input.intakeResponses),
    disclosure_alignment: calculateDisclosureAlignmentScore(input.intakeResponses),
  };

  const score = clampScore(
    breakdown.session_integrity * 0.3 +
      breakdown.proof_truth_ratio * 0.25 +
      breakdown.intake_consistency * 0.25 +
      breakdown.disclosure_alignment * 0.2,
  );

  return {
    score,
    breakdown,
    dimensions: calculateHonestyDimensions(input),
    employmentSignal: getHonestyEmploymentSignal(score),
    label: "Truthfulness",
    privateOnly: true,
  };
}

/* ------------------------------------------------------------------ *
 * SIGNED HONESTY ATTESTATION & ADAPTIVE METRIC RECALIBRATION ENGINE
 *
 * "I make people sign a 'this is an honest form' somewhere as another
 *  option, but I want honesty—and if I get dishonesty I want to change
 *  my metrics til we get honesty."
 * ------------------------------------------------------------------ */

export const HONESTY_ATTESTATION_TEXT =
  "I attest that every statement in my Felon's Melon narrative, dossier, and outbound letters is truthful and does not fabricate court dispositions. I understand that Felon's Melon cross-checks claims against verified public docket legwork and will hold outbound mail and recalibrate my score metrics toward verified honesty until any discrepancy is resolved.";

export const DISHONESTY_RECALIBRATED_WEIGHTS = {
  honesty: 0.7,
  checkin: 0.1,
  atom: 0.1,
  goal: 0.1,
} as const;

export interface HonestyAttestationRecord {
  userId: string;
  signed: boolean;
  signedName: string | null;
  signedAtIso: string | null;
  attestationText: string;
}

export interface AdaptiveHonestyMetricEvaluation {
  mode:
    | "STANDARD_BALANCED_METRICS"
    | "HONESTY_RECOVERY_RECALIBRATION"
    | "UNCERTAINTY_PRESERVED_PENDING_REVIEW";
  attestationValid: boolean;
  dishonestyDetected: boolean;
  uncertaintyPreserved?: boolean;
  triggers: string[];
  activeWeights: {
    honesty: number;
    checkin: number;
    atom: number;
    goal: number;
  };
  standardCompositeScore: number;
  recalibratedCompositeScore: number;
  effectiveCompositeScore: number;
  outboundMailAndPacketsFrozen: boolean;
  prescribedFMWorkModules: string[];
  restorationRequirement: string;
}

export function evaluateHonestyMetricRecalibration(input: {
  honestyScore: number;
  checkinConsistencyScore: number;
  atomStabilityScore: number;
  goalCompletionScore: number;
  selfNarrativeDrift?: number;
  legworkFabricationDetected?: boolean;
  recordDisputedOrUnconfirmed?: boolean;
  legworkDiscrepancyNotes?: string[];
  attestation?: HonestyAttestationRecord | null;
}): AdaptiveHonestyMetricEvaluation {
  const triggers: string[] = [];

  const attestationValid = Boolean(
    input.attestation?.signed &&
      input.attestation?.signedName &&
      input.attestation.signedName.trim().length >= 2,
  );

  if (!attestationValid) {
    triggers.push("MISSING_SIGNED_HONESTY_ATTESTATION");
  }

  const isDisputedUncertainty =
    Boolean(input.legworkFabricationDetected) && Boolean(input.recordDisputedOrUnconfirmed);
  const confirmedLegworkFabrication =
    Boolean(input.legworkFabricationDetected) && !input.recordDisputedOrUnconfirmed;

  if (isDisputedUncertainty) {
    triggers.push("CONTRADICTORY_EVIDENCE_UNCERTAINTY_PRESERVED");
    for (const note of input.legworkDiscrepancyNotes ?? []) {
      triggers.push(note);
    }
  } else if (confirmedLegworkFabrication) {
    triggers.push("LEGWORK_DOCKET_FABRICATION_MISMATCH");
    for (const note of input.legworkDiscrepancyNotes ?? []) {
      triggers.push(note);
    }
  }

  if (input.honestyScore < 60) {
    triggers.push(`LOW_HONESTY_SCORE (${input.honestyScore}/100 < 60 threshold)`);
  }
  if ((input.selfNarrativeDrift ?? 0) >= 40) {
    triggers.push(`HIGH_SELF_NARRATIVE_DRIFT (${input.selfNarrativeDrift}/100 >= 40)`);
  }

  const dishonestyDetected =
    confirmedLegworkFabrication ||
    input.honestyScore < 60 ||
    (input.selfNarrativeDrift ?? 0) >= 40;

  const shouldRecalibrate = dishonestyDetected || !attestationValid;

  const activeWeights = shouldRecalibrate
    ? { ...DISHONESTY_RECALIBRATED_WEIGHTS }
    : { ...FM_SCORE_WEIGHTS };

  const standardCompositeScore = clampScore(
    input.honestyScore * FM_SCORE_WEIGHTS.honesty +
      input.checkinConsistencyScore * FM_SCORE_WEIGHTS.checkin +
      input.atomStabilityScore * FM_SCORE_WEIGHTS.atom +
      input.goalCompletionScore * FM_SCORE_WEIGHTS.goal,
  );

  // When legwork catches a confirmed fabrication (not a disputed/low-confidence record), cap honesty at 25
  const effectiveHonestyComponent = confirmedLegworkFabrication
    ? Math.min(input.honestyScore, 25)
    : input.honestyScore;

  const recalibratedCompositeScore = clampScore(
    effectiveHonestyComponent * DISHONESTY_RECALIBRATED_WEIGHTS.honesty +
      input.checkinConsistencyScore * DISHONESTY_RECALIBRATED_WEIGHTS.checkin +
      input.atomStabilityScore * DISHONESTY_RECALIBRATED_WEIGHTS.atom +
      input.goalCompletionScore * DISHONESTY_RECALIBRATED_WEIGHTS.goal,
  );

  const effectiveCompositeScore = shouldRecalibrate
    ? recalibratedCompositeScore
    : standardCompositeScore;

  const mode = shouldRecalibrate
    ? "HONESTY_RECOVERY_RECALIBRATION"
    : isDisputedUncertainty
      ? "UNCERTAINTY_PRESERVED_PENDING_REVIEW"
      : "STANDARD_BALANCED_METRICS";

  return {
    mode,
    attestationValid,
    dishonestyDetected,
    uncertaintyPreserved: isDisputedUncertainty,
    triggers,
    activeWeights,
    standardCompositeScore,
    recalibratedCompositeScore,
    effectiveCompositeScore,
    outboundMailAndPacketsFrozen: shouldRecalibrate || isDisputedUncertainty,
    prescribedFMWorkModules: shouldRecalibrate
      ? [
          "fm-work-03-integrity (Module 03: Integrity — Keep Your Word & Match the Record)",
          "fm-work-04-accountability (Module 04: Accountability — Own the Fact Without Excuses)",
        ]
      : [],
    restorationRequirement: shouldRecalibrate
      ? "Sign the Honesty Attestation, remove any fabricated disposition claims so your letter matches Column 3 verified docket legwork, and complete Integrity/Accountability verification to restore 25/25/25/25 metrics and unfreeze outbound mail."
      : isDisputedUncertainty
        ? "Contradictory public record flagged for human review. Your 25/25/25/25 score metrics are preserved without penalty while the disputed claim is verified."
        : "Honesty verified and signed. Standard 25/25/25/25 balanced metrics active and outbound white-label mail unlocked.",
  };
}