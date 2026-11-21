import type {
  FMIdentityDomainSnapshot,
  FMIdentityDomainStatus,
  FMIdentitySnapshot,
  FMIdentityTrend,
} from "../../types/fm-identity";
import type { FMNarrativeRecord } from "../../types/fm-narrative";
import type { FMProofDomain, FMProofEvent } from "../../types/fm-proof";
import {
  FM_PROOF_DOMAINS,
  formatProofDomain,
  isPositiveProofEvent,
  isSetbackProofEvent,
  sortProofEventsNewestFirst,
} from "./fm-proof-utils";

export type FMIdentitySnapshotInput = {
  userId?: string;
  events: FMProofEvent[];
  narrative?: FMNarrativeRecord;
  windowDays?: number;
};

function addDays(isoDate: string, days: number) {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return new Date(0).toISOString();
  }

  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function unique(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

function getSnapshotDate(events: FMProofEvent[]) {
  return sortProofEventsNewestFirst(events)[0]?.createdAt ?? new Date(0).toISOString();
}

function getDomainStatus({
  proofCount,
  positiveCount,
  setbackCount,
  restartCount,
  verifiedCount,
}: {
  proofCount: number;
  positiveCount: number;
  setbackCount: number;
  restartCount: number;
  verifiedCount: number;
}): FMIdentityDomainStatus {
  if (proofCount === 0) {
    return "unclear";
  }

  if (setbackCount > positiveCount) {
    return "fragile";
  }

  if (positiveCount >= 3 && verifiedCount > 0) {
    return "stable";
  }

  if (positiveCount >= 2 || restartCount > 0) {
    return "active";
  }

  return "developing";
}

function getDomainTrend({
  positiveCount,
  setbackCount,
  restartCount,
}: {
  positiveCount: number;
  setbackCount: number;
  restartCount: number;
}): FMIdentityTrend {
  if (setbackCount > positiveCount) {
    return "down";
  }

  if (restartCount > 0 || positiveCount >= 2) {
    return "up";
  }

  return "flat";
}

function getDomainSummary(domain: FMProofDomain, status: FMIdentityDomainStatus) {
  const label = formatProofDomain(domain);

  if (status === "stable") {
    return `${label} has verified proof and repeated follow-through.`;
  }

  if (status === "active") {
    return `${label} is active with visible proof movement.`;
  }

  if (status === "developing") {
    return `${label} has an early proof signal.`;
  }

  if (status === "fragile") {
    return `${label} has pressure that needs a restart or stabilizing action.`;
  }

  return `${label} does not have enough proof loaded yet.`;
}

function getDomainSnapshots(
  events: FMProofEvent[],
  windowStart: string,
  windowEnd: string,
): FMIdentityDomainSnapshot[] {
  const startTime = new Date(windowStart).getTime();
  const endTime = new Date(windowEnd).getTime();
  const windowEvents = events.filter((event) => {
    const eventTime = new Date(event.createdAt).getTime();

    return eventTime >= startTime && eventTime <= endTime;
  });

  return FM_PROOF_DOMAINS.map((domain) => {
    const domainEvents = windowEvents.filter((event) => event.domain === domain);
    const positiveCount = domainEvents.filter(isPositiveProofEvent).length;
    const setbackCount = domainEvents.filter(isSetbackProofEvent).length;
    const restartCount = domainEvents.filter((event) => event.type === "restart_logged").length;
    const verifiedCount = domainEvents.filter((event) => event.verified).length;
    const status = getDomainStatus({
      proofCount: domainEvents.length,
      positiveCount,
      setbackCount,
      restartCount,
      verifiedCount,
    });
    const trend = getDomainTrend({ positiveCount, setbackCount, restartCount });

    return {
      domain,
      status,
      trend,
      summary: getDomainSummary(domain, status),
      proofCount30d: domainEvents.length,
      recoverySignal: restartCount > 0 || domainEvents.some((event) => event.tags.includes("re_engagement")),
    };
  });
}

function getOverallSummary(events: FMProofEvent[], domains: FMIdentityDomainSnapshot[]) {
  if (!events.length) {
    return "Identity snapshot is waiting for proof events.";
  }

  const activeDomains = domains.filter((domain) =>
    ["active", "stable", "developing"].includes(domain.status),
  ).length;
  const setbackCount = events.filter(isSetbackProofEvent).length;
  const restartCount = events.filter((event) => event.type === "restart_logged").length;
  const restartCopy = restartCount
    ? " Restart after pressure is already part of the pattern."
    : "";
  const setbackCopy = setbackCount
    ? " Setbacks are recorded as context, not identity failure."
    : "";

  return `${events.length} proof events are shaping a pattern across ${activeDomains} active domains.${setbackCopy}${restartCopy}`;
}

function getMajorStrengths(events: FMProofEvent[], narrative: FMNarrativeRecord | undefined) {
  const narrativeStrengths = narrative?.strengths ?? [];
  const verifiedCount = events.filter((event) => event.verified).length;
  const restartCount = events.filter((event) => event.type === "restart_logged").length;
  const strengths = [...narrativeStrengths];

  if (verifiedCount > 0) {
    strengths.push("Verified proof is present.");
  }

  if (restartCount > 0) {
    strengths.push("Restart after setback is visible.");
  }

  return unique(strengths).slice(0, 4);
}

function getActiveRisks(events: FMProofEvent[], narrative: FMNarrativeRecord | undefined) {
  const narrativeRisks = narrative?.risks ?? [];
  const environmentTags = unique(events.flatMap((event) => event.environmentTags));
  const risks = [...narrativeRisks];

  if (environmentTags.length > 0) {
    risks.push(`Environment pressure remains visible: ${environmentTags.join(", ")}.`);
  }

  return unique(risks).slice(0, 4);
}

function getNextPriority(domains: FMIdentityDomainSnapshot[]) {
  const fragileDomain = domains.find((domain) => domain.status === "fragile");

  if (fragileDomain) {
    return `Restart proof in ${formatProofDomain(fragileDomain.domain)} next.`;
  }

  const developingDomain = domains.find((domain) => domain.status === "developing");

  if (developingDomain) {
    return `Add one more proof event in ${formatProofDomain(developingDomain.domain)}.`;
  }

  return "Keep the current proof loop alive.";
}

export function buildIdentitySnapshotFromProofEvents({
  userId,
  events,
  narrative,
  windowDays = 30,
}: FMIdentitySnapshotInput): FMIdentitySnapshot {
  const sortedEvents = sortProofEventsNewestFirst(events);
  const createdAt = getSnapshotDate(sortedEvents);
  const windowStart = addDays(createdAt, -windowDays);
  const snapshotUserId = userId ?? sortedEvents[0]?.userId ?? "local-user";
  const domains = getDomainSnapshots(sortedEvents, windowStart, createdAt);

  return {
    userId: snapshotUserId,
    createdAt,
    overallSummary: getOverallSummary(sortedEvents, domains),
    domains,
    majorStrengths: getMajorStrengths(sortedEvents, narrative),
    activeRisks: getActiveRisks(sortedEvents, narrative),
    nextPriority: getNextPriority(domains),
  };
}
