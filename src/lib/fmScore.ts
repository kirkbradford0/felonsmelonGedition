import { calculateHonestyScore, type HonestyScoreResult } from "./fm-honesty-score";

export type LifeAtom =
  | "Housing"
  | "Employment"
  | "Recovery"
  | "Legal"
  | "Financial"
  | "Social"
  | "Cognitive"
  | "Progress";

export type TrendDirection = "up" | "stable" | "down";

export type AtomScoreMap = Record<LifeAtom, number>;

export type AtomScoreInput =
  | number
  | {
      note?: unknown;
      rating?: unknown;
      score?: unknown;
      value?: unknown;
    };

export type VerificationInput = {
  self_reported_count: number;
  verified_count: number;
};

export type GoalCompletionInput = {
  completed_count: number;
  total_count: number;
};

export type FMScoreChallengeStatus =
  | "ACTIVE_UNCONTESTED"
  | "UNDER_HUMAN_REVIEW"
  | "CORRECTED"
  | "EXPORTED";

export type FMScoreSession = {
  session_date: string;
  atom_scores: Partial<Record<LifeAtom, AtomScoreInput>> | Record<string, AtomScoreInput>;
  corrupted_state?: boolean | null;
  challenged_by_member?: boolean | null;
  challenge_status?: FMScoreChallengeStatus | null;
  created_at?: string | null;
  goal_completion?: GoalCompletionInput | null;
  note?: string | null;
  verification?: VerificationInput | null;
};

export type FMScoreInput = {
  sessions: FMScoreSession[];
  challenge_status?: FMScoreChallengeStatus;
  completed_goals?: number;
  intake_responses?: Record<string, string | string[]>;
  previous_clean_score?: number;
  reference_date?: Date | string;
  self_reported_count?: number;
  total_goals?: number;
  verified_count?: number;
};

export type FMScoreBreakdown = {
  honesty_score: number;
  atom_stability_score: number;
  checkin_consistency_score: number;
  goal_completion_rate: number;
  /** Proof-truth signal; also feeds the private honesty score. */
  verification_ratio: number;
};

export type FMScoreResult = {
  atom_scores: AtomScoreMap;
  breakdown: FMScoreBreakdown;
  challenge_status?: FMScoreChallengeStatus;
  clean_session_count_30_days: number;
  corrupted_state_detected: boolean;
  held_at_last_clean_value: boolean;
  honesty: HonestyScoreResult;
  score: number;
};

export type ProofReadyStatus = {
  cleanDays: number;
  corruptedSessionsInWindow: number;
  isProofReady: boolean;
};

export interface RecruiterUnlockResult {
  unlocked: boolean;
  currentStreak: number;
  requiredStreak: number;
  currentScore: number;
  requiredScore: number;
  missingCriteria: string[];
  challengeUnderHumanReview?: boolean;
}

export const LIFE_ATOMS: LifeAtom[] = [
  "Housing",
  "Employment",
  "Recovery",
  "Legal",
  "Financial",
  "Social",
  "Cognitive",
  "Progress",
];

const ATOM_ALIASES: Record<LifeAtom, string[]> = {
  Housing: ["housing"],
  Employment: ["employment", "work"],
  Recovery: ["recovery", "mental health", "mental_health"],
  Legal: ["legal", "parole", "supervision", "legal/parole"],
  Financial: ["financial", "finance", "money"],
  Social: ["social", "community", "support"],
  Cognitive: ["cognitive", "clear-headed", "clear_headed", "mental clarity"],
  Progress: ["progress", "skills", "goals", "goal_progress"],
};

const EMPTY_ATOM_SCORES = LIFE_ATOMS.reduce((scores, atom) => {
  scores[atom] = 0;
  return scores;
}, {} as AtomScoreMap);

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

function average(values: number[]) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalizeDateKey(value: Date | string) {
  const date =
    value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function dateKeyToDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function getDaysBetween(startKey: string, endKey: string) {
  const start = dateKeyToDate(startKey).getTime();
  const end = dateKeyToDate(endKey).getTime();

  return Math.floor((end - start) / DAY_IN_MS);
}

function addDays(dateKey: string, days: number) {
  const date = dateKeyToDate(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function normalizeAtomValue(raw: unknown): number | null {
  if (typeof raw === "number") {
    if (raw >= 0 && raw <= 5) {
      return clampScore(raw * 20);
    }

    if (raw >= 0 && raw <= 100) {
      return clampScore(raw);
    }
  }

  if (typeof raw === "object" && raw !== null) {
    const value = raw as AtomScoreInput & {
      rating?: unknown;
      score?: unknown;
      value?: unknown;
    };

    return (
      normalizeAtomValue(value.score) ??
      normalizeAtomValue(value.value) ??
      normalizeAtomValue(value.rating)
    );
  }

  return null;
}

function getAtomScoreFromPayload(payload: FMScoreSession["atom_scores"], atom: LifeAtom) {
  const aliases = ATOM_ALIASES[atom];

  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = key.trim().toLowerCase();

    if (aliases.some((alias) => normalizedKey === alias || normalizedKey.includes(alias))) {
      const score = normalizeAtomValue(value);

      if (score !== null) {
        return score;
      }
    }
  }

  return null;
}

function getReferenceDateKey(input: Pick<FMScoreInput, "reference_date" | "sessions">) {
  const explicitReference = input.reference_date
    ? normalizeDateKey(input.reference_date)
    : null;

  if (explicitReference) {
    return explicitReference;
  }

  const newestSessionDate = [...input.sessions]
    .map((session) => normalizeDateKey(session.session_date))
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);

  return newestSessionDate ?? normalizeDateKey(new Date()) ?? "";
}

export function isCorruptedSession(session: FMScoreSession) {
  return session.corrupted_state === true;
}

export function isChallengedUnderReviewSession(session: FMScoreSession) {
  return (
    session.challenged_by_member === true ||
    session.challenge_status === "UNDER_HUMAN_REVIEW"
  );
}

export function getCleanSessions(sessions: FMScoreSession[]) {
  return [...sessions]
    .filter((session) => !isCorruptedSession(session) && !isChallengedUnderReviewSession(session))
    .sort((a, b) => a.session_date.localeCompare(b.session_date));
}

export function getThirtyDayCleanSessions(input: FMScoreInput) {
  const referenceDateKey = getReferenceDateKey(input);

  return getCleanSessions(input.sessions).filter((session) => {
    const sessionDateKey = normalizeDateKey(session.session_date);

    if (!sessionDateKey) {
      return false;
    }

    const daysAgo = getDaysBetween(sessionDateKey, referenceDateKey);
    return daysAgo >= 0 && daysAgo < 30;
  });
}

export function getThirtyDaySessions(input: FMScoreInput) {
  const referenceDateKey = getReferenceDateKey(input);

  return [...input.sessions].filter((session) => {
    const sessionDateKey = normalizeDateKey(session.session_date);

    if (!sessionDateKey) {
      return false;
    }

    const daysAgo = getDaysBetween(sessionDateKey, referenceDateKey);
    return daysAgo >= 0 && daysAgo < 30;
  });
}

export function calculateCheckinConsistencyScore(input: FMScoreInput) {
  const uniqueCheckinDays = new Set(
    getThirtyDayCleanSessions(input)
      .map((session) => normalizeDateKey(session.session_date))
      .filter((value): value is string => Boolean(value)),
  );

  return clampScore((uniqueCheckinDays.size / 30) * 100);
}

export function calculateAtomScores(sessions: FMScoreSession[]) {
  const cleanSessions = getCleanSessions(sessions);
  const atomScores = { ...EMPTY_ATOM_SCORES };

  for (const atom of LIFE_ATOMS) {
    const values = cleanSessions
      .map((session) => getAtomScoreFromPayload(session.atom_scores, atom))
      .filter((value): value is number => value !== null);

    atomScores[atom] = clampScore(average(values));
  }

  return atomScores;
}

export function calculateAtomStabilityScore(sessions: FMScoreSession[]) {
  return clampScore(average(Object.values(calculateAtomScores(sessions))));
}

export function calculateVerificationRatio(input: FMScoreInput) {
  const sessionCounts = getCleanSessions(input.sessions).reduce(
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

export function calculateGoalCompletionRate(input: FMScoreInput) {
  const sessionCounts = getCleanSessions(input.sessions).reduce(
    (counts, session) => {
      counts.completed += session.goal_completion?.completed_count ?? 0;
      counts.total += session.goal_completion?.total_count ?? 0;
      return counts;
    },
    { completed: 0, total: 0 },
  );

  const completed = input.completed_goals ?? sessionCounts.completed;
  const total = input.total_goals ?? sessionCounts.total;

  if (total <= 0) {
    return 0;
  }

  return clampScore((completed / total) * 100);
}

export function getLastSession(sessions: FMScoreSession[]) {
  return [...sessions].sort((a, b) => a.session_date.localeCompare(b.session_date)).at(-1) ?? null;
}

export function getPriceFromScore(score: number): number {
  const normalizedScore = clamp(score);

  if (normalizedScore >= 90) {
    return 4.99;
  }

  if (normalizedScore >= 70) {
    return 7.99;
  }

  if (normalizedScore >= 50) {
    return 11.99;
  }

  return 14.99;
}

function calculateWeightedScore(input: FMScoreInput): FMScoreResult {
  const cleanThirtyDaySessions = getThirtyDayCleanSessions(input);
  const atomScores = calculateAtomScores(cleanThirtyDaySessions);
  const honesty = calculateHonestyScore({
    sessions: input.sessions.map((session) => ({
      session_date: session.session_date,
      corrupted_state: session.corrupted_state,
      verification: session.verification,
    })),
    intakeResponses: input.intake_responses,
    self_reported_count: input.self_reported_count,
    verified_count: input.verified_count,
    reference_date: input.reference_date,
  });

  const breakdown: FMScoreBreakdown = {
    honesty_score: honesty.score,
    checkin_consistency_score: calculateCheckinConsistencyScore(input),
    atom_stability_score: clampScore(average(Object.values(atomScores))),
    verification_ratio: calculateVerificationRatio({
      ...input,
      sessions: cleanThirtyDaySessions,
    }),
    goal_completion_rate: calculateGoalCompletionRate({
      ...input,
      sessions: cleanThirtyDaySessions,
    }),
  };

  const score = clampScore(
    breakdown.honesty_score * 0.25 +
      breakdown.checkin_consistency_score * 0.25 +
      breakdown.atom_stability_score * 0.25 +
      breakdown.goal_completion_rate * 0.25,
  );

  return {
    atom_scores: atomScores,
    breakdown,
    honesty,
    clean_session_count_30_days: new Set(
      cleanThirtyDaySessions
        .map((session) => normalizeDateKey(session.session_date))
        .filter((value): value is string => Boolean(value)),
    ).size,
    corrupted_state_detected: input.sessions.some(isCorruptedSession),
    held_at_last_clean_value: false,
    score,
  };
}

export function calculateFMScore(input: FMScoreInput): FMScoreResult {
  const latestSession = getLastSession(input.sessions);
  const hasChallengedSession =
    input.challenge_status === "UNDER_HUMAN_REVIEW" ||
    input.sessions.some(isChallengedUnderReviewSession);

  if (hasChallengedSession) {
    const unchallengedSessions = input.sessions.filter(
      (session) => !isChallengedUnderReviewSession(session),
    );
    const unchallengedInput: FMScoreInput = {
      ...input,
      sessions: unchallengedSessions,
    };
    const baseWeighted = calculateWeightedScore(unchallengedInput);
    const heldScore = input.previous_clean_score ?? baseWeighted.score;

    return {
      ...baseWeighted,
      challenge_status: "UNDER_HUMAN_REVIEW",
      held_at_last_clean_value: true,
      score: clampScore(heldScore),
    };
  }

  if (latestSession && isCorruptedSession(latestSession)) {
    const priorCleanInput: FMScoreInput = {
      ...input,
      sessions: input.sessions.filter((session) => session !== latestSession),
    };
    const fallbackScore =
      input.previous_clean_score ?? calculateWeightedScore(priorCleanInput).score;

    return {
      ...calculateWeightedScore(priorCleanInput),
      challenge_status: input.challenge_status ?? "ACTIVE_UNCONTESTED",
      corrupted_state_detected: true,
      held_at_last_clean_value: true,
      score: clampScore(fallbackScore),
    };
  }

  return {
    ...calculateWeightedScore(input),
    challenge_status: input.challenge_status ?? "ACTIVE_UNCONTESTED",
  };
}

export function calculateThirtyDaySparkline(input: FMScoreInput) {
  const referenceDateKey = getReferenceDateKey(input);
  const values: number[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const dateKey = addDays(referenceDateKey, -offset);
    const sessionsThroughDay = input.sessions.filter((session) => {
      const sessionDateKey = normalizeDateKey(session.session_date);
      return Boolean(sessionDateKey && sessionDateKey <= dateKey);
    });

    values.push(
      calculateFMScore({
        ...input,
        reference_date: dateKey,
        sessions: sessionsThroughDay,
      }).score,
    );
  }

  return values;
}

export function calculateCleanCheckinStreak(
  sessions: FMScoreSession[],
  referenceDate: Date | string = new Date(),
) {
  const cleanDateSet = new Set(
    getCleanSessions(sessions)
      .map((session) => normalizeDateKey(session.session_date))
      .filter((value): value is string => Boolean(value)),
  );
  let cursor = normalizeDateKey(referenceDate) ?? normalizeDateKey(new Date()) ?? "";
  let streak = 0;

  while (cursor && cleanDateSet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

export function getTodayAtomScore(
  sessions: FMScoreSession[],
  atom: LifeAtom,
  referenceDate: Date | string = new Date(),
) {
  const referenceDateKey = normalizeDateKey(referenceDate);

  if (!referenceDateKey) {
    return null;
  }

  const todaysSession = getCleanSessions(sessions)
    .filter((session) => normalizeDateKey(session.session_date) === referenceDateKey)
    .at(-1);

  if (!todaysSession) {
    return null;
  }

  return getAtomScoreFromPayload(todaysSession.atom_scores, atom);
}

export function getSevenDayTrend(
  sessions: FMScoreSession[],
  atom: LifeAtom,
  referenceDate: Date | string = new Date(),
): TrendDirection {
  const referenceDateKey = normalizeDateKey(referenceDate);

  if (!referenceDateKey) {
    return "stable";
  }

  const sevenDayValues = getCleanSessions(sessions)
    .filter((session) => {
      const sessionDateKey = normalizeDateKey(session.session_date);

      if (!sessionDateKey) {
        return false;
      }

      const daysAgo = getDaysBetween(sessionDateKey, referenceDateKey);
      return daysAgo >= 0 && daysAgo < 7;
    })
    .map((session) => getAtomScoreFromPayload(session.atom_scores, atom))
    .filter((value): value is number => value !== null);

  if (sevenDayValues.length < 2) {
    return "stable";
  }

  const midpoint = Math.ceil(sevenDayValues.length / 2);
  const firstHalf = sevenDayValues.slice(0, midpoint);
  const secondHalf = sevenDayValues.slice(midpoint);
  const delta = average(secondHalf) - average(firstHalf);

  if (delta >= 5) {
    return "up";
  }

  if (delta <= -5) {
    return "down";
  }

  return "stable";
}

export function getProofReadyStatus(
  sessions: FMScoreSession[],
  referenceDate: Date | string = new Date(),
): ProofReadyStatus {
  const referenceDateKey = normalizeDateKey(referenceDate);

  if (!referenceDateKey) {
    return {
      cleanDays: 0,
      corruptedSessionsInWindow: 0,
      isProofReady: false,
    };
  }

  const sessionsInWindow = getThirtyDaySessions({
    sessions,
    reference_date: referenceDateKey,
  });
  const cleanDays = new Set(
    sessionsInWindow
      .filter((session) => !isCorruptedSession(session))
      .map((session) => normalizeDateKey(session.session_date))
      .filter((value): value is string => Boolean(value)),
  ).size;
  const corruptedSessionsInWindow = sessionsInWindow.filter(isCorruptedSession).length;

  return {
    cleanDays,
    corruptedSessionsInWindow,
    isProofReady: cleanDays >= 30 && corruptedSessionsInWindow === 0,
  };
}

export function getRecruiterUnlockStatus(
  cleanStreak: number,
  fmScore: number,
  options?: { challengeUnderHumanReview?: boolean; uncontestedScoreBaseline?: number },
): RecruiterUnlockResult {
  const REQUIRED_STREAK = 90;
  const REQUIRED_SCORE = 70;
  const challengeUnderHumanReview = options?.challengeUnderHumanReview === true;
  const effectiveScore = challengeUnderHumanReview
    ? Math.max(fmScore, options?.uncontestedScoreBaseline ?? REQUIRED_SCORE)
    : fmScore;

  const missing: string[] = [];
  if (cleanStreak < REQUIRED_STREAK) {
    missing.push(`${REQUIRED_STREAK - cleanStreak} more clean check-in days needed`);
  }
  if (effectiveScore < REQUIRED_SCORE) {
    missing.push(`FM Score must reach ${REQUIRED_SCORE} (Current: ${effectiveScore})`);
  }

  return {
    unlocked: missing.length === 0,
    currentStreak: cleanStreak,
    requiredStreak: REQUIRED_STREAK,
    currentScore: effectiveScore,
    requiredScore: REQUIRED_SCORE,
    missingCriteria: missing,
    challengeUnderHumanReview,
  };
}
