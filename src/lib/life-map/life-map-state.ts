import type {
  LifeMapAction,
  LifeMapEnergyState,
  LifeMapSourceState,
  LifeMapStatus,
  LifeMapZone,
  LifeMapZoneId,
} from "./life-map-types";

export const LIFE_MAP_ZONE_ORDER: LifeMapZoneId[] = [
  "work",
  "money",
  "housing",
  "legal",
  "health",
  "support",
];

export const LIFE_MAP_STATUS_LABELS: Record<LifeMapStatus, string> = {
  red: "RED",
  yellow: "YELLOW",
  green: "GREEN",
  gray: "GRAY",
};

const ZONE_TITLES: Record<LifeMapZoneId, string> = {
  work: "WORK",
  money: "MONEY",
  housing: "HOUSING",
  legal: "LEGAL",
  health: "HEALTH",
  support: "SUPPORT",
};

const ZONE_KEYWORDS: Record<LifeMapZoneId, string[]> = {
  work: [
    "application",
    "apply",
    "employment",
    "hire",
    "interview",
    "job",
    "lead",
    "resume",
    "work",
  ],
  money: [
    "account",
    "balance",
    "bill",
    "budget",
    "cash",
    "debt",
    "fee",
    "fine",
    "money",
    "pay",
    "payment",
    "rent",
  ],
  housing: [
    "eviction",
    "home",
    "housing",
    "landlord",
    "lease",
    "rent",
    "room",
    "shelter",
  ],
  legal: [
    "case",
    "compliance",
    "court",
    "hearing",
    "legal",
    "parole",
    "probation",
    "requirement",
    "warrant",
  ],
  health: [
    "appointment",
    "doctor",
    "health",
    "medication",
    "medicine",
    "relapse",
    "sleep",
    "sober",
    "tired",
    "using",
  ],
  support: [
    "call",
    "coach",
    "family",
    "friend",
    "help",
    "meeting",
    "resource",
    "sponsor",
    "support",
  ],
};

const CRITICAL_KEYWORDS: Record<LifeMapZoneId, string[]> = {
  work: ["fired", "lost job", "no work", "unemployed"],
  money: ["broke", "can't pay", "cant pay", "collections", "overdue", "past due"],
  housing: ["eviction", "homeless", "locked out", "no shelter", "unstable shelter"],
  legal: ["court today", "missed court", "warrant", "violation"],
  health: ["relapse", "unsafe", "using again", "withdrawal"],
  support: ["alone", "no support", "nobody", "isolated"],
};

const BASE_STATUS: Record<LifeMapZoneId, LifeMapStatus> = {
  work: "green",
  money: "yellow",
  housing: "green",
  legal: "gray",
  health: "gray",
  support: "green",
};

const WHY_COPY: Record<LifeMapZoneId, string> = {
  work:
    "Work affects income, routine, and proof of forward motion. Keep the loop visible this week.",
  money:
    "Money pressure spreads fast. A short review can stop one avoidable problem from getting bigger.",
  housing:
    "Housing stability protects everything else. Deadlines and fallback options need to stay visible.",
  legal:
    "Legal obligations punish missed details. Dates, requirements, and next compliance moves matter.",
  health:
    "Health sets the floor for the rest of the plan. Keep the next stabilizing move small and clear.",
  support:
    "Support reduces isolation and raises follow-through. Use one stable person or resource before pressure spikes.",
};

const PRIMARY_CTA_LABELS: Record<LifeMapZoneId, string> = {
  work: "Open work actions",
  money: "Review money actions",
  housing: "Review housing",
  legal: "Review legal",
  health: "Review health",
  support: "Open support",
};

const NORMAL_ACTIONS: Record<LifeMapZoneId, LifeMapAction[]> = {
  work: [
    { id: "work-update-resume", label: "Update resume", kind: "primary" },
    { id: "work-submit-application", label: "Submit 1 application", kind: "secondary" },
    { id: "work-follow-up-lead", label: "Follow up on recent lead", kind: "support" },
  ],
  money: [
    { id: "money-review-bills", label: "Review immediate bills", kind: "primary" },
    { id: "money-check-balance", label: "Check account balance", kind: "secondary" },
    {
      id: "money-payment-plan",
      label: "Make one payment plan decision",
      kind: "support",
    },
  ],
  housing: [
    {
      id: "housing-check-plan",
      label: "Check current housing plan",
      kind: "primary",
    },
    {
      id: "housing-fallback-option",
      label: "Save one fallback option",
      kind: "secondary",
    },
    {
      id: "housing-next-deadline",
      label: "Review next deadline",
      kind: "support",
    },
  ],
  legal: [
    {
      id: "legal-upcoming-requirement",
      label: "Check upcoming requirement",
      kind: "primary",
    },
    {
      id: "legal-compliance-date",
      label: "Save next compliance date",
      kind: "secondary",
    },
    {
      id: "legal-open-item",
      label: "Review open legal item",
      kind: "support",
    },
  ],
  health: [
    { id: "health-reset-sleep", label: "Reset sleep tonight", kind: "primary" },
    {
      id: "health-review-appointments",
      label: "Review medication or appointments",
      kind: "secondary",
    },
    {
      id: "health-stabilizing-action",
      label: "Do one stabilizing action",
      kind: "support",
    },
  ],
  support: [
    {
      id: "support-contact-person",
      label: "Contact one support person",
      kind: "primary",
    },
    {
      id: "support-review-help",
      label: "Review available help",
      kind: "secondary",
    },
    {
      id: "support-reconnect-resource",
      label: "Reconnect with one stable resource",
      kind: "support",
    },
  ],
};

const LOW_ENERGY_ACTIONS: Record<LifeMapZoneId, LifeMapAction[]> = {
  work: [
    { id: "work-send-one-message", label: "Send one work follow-up", kind: "primary" },
    { id: "work-save-one-lead", label: "Save one job lead", kind: "secondary" },
    { id: "work-open-resume", label: "Open resume and fix one line", kind: "support" },
  ],
  money: [
    { id: "money-check-one-balance", label: "Check one balance", kind: "primary" },
    { id: "money-name-one-bill", label: "Name the next bill", kind: "secondary" },
    { id: "money-pick-one-call", label: "Pick one payment call", kind: "support" },
  ],
  housing: [
    { id: "housing-name-tonight", label: "Name tonight's housing plan", kind: "primary" },
    {
      id: "housing-save-contact",
      label: "Save one housing contact",
      kind: "secondary",
    },
    { id: "housing-check-date", label: "Check one deadline", kind: "support" },
  ],
  legal: [
    { id: "legal-check-date", label: "Check the next legal date", kind: "primary" },
    { id: "legal-save-number", label: "Save one legal contact", kind: "secondary" },
    { id: "legal-read-one-note", label: "Review one requirement", kind: "support" },
  ],
  health: [
    { id: "health-water-sleep", label: "Set up sleep tonight", kind: "primary" },
    { id: "health-check-med", label: "Check medication status", kind: "secondary" },
    { id: "health-one-reset", label: "Do one body reset", kind: "support" },
  ],
  support: [
    {
      id: "support-send-short-text",
      label: "Send one short support text",
      kind: "primary",
    },
    { id: "support-open-resource", label: "Open one resource", kind: "secondary" },
    { id: "support-name-person", label: "Name one stable person", kind: "support" },
  ],
};

function cleanText(value: string | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

function includesKeyword(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function getTextBundle(source: LifeMapSourceState) {
  return [
    source.focus,
    source.bestAction ?? undefined,
    ...(source.plan ?? []),
  ]
    .map(cleanText)
    .filter(Boolean)
    .join(" ");
}

function getMatchingOpenActionCount(
  plan: string[],
  completed: boolean[],
  keywords: string[],
) {
  return plan.reduce((count, item, index) => {
    if (completed[index]) {
      return count;
    }

    return includesKeyword(cleanText(item), keywords) ? count + 1 : count;
  }, 0);
}

function getMatchingCompletedActionCount(
  plan: string[],
  completed: boolean[],
  keywords: string[],
) {
  return plan.reduce((count, item, index) => {
    if (!completed[index]) {
      return count;
    }

    return includesKeyword(cleanText(item), keywords) ? count + 1 : count;
  }, 0);
}

function getEnergyState(source: LifeMapSourceState): LifeMapEnergyState {
  const coherence = source.coherence ?? 0.55;
  const risk = source.risk ?? 0.5;
  const secondsRemaining = source.secondsRemaining ?? 24 * 60 * 60;

  if (
    source.state === "stuck" ||
    source.intent === "resistance" ||
    coherence < 0.5 ||
    risk > 0.75 ||
    secondsRemaining < 2 * 60 * 60
  ) {
    return "low";
  }

  if (coherence > 0.75 && risk < 0.45) {
    return "high";
  }

  return "normal";
}

function shouldUsePreloadMode(source: LifeMapSourceState) {
  return (
    source.intent === "resistance" ||
    source.intent === "risk" ||
    (source.risk ?? 0) > 0.78 ||
    (source.secondsRemaining ?? 24 * 60 * 60) < 6 * 60 * 60
  );
}

function getStatusCount(status: LifeMapStatus) {
  if (status === "red") {
    return 3;
  }

  if (status === "yellow") {
    return 2;
  }

  if (status === "green") {
    return 1;
  }

  return 0;
}

function getZoneStatus({
  zoneId,
  source,
  openActionCount,
  completedActionCount,
  textBundle,
  energyState,
}: {
  zoneId: LifeMapZoneId;
  source: LifeMapSourceState;
  openActionCount: number;
  completedActionCount: number;
  textBundle: string;
  energyState: LifeMapEnergyState;
}): LifeMapStatus {
  const risk = source.risk ?? 0.5;
  const hasZoneSignal = includesKeyword(textBundle, ZONE_KEYWORDS[zoneId]);
  const hasCriticalSignal = includesKeyword(textBundle, CRITICAL_KEYWORDS[zoneId]);

  if (hasCriticalSignal) {
    return "red";
  }

  if (
    (zoneId === "housing" || zoneId === "legal" || zoneId === "money") &&
    hasZoneSignal &&
    risk >= 0.78
  ) {
    return "red";
  }

  if (zoneId === "work" && hasZoneSignal && completedActionCount === 0 && risk >= 0.65) {
    return "red";
  }

  if (openActionCount > 0 || hasZoneSignal) {
    return "yellow";
  }

  if (zoneId === "health" && energyState === "low") {
    return "yellow";
  }

  if (zoneId === "support" && (energyState === "low" || risk >= 0.72)) {
    return "yellow";
  }

  return BASE_STATUS[zoneId];
}

function getZoneSummary(zoneId: LifeMapZoneId, status: LifeMapStatus) {
  const summaries: Record<LifeMapZoneId, Record<LifeMapStatus, string>> = {
    work: {
      red: "Work pressure needs attention now.",
      yellow: "Work has active moves to keep alive.",
      green: "Work has momentum. Keep the loop alive.",
      gray: "Work signals are not loaded yet.",
    },
    money: {
      red: "Money is unstable this week.",
      yellow: "Money needs review before it grows.",
      green: "Money is stable enough for now.",
      gray: "Money signals are not loaded yet.",
    },
    housing: {
      red: "Housing is unstable this week.",
      yellow: "Housing needs a closer check.",
      green: "Housing looks stable enough for now.",
      gray: "Housing signals are not loaded yet.",
    },
    legal: {
      red: "Legal pressure needs attention now.",
      yellow: "Legal has an open item to watch.",
      green: "Legal is stable enough for now.",
      gray: "Legal signals are not loaded yet.",
    },
    health: {
      red: "Health needs a stabilizing move now.",
      yellow: "Health needs a small reset.",
      green: "Health is stable enough for now.",
      gray: "Health data is not loaded yet.",
    },
    support: {
      red: "Support is needed now.",
      yellow: "Support is available but underused.",
      green: "Support is available this week.",
      gray: "Support signals are not loaded yet.",
    },
  };

  return summaries[zoneId][status];
}

function getRelatedSignals({
  zoneId,
  status,
  energyState,
  preloadMode,
}: {
  zoneId: LifeMapZoneId;
  status: LifeMapStatus;
  energyState: LifeMapEnergyState;
  preloadMode: boolean;
}) {
  const signals = ["Squares"];

  if (status === "red") {
    signals.unshift("Criticals");
  }

  if (zoneId === "work") {
    signals.push("Job Loop");
  }

  if (energyState === "low") {
    signals.push("Energy State");
  }

  if (preloadMode) {
    signals.push("Preload Mode");
  }

  return signals;
}

function getZoneActions({
  zoneId,
  energyState,
  preloadMode,
}: {
  zoneId: LifeMapZoneId;
  energyState: LifeMapEnergyState;
  preloadMode: boolean;
}) {
  const actions = energyState === "low" ? LOW_ENERGY_ACTIONS[zoneId] : NORMAL_ACTIONS[zoneId];

  return preloadMode ? actions.slice(0, 1) : actions.slice(0, 3);
}

export function buildLifeMapZones(source: LifeMapSourceState): LifeMapZone[] {
  const plan = source.plan ?? [];
  const completed = source.completed ?? [];
  const textBundle = getTextBundle(source);
  const energyState = getEnergyState(source);
  const preloadMode = shouldUsePreloadMode(source);

  return LIFE_MAP_ZONE_ORDER.map((zoneId) => {
    const openActionCount = getMatchingOpenActionCount(
      plan,
      completed,
      ZONE_KEYWORDS[zoneId],
    );
    const completedActionCount = getMatchingCompletedActionCount(
      plan,
      completed,
      ZONE_KEYWORDS[zoneId],
    );
    const status = getZoneStatus({
      zoneId,
      source,
      openActionCount,
      completedActionCount,
      textBundle,
      energyState,
    });
    const actions = getZoneActions({ zoneId, energyState, preloadMode });
    const fallbackCount = Math.min(getStatusCount(status), actions.length);

    return {
      id: zoneId,
      title: ZONE_TITLES[zoneId],
      status,
      activeCount: openActionCount || fallbackCount,
      whyItMatters: WHY_COPY[zoneId],
      summary: getZoneSummary(zoneId, status),
      actions,
      primaryCtaLabel: PRIMARY_CTA_LABELS[zoneId],
      relatedSignals: getRelatedSignals({
        zoneId,
        status,
        energyState,
        preloadMode,
      }),
    };
  });
}
