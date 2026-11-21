import type {
  FMActionRecommendation,
  FMBehavioralProfile,
  FMBucketCounts,
  FMCleanedEvent,
  FMConsentAction,
  FMConsentControl,
  FMDailyTokenSummary,
  FMMemoryWritePlan,
  FMMonthlyPatternSummary,
  FMRawInputEvent,
  FMRouteDecision,
  FMRouteTarget,
  FMRollingSummaries,
  FMStructuredToken,
  FMTokenBucket,
  FMTokenSeverity,
  FMTokenStream,
  FMTokenizationDashboardModel,
  FMTokenizationPipelineOutput,
  FMTokenizationState,
  FMWeeklyPatternSummary,
  FMProfileUpdate,
} from "../types/fm-tokenization";

export type FMTokenizationIngestInput = {
  userId: string;
  stream: FMTokenStream;
  text: string;
  metadata?: Record<string, unknown>;
  consent?: Partial<FMConsentControl>;
  createdAt?: string;
};

const TOKEN_BUCKETS: FMTokenBucket[] = [
  "stability",
  "recovery",
  "budgeting",
  "cbi",
  "goal",
  "risk",
  "proof",
  "identity",
  "resource_need",
  "coach_insight",
];

const DEFAULT_CONSENT: FMConsentControl = {
  visibility: "private_only",
  allowRawVaultStorage: true,
};

const RISK_HIGH_PATTERNS = [
  /\b(relapse|using again|overdose|violent|fight|assault)\b/,
  /\b(homeless tonight|no place to sleep|about to be on the street)\b/,
  /\b(panic attack|spiraling|losing control)\b/,
];

const RISK_MODERATE_PATTERNS = [
  /\b(overwhelmed|high stress|can't focus|i am panicking)\b/,
  /\b(anger|almost blew up|triggered|wanted to explode)\b/,
  /\b(missed meeting|slipped routine|almost used)\b/,
];

const HIGH_STAKES_PATTERNS = [
  /\b(court|probation|parole|judge|legal)\b/,
  /\b(medical|withdrawal|treatment plan|prescription issue)\b/,
  /\b(custody|protective order)\b/,
];

const POSITIVE_REGULATION_PATTERNS = [
  /\b(walked away|stepped away|took a pause|did not react)\b/,
  /\b(calmed down|used breathing|called support)\b/,
];

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function nowIso() {
  return new Date().toISOString();
}

function toDateKey(iso: string) {
  return iso.slice(0, 10);
}

function ensureConsent(consent?: Partial<FMConsentControl>): FMConsentControl {
  return {
    visibility: consent?.visibility ?? DEFAULT_CONSENT.visibility,
    allowRawVaultStorage: consent?.allowRawVaultStorage ?? DEFAULT_CONSENT.allowRawVaultStorage,
  };
}

function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function emptyBucketCounts(): FMBucketCounts {
  return TOKEN_BUCKETS.reduce(
    (all, bucket) => ({
      ...all,
      [bucket]: 0,
    }),
    {} as FMBucketCounts,
  );
}

function defaultRollingSummaries(createdAt = nowIso()): FMRollingSummaries {
  const dateKey = toDateKey(createdAt);

  return {
    daily: {
      date: dateKey,
      totalTokens: 0,
      bucketCounts: emptyBucketCounts(),
      highlights: [],
    },
    weekly: {
      weeklyPatternText: "No weekly patterns yet.",
      proofTokensCollected: 0,
      riskFlagsResolved: 0,
      stabilityStreakDays: 0,
      budgetProgress: 0,
      cbiGrowthMarkers: 0,
    },
    monthly: {
      month: dateKey.slice(0, 7),
      summaryText: "No monthly summary yet.",
      strongestBuckets: [],
    },
  };
}

function defaultProfile(userId: string, createdAt = nowIso()): FMBehavioralProfile {
  return {
    userId,
    updatedAt: createdAt,
    stabilityIndex: 50,
    riskIndex: 30,
    recoveryIndex: 50,
    budgetingIndex: 50,
    cbiGrowthIndex: 50,
    goalsIndex: 50,
    supportStyle: "structured",
    strengths: [],
    needs: [],
  };
}

export function createEmptyTokenizationState(userId: string, createdAt = nowIso()): FMTokenizationState {
  return {
    userId,
    rawVault: [],
    cleanedEvents: [],
    tokens: [],
    summaries: defaultRollingSummaries(createdAt),
    profile: defaultProfile(userId, createdAt),
    recommendations: [],
  };
}

export function createRawInputEvent(input: FMTokenizationIngestInput): FMRawInputEvent {
  const createdAt = input.createdAt ?? nowIso();

  return {
    id: createId("raw"),
    userId: input.userId,
    stream: input.stream,
    createdAt,
    text: input.text.trim(),
    metadata: input.metadata ?? {},
    consent: ensureConsent(input.consent),
  };
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function deriveTags(stream: FMTokenStream, text: string) {
  const tags = new Set<string>([`stream:${stream}`]);

  if (/\b(work|job|boss|manager|interview)\b/.test(text)) tags.add("domain:work");
  if (/\b(housing|rent|landlord|shelter)\b/.test(text)) tags.add("domain:housing");
  if (/\b(court|probation|parole|legal)\b/.test(text)) tags.add("domain:legal");
  if (/\b(income|budget|bill|debt|savings)\b/.test(text)) tags.add("domain:budget");
  if (/\b(recovery|sobriety|meeting|urge|craving)\b/.test(text)) tags.add("domain:recovery");
  if (/\b(trigger|thought|reframe|pause)\b/.test(text)) tags.add("domain:cbi");

  return Array.from(tags);
}

export function cleanRawInputEvent(raw: FMRawInputEvent): FMCleanedEvent {
  const normalizedText = normalizeText(raw.text);

  return {
    id: raw.id.replace("raw_", "clean_"),
    userId: raw.userId,
    stream: raw.stream,
    createdAt: raw.createdAt,
    normalizedText,
    tags: deriveTags(raw.stream, normalizedText),
    metadata: raw.metadata,
  };
}

type TokenDraft = {
  bucket: FMTokenBucket;
  type: string;
  label: string;
  severity: FMTokenSeverity;
  value: number;
  evidence: string[];
  supportPacketValue?: string;
  attributes?: Record<string, string | number | boolean>;
};

function toStructuredToken(event: FMCleanedEvent, draft: TokenDraft): FMStructuredToken {
  return {
    id: createId("token"),
    eventId: event.id,
    userId: event.userId,
    createdAt: event.createdAt,
    bucket: draft.bucket,
    type: draft.type,
    label: draft.label,
    severity: draft.severity,
    value: clamp(draft.value),
    evidence: draft.evidence,
    supportPacketValue: draft.supportPacketValue,
    attributes: draft.attributes ?? {},
  };
}

function pushToken(tokens: FMStructuredToken[], event: FMCleanedEvent, draft: TokenDraft) {
  const alreadyIncluded = tokens.some(
    (token) => token.eventId === event.id && token.type === draft.type,
  );
  if (!alreadyIncluded) {
    tokens.push(toStructuredToken(event, draft));
  }
}

export function tokenizeCleanedEvent(event: FMCleanedEvent): FMStructuredToken[] {
  const text = event.normalizedText;
  const tokens: FMStructuredToken[] = [];

  if (
    event.stream === "checkin" ||
    /\b(routine|sleep|work shift|showed up|daily plan|streak)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "stability",
      type: "stability_routine_signal",
      label: "Routine stability signal",
      severity: "low",
      value: 72,
      evidence: ["routine behavior logged"],
    });
  }

  if (
    event.stream === "goal" ||
    /\b(goal|milestone|task complete|follow through|finished)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "goal",
      type: "goal_progress_signal",
      label: "Goal progress update",
      severity: "low",
      value: 76,
      evidence: ["goal lane activity detected"],
      supportPacketValue: "Goal follow-through evidence",
    });
    pushToken(tokens, event, {
      bucket: "proof",
      type: "proof_goal_completion",
      label: "Goal completion proof",
      severity: "low",
      value: 74,
      evidence: ["goal update can be exported as progress proof"],
      supportPacketValue: "Completed goal evidence",
    });
  }

  if (
    event.stream === "budget" ||
    /\b(income|bill|budget|savings|debt|emergency fund)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "budgeting",
      type: "budget_tracking_signal",
      label: "Budget tracking activity",
      severity: "low",
      value: 70,
      evidence: ["money planning data logged"],
      supportPacketValue: "Budget accountability evidence",
    });
  }

  if (
    event.stream === "cbi" ||
    /\b(trigger|thought pattern|reframe|pause|impulse)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "cbi",
      type: "cbi_pattern_tracking",
      label: "CBI pattern tracking",
      severity: "moderate",
      value: 73,
      evidence: ["thinking pattern data captured"],
      supportPacketValue: "Behavior-change process evidence",
    });
  }

  if (
    event.stream === "coach" ||
    /\b(plan for today|next steps|coach suggested|action plan)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "coach_insight",
      type: "coach_guidance_signal",
      label: "AI coach insight captured",
      severity: "low",
      value: 68,
      evidence: ["coach guidance stored as structured insight"],
    });
  }

  if (
    event.stream === "state_resource" ||
    /\b(resource|housing help|job center|id|license|transportation|legal aid)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "resource_need",
      type: "resource_navigation_signal",
      label: "State resource interaction",
      severity: "low",
      value: 66,
      evidence: ["resource needs and interactions captured"],
      supportPacketValue: "Engagement with support systems",
    });
  }

  if (
    event.stream === "support_packet" ||
    /\b(packet|export|proof archive|share with)\b/.test(text)
  ) {
    pushToken(tokens, event, {
      bucket: "proof",
      type: "support_packet_milestone",
      label: "Support packet milestone",
      severity: "low",
      value: 80,
      evidence: ["support packet progress updated"],
      supportPacketValue: "Packet readiness evidence",
    });
  }

  if (/\b(value|identity|i do better when|my strengths|what helps me)\b/.test(text)) {
    pushToken(tokens, event, {
      bucket: "identity",
      type: "identity_preference_signal",
      label: "Identity and support-style signal",
      severity: "low",
      value: 65,
      evidence: ["support preferences or values logged"],
    });
  }

  const workConflict = /\b(boss|manager|work conflict|work)\b/.test(text);
  const angerEscalation = /\b(almost blew up|blew up|explode|lost it|yell)\b/.test(text);
  const walkedAway = /\b(walked away|stepped away|left the room|took space)\b/.test(text);

  if (workConflict && angerEscalation) {
    pushToken(tokens, event, {
      bucket: "cbi",
      type: "trigger_work_conflict",
      label: "Work conflict trigger identified",
      severity: "moderate",
      value: 71,
      evidence: ["work conflict trigger in narrative"],
      attributes: {
        trigger: "work conflict",
      },
    });
    pushToken(tokens, event, {
      bucket: "risk",
      type: "anger_escalation_risk",
      label: "Anger escalation risk",
      severity: "high",
      value: 78,
      evidence: ["anger escalation language detected"],
      attributes: {
        risk: "anger escalation",
      },
    });
  }

  if (walkedAway) {
    pushToken(tokens, event, {
      bucket: "proof",
      type: "impulse_interruption_proof",
      label: "Impulse interruption action",
      severity: "low",
      value: 84,
      evidence: ["de-escalation choice documented"],
      supportPacketValue: "Emotional regulation evidence",
      attributes: {
        strength: "impulse interruption",
        progress: "chose nonviolent exit",
        resolved: true,
      },
    });
  }

  if (RISK_HIGH_PATTERNS.some((pattern) => pattern.test(text))) {
    pushToken(tokens, event, {
      bucket: "risk",
      type: "high_risk_signal",
      label: "High risk stabilization signal",
      severity: "high",
      value: 90,
      evidence: ["high-risk language identified"],
    });
  } else if (RISK_MODERATE_PATTERNS.some((pattern) => pattern.test(text))) {
    pushToken(tokens, event, {
      bucket: "risk",
      type: "moderate_risk_signal",
      label: "Moderate risk signal",
      severity: "moderate",
      value: 74,
      evidence: ["moderate-risk language identified"],
    });
  }

  if (/\b(sober|meeting|sponsor|recovery|treatment|clean)\b/.test(text)) {
    pushToken(tokens, event, {
      bucket: "recovery",
      type: "recovery_effort_signal",
      label: "Recovery effort signal",
      severity: "low",
      value: 75,
      evidence: ["recovery participation language detected"],
      supportPacketValue: "Recovery consistency evidence",
    });
  }

  if (tokens.length === 0) {
    pushToken(tokens, event, {
      bucket: "stability",
      type: "general_stability_note",
      label: "General stability note",
      severity: "low",
      value: 60,
      evidence: ["interaction stored as structured progress note"],
    });
  }

  return tokens;
}

function findTopHighlights(tokens: FMStructuredToken[], limit = 3) {
  return [...tokens]
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
    .map((token) => token.label);
}

function computeStabilityStreak(tokens: FMStructuredToken[], untilDate: string) {
  const byDay = new Map<string, FMStructuredToken[]>();
  tokens.forEach((token) => {
    const day = toDateKey(token.createdAt);
    const existing = byDay.get(day) ?? [];
    existing.push(token);
    byDay.set(day, existing);
  });

  let streak = 0;
  const cursor = new Date(`${untilDate}T00:00:00`);
  for (let index = 0; index < 30; index += 1) {
    const dayKey = cursor.toISOString().slice(0, 10);
    const dayTokens = byDay.get(dayKey) ?? [];
    const active = dayTokens.some((token) =>
      ["stability", "recovery", "goal", "proof"].includes(token.bucket),
    );
    if (!active) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function averageBudgetProgress(tokens: FMStructuredToken[]) {
  const budgetTokens = tokens.filter((token) => token.bucket === "budgeting");
  if (!budgetTokens.length) {
    return 0;
  }
  const total = budgetTokens.reduce((sum, token) => sum + token.value, 0);
  return clamp(total / budgetTokens.length);
}

function cbiGrowthMarkerCount(tokens: FMStructuredToken[]) {
  return tokens.filter(
    (token) =>
      token.bucket === "cbi" ||
      token.type === "impulse_interruption_proof" ||
      token.type === "trigger_work_conflict",
  ).length;
}

function buildDailySummary(tokens: FMStructuredToken[], referenceDate: string): FMDailyTokenSummary {
  const bucketCounts = emptyBucketCounts();

  tokens.forEach((token) => {
    bucketCounts[token.bucket] += 1;
  });

  return {
    date: referenceDate,
    totalTokens: tokens.length,
    bucketCounts,
    highlights: findTopHighlights(tokens),
  };
}

function buildWeeklySummary(tokens: FMStructuredToken[], referenceDate: string): FMWeeklyPatternSummary {
  const proofTokens = tokens.filter((token) => token.bucket === "proof").length;
  const riskResolved = tokens.filter(
    (token) => token.bucket === "proof" && token.attributes.resolved === true,
  ).length;
  const stabilityStreak = computeStabilityStreak(tokens, referenceDate);
  const budgetProgress = averageBudgetProgress(tokens);
  const cbiMarkers = cbiGrowthMarkerCount(tokens);

  const weeklyPatternText =
    proofTokens > 0
      ? `Proof and consistency signals are building. ${proofTokens} proof tokens captured this week.`
      : "Focus this week on logging at least one proof-bearing action per day.";

  return {
    weeklyPatternText,
    proofTokensCollected: proofTokens,
    riskFlagsResolved: riskResolved,
    stabilityStreakDays: stabilityStreak,
    budgetProgress,
    cbiGrowthMarkers: cbiMarkers,
  };
}

function buildMonthlySummary(tokens: FMStructuredToken[], referenceMonth: string): FMMonthlyPatternSummary {
  const counts = emptyBucketCounts();
  tokens.forEach((token) => {
    counts[token.bucket] += 1;
  });

  const strongestBuckets = TOKEN_BUCKETS.filter((bucket) => counts[bucket] > 0)
    .sort((left, right) => counts[right] - counts[left])
    .slice(0, 3);

  const summaryText =
    strongestBuckets.length > 0
      ? `Top growth lanes this month: ${strongestBuckets.join(", ")}.`
      : "No monthly token trends yet.";

  return {
    month: referenceMonth,
    summaryText,
    strongestBuckets,
  };
}

function buildRollingSummaries(tokens: FMStructuredToken[], referenceIso: string): FMRollingSummaries {
  const dateKey = toDateKey(referenceIso);
  const weekStart = new Date(`${dateKey}T00:00:00`);
  weekStart.setDate(weekStart.getDate() - 6);
  const monthPrefix = dateKey.slice(0, 7);

  const todaysTokens = tokens.filter((token) => toDateKey(token.createdAt) === dateKey);
  const weeklyTokens = tokens.filter((token) => {
    const tokenDate = new Date(`${toDateKey(token.createdAt)}T00:00:00`);
    return tokenDate >= weekStart;
  });
  const monthlyTokens = tokens.filter((token) => token.createdAt.slice(0, 7) === monthPrefix);

  return {
    daily: buildDailySummary(todaysTokens, dateKey),
    weekly: buildWeeklySummary(weeklyTokens, dateKey),
    monthly: buildMonthlySummary(monthlyTokens, monthPrefix),
  };
}

function rebuildProfileFromTokens(userId: string, tokens: FMStructuredToken[], referenceIso: string) {
  if (!tokens.length) {
    return defaultProfile(userId, referenceIso);
  }

  const sumForBucket = (bucket: FMTokenBucket) =>
    tokens.filter((token) => token.bucket === bucket).reduce((sum, token) => sum + token.value, 0);
  const averageForBucket = (bucket: FMTokenBucket) => {
    const group = tokens.filter((token) => token.bucket === bucket);
    if (!group.length) {
      return 0;
    }
    return clamp(sumForBucket(bucket) / group.length);
  };

  const stability = averageForBucket("stability");
  const recovery = averageForBucket("recovery");
  const budgeting = averageForBucket("budgeting");
  const cbi = averageForBucket("cbi");
  const goals = averageForBucket("goal");
  const riskSignals = tokens.filter((token) => token.bucket === "risk");
  const riskIndex = riskSignals.length
    ? clamp(riskSignals.reduce((sum, token) => sum + token.value, 0) / riskSignals.length)
    : 20;

  const strengths = findTopHighlights(
    tokens.filter((token) => ["proof", "stability", "recovery", "goal"].includes(token.bucket)),
    4,
  );
  const needs = findTopHighlights(
    tokens.filter((token) => ["risk", "resource_need"].includes(token.bucket)),
    4,
  );

  const supportStyle: FMBehavioralProfile["supportStyle"] =
    riskIndex >= 70 ? "direct" : cbi > 65 ? "structured" : "encouraging";

  return {
    userId,
    updatedAt: referenceIso,
    stabilityIndex: clamp((stability + goals + cbi) / 3 || 50),
    riskIndex,
    recoveryIndex: clamp(recovery || 50),
    budgetingIndex: clamp(budgeting || 50),
    cbiGrowthIndex: clamp(cbi || 50),
    goalsIndex: clamp(goals || 50),
    supportStyle,
    strengths,
    needs,
  };
}

function buildProfileUpdate(previous: FMBehavioralProfile, next: FMBehavioralProfile): FMProfileUpdate {
  const deltas = {
    stabilityIndex: next.stabilityIndex - previous.stabilityIndex,
    riskIndex: next.riskIndex - previous.riskIndex,
    recoveryIndex: next.recoveryIndex - previous.recoveryIndex,
    budgetingIndex: next.budgetingIndex - previous.budgetingIndex,
    cbiGrowthIndex: next.cbiGrowthIndex - previous.cbiGrowthIndex,
    goalsIndex: next.goalsIndex - previous.goalsIndex,
  };

  const changedFields = Object.entries(deltas)
    .filter(([, delta]) => delta !== 0)
    .map(([field]) => field);

  const summary =
    changedFields.length > 0
      ? `Profile updated across ${changedFields.length} signal lanes.`
      : "No profile score change from this event.";

  return {
    updatedAt: next.updatedAt,
    deltas,
    changedFields,
    summary,
  };
}

function routeFromTokens(tokens: FMStructuredToken[], cleanedEvent: FMCleanedEvent): FMRouteDecision {
  const text = cleanedEvent.normalizedText;
  const hasHighRiskToken = tokens.some(
    (token) => token.bucket === "risk" && token.severity === "high",
  );
  const hasModerateRiskToken = tokens.some(
    (token) => token.bucket === "risk" && token.severity === "moderate",
  );
  const hasHighStakes = HIGH_STAKES_PATTERNS.some((pattern) => pattern.test(text));
  const hasProofToken = tokens.some((token) => token.bucket === "proof");

  if (hasHighStakes) {
    return {
      primary: "safe_guidance_referral",
      secondary: hasProofToken ? ["proof_archive"] : [],
      reason: "High-stakes legal or medical context detected. Route to safe guidance with human referral.",
      requiresHumanReferral: true,
    };
  }

  if (hasHighRiskToken) {
    return {
      primary: "crisis_support_flow",
      secondary: hasProofToken ? ["proof_archive"] : [],
      reason: "High-risk signal detected. Stabilization flow should run before coaching.",
      requiresHumanReferral: false,
    };
  }

  const routineOnly = tokens.every((token) =>
    ["stability", "budgeting", "goal", "proof", "resource_need"].includes(token.bucket),
  );

  if (routineOnly && !hasModerateRiskToken) {
    return {
      primary: "local_rules",
      secondary: hasProofToken ? ["proof_archive"] : [],
      reason: "Low-risk routine data can be handled with local rules and lightweight automation.",
      requiresHumanReferral: false,
    };
  }

  return {
    primary: "ai_coach",
    secondary: hasProofToken ? ["proof_archive"] : [],
    reason: "Moderate complexity pattern detected. Route through coach reasoning layer.",
    requiresHumanReferral: false,
  };
}

function recommendationForRoute(route: FMRouteDecision): FMActionRecommendation {
  const createdAt = nowIso();

  const byRoute: Record<FMRouteTarget, Omit<FMActionRecommendation, "id" | "createdAt" | "route">> = {
    local_rules: {
      title: "Keep routine momentum",
      body: "Continue structured check-ins and budget logs. Convert repeat actions into proof tokens.",
      urgency: "low",
    },
    ai_coach: {
      title: "Coach-guided plan adjustment",
      body: "Open Sparky for a practical next-step plan based on current token patterns.",
      urgency: "medium",
    },
    crisis_support_flow: {
      title: "Stabilize first",
      body: "Enter the crisis stabilization flow with grounding, support contact, and immediate risk reduction.",
      urgency: "high",
    },
    safe_guidance_referral: {
      title: "Safe guidance and human referral",
      body: "Provide neutral legal/medical-safe guidance and route to local human resources.",
      urgency: "high",
    },
    proof_archive: {
      title: "Archive progress as proof",
      body: "Store this progress token in the proof archive for optional support packet use.",
      urgency: "low",
    },
  };

  const selection = byRoute[route.primary];
  return {
    id: createId("rec"),
    createdAt,
    route: route.primary,
    title: selection.title,
    body: selection.body,
    urgency: selection.urgency,
  };
}

function memoryWritePlanForConsent(consent: FMConsentControl): FMMemoryWritePlan {
  const retention =
    consent.visibility === "private_only"
      ? "daily"
      : consent.visibility === "include_support_packet"
        ? "weekly"
        : "monthly";

  return {
    storeRawInVault: consent.allowRawVaultStorage,
    storeStructuredEvents: true,
    storeRollingSummaries: true,
    storeProfileUpdate: true,
    retention,
    explanation:
      consent.visibility === "private_only"
        ? "Raw logs stay private, structured summaries drive the operating memory."
        : consent.visibility === "include_support_packet"
          ? "Structured proof tokens can be included in support packets when user chooses."
          : "Share-enabled mode allows sponsor-facing summaries with user control.",
  };
}

function trimHistory<T>(items: T[], maxItems: number) {
  if (items.length <= maxItems) {
    return items;
  }
  return items.slice(items.length - maxItems);
}

export function buildTokenizationDashboardModel(state: FMTokenizationState): FMTokenizationDashboardModel {
  return {
    todaysTokens: state.tokens.filter(
      (token) => toDateKey(token.createdAt) === state.summaries.daily.date,
    ),
    weeklyPatternSummary: state.summaries.weekly.weeklyPatternText,
    proofTokensCollected: state.summaries.weekly.proofTokensCollected,
    riskFlagsResolved: state.summaries.weekly.riskFlagsResolved,
    stabilityStreaks: state.summaries.weekly.stabilityStreakDays,
    budgetProgress: state.summaries.weekly.budgetProgress,
    cbiGrowthMarkers: state.summaries.weekly.cbiGrowthMarkers,
  };
}

export function ingestTokenEvent(
  previousState: FMTokenizationState,
  input: FMTokenizationIngestInput,
): {
  nextState: FMTokenizationState;
  output: FMTokenizationPipelineOutput;
  dashboard: FMTokenizationDashboardModel;
} {
  const rawEvent = createRawInputEvent(input);
  const cleanedEvent = cleanRawInputEvent(rawEvent);
  const structuredTokens = tokenizeCleanedEvent(cleanedEvent);
  const routeDecision = routeFromTokens(structuredTokens, cleanedEvent);

  const tokens = trimHistory([...previousState.tokens, ...structuredTokens], 1200);
  const cleanedEvents = trimHistory([...previousState.cleanedEvents, cleanedEvent], 400);
  const rawVault = rawEvent.consent.allowRawVaultStorage
    ? trimHistory([...previousState.rawVault, rawEvent], 400)
    : previousState.rawVault;

  const summaries = buildRollingSummaries(tokens, rawEvent.createdAt);
  const profile = rebuildProfileFromTokens(previousState.userId, tokens, rawEvent.createdAt);
  const profileUpdate = buildProfileUpdate(previousState.profile, profile);
  const recommendation = recommendationForRoute(routeDecision);
  const recommendations = trimHistory(
    [...previousState.recommendations, recommendation],
    120,
  );
  const memoryWritePlan = memoryWritePlanForConsent(rawEvent.consent);

  const nextState: FMTokenizationState = {
    userId: previousState.userId,
    rawVault,
    cleanedEvents,
    tokens,
    summaries,
    profile,
    recommendations,
  };

  const output: FMTokenizationPipelineOutput = {
    rawEvent,
    cleanedEvent,
    structuredTokens,
    routeDecision,
    summaries,
    profileUpdate,
    recommendation,
    memoryWritePlan,
  };

  return {
    nextState,
    output,
    dashboard: buildTokenizationDashboardModel(nextState),
  };
}

export function applyConsentAction(
  state: FMTokenizationState,
  action: FMConsentAction,
): { nextState: FMTokenizationState; exportPayload?: string } {
  if (action === "export_my_data") {
    const payload = JSON.stringify(
      {
        userId: state.userId,
        exportedAt: nowIso(),
        rawVaultCount: state.rawVault.length,
        cleanedEventCount: state.cleanedEvents.length,
        tokenCount: state.tokens.length,
        summaries: state.summaries,
        profile: state.profile,
      },
      null,
      2,
    );
    return { nextState: state, exportPayload: payload };
  }

  if (action === "delete_from_profile") {
    const latestEvent = state.cleanedEvents.at(-1);
    if (!latestEvent) {
      return { nextState: state };
    }

    const cleanedEvents = state.cleanedEvents.filter((event) => event.id !== latestEvent.id);
    const tokens = state.tokens.filter((token) => token.eventId !== latestEvent.id);
    const rawVault = state.rawVault.filter((event) => event.id !== latestEvent.id.replace("clean_", "raw_"));
    const summaries = buildRollingSummaries(tokens, nowIso());
    const profile = rebuildProfileFromTokens(state.userId, tokens, nowIso());

    const nextState: FMTokenizationState = {
      ...state,
      rawVault,
      cleanedEvents,
      tokens,
      summaries,
      profile,
      recommendations: state.recommendations,
    };

    return { nextState };
  }

  return { nextState: state };
}
