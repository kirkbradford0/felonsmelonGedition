import type {
  FMNarrativeAudience,
  FMNarrativeConfidence,
  FMNarrativeRecord,
} from "../../types/fm-narrative";
import type { FMDebtContextForOutputs } from "../../types/fm-financial";
import type { FMProofDomain, FMProofEvent } from "../../types/fm-proof";
import {
  formatProofDomain,
  isPositiveProofEvent,
  isSetbackProofEvent,
  sortProofEventsNewestFirst,
} from "./fm-proof-utils";

export type FMNarrativeWindowInput = {
  userId?: string;
  audience?: FMNarrativeAudience;
  events: FMProofEvent[];
  windowDays?: number;
  debtContext?: FMDebtContextForOutputs;
};

function unique(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

function addDays(isoDate: string, days: number) {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return new Date(0).toISOString();
  }

  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function getWindowEnd(events: FMProofEvent[]) {
  const newest = sortProofEventsNewestFirst(events)[0];

  return newest?.createdAt ?? new Date(0).toISOString();
}

function getDominantDomains(events: FMProofEvent[]) {
  const counts = new Map<FMProofDomain, number>();

  events.forEach((event) => {
    counts.set(event.domain, (counts.get(event.domain) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((left, right) => right[1] - left[1])
    .map(([domain]) => domain);
}

function getConfidence(events: FMProofEvent[]): FMNarrativeConfidence {
  const verifiedCount = events.filter((event) => event.verified).length;

  if (events.length >= 4 && verifiedCount > 0) {
    return "high";
  }

  if (events.length >= 2) {
    return "medium";
  }

  return "low";
}

function getNarrativeSummary(events: FMProofEvent[]) {
  if (!events.length) {
    return "No proof events are loaded yet. The identity layer is waiting for observable action.";
  }

  const positiveCount = events.filter(isPositiveProofEvent).length;
  const setbackCount = events.filter(isSetbackProofEvent).length;
  const restartCount = events.filter((event) => event.type === "restart_logged").length;
  const domains = getDominantDomains(events)
    .slice(0, 3)
    .map(formatProofDomain)
    .join(", ");
  const environmentTags = unique(events.flatMap((event) => event.environmentTags));
  const environmentCopy = environmentTags.length
    ? ` Environment pressure is part of the pattern: ${environmentTags.join(", ")}.`
    : "";
  const restartCopy = restartCount
    ? " Restart after pressure is visible and counts as a strong positive signal."
    : "";
  const setbackCopy = setbackCount
    ? " Setbacks are present, but they do not erase prior proof."
    : "";

  return `${positiveCount} proof-positive events are visible across ${domains || "daily life"}.${setbackCopy}${restartCopy}${environmentCopy}`;
}

function getStrengths(events: FMProofEvent[]) {
  const completedCount = events.filter(isPositiveProofEvent).length;
  const verifiedCount = events.filter((event) => event.verified).length;
  const restartCount = events.filter((event) => event.type === "restart_logged").length;
  const strengths = [];

  if (completedCount > 0) {
    strengths.push(`${completedCount} observable proof-positive actions are recorded.`);
  }

  if (verifiedCount > 0) {
    strengths.push(`${verifiedCount} proof event has verification attached.`);
  }

  if (restartCount > 0) {
    strengths.push("Re-engagement after pressure is present.");
  }

  return strengths.length ? strengths : ["The first proof signal has been started."];
}

function getRisks(events: FMProofEvent[]) {
  const setbackCount = events.filter(isSetbackProofEvent).length;
  const environmentTags = unique(events.flatMap((event) => event.environmentTags));
  const risks = [];

  if (setbackCount > 0) {
    risks.push("Pressure or setback context is active in this window.");
  }

  if (environmentTags.length > 0) {
    risks.push(`Environment factors to watch: ${environmentTags.join(", ")}.`);
  }

  return risks.length ? risks : ["No major risk pattern is dominant in this window."];
}

function getPatternNotes(events: FMProofEvent[]) {
  const dominantDomains = getDominantDomains(events).slice(0, 3).map(formatProofDomain);
  const notes = [
    "Proof is append-only: setbacks add context and do not delete previous actions.",
  ];

  if (dominantDomains.length) {
    notes.push(`Most visible domains: ${dominantDomains.join(", ")}.`);
  }

  if (events.some((event) => event.type === "restart_logged")) {
    notes.push("Restart after setback is treated as a stronger identity signal than silence.");
  }

  return notes;
}

export function buildNarrativeRecordFromProofEvents({
  userId,
  audience = "self",
  debtContext,
  events,
  windowDays = 30,
}: FMNarrativeWindowInput): FMNarrativeRecord {
  const sortedEvents = sortProofEventsNewestFirst(events);
  const windowEnd = getWindowEnd(sortedEvents);
  const windowStart = addDays(windowEnd, -windowDays);
  const windowEvents = sortedEvents.filter(
    (event) =>
      new Date(event.createdAt).getTime() >= new Date(windowStart).getTime() &&
      new Date(event.createdAt).getTime() <= new Date(windowEnd).getTime(),
  );
  const narrativeUserId = userId ?? windowEvents[0]?.userId ?? "local-user";

  return {
    id: `narrative-${narrativeUserId}-${audience}-${windowStart.slice(0, 10)}-${windowEnd.slice(0, 10)}`,
    userId: narrativeUserId,
    audience,
    createdAt: windowEnd,
    windowStart,
    windowEnd,
    title: "Proof and identity window",
    summary: [getNarrativeSummary(windowEvents), debtContext?.narrativeSummary]
      .filter(Boolean)
      .join(" "),
    strengths: getStrengths(windowEvents),
    risks: getRisks(windowEvents),
    patternNotes: debtContext?.narrativeSummary
      ? [...getPatternNotes(windowEvents), debtContext.narrativeSummary]
      : getPatternNotes(windowEvents),
    supportingProofIds: windowEvents.map((event) => event.id),
    confidence: getConfidence(windowEvents),
  };
}
