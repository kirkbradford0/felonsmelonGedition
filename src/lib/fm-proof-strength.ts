"use client";

import { getFMAudienceStrategyOptions } from "./fm-audience-strategy";
import type {
  FMProofAudienceTarget,
  FMProofEvidenceItem,
  FMProofScoreBreakdown,
  FMProofScoreModel,
} from "../types/fm-proof-engine";

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function round(value: number) {
  return Math.round(value);
}

function daysSince(isoDate: string) {
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, diff / (1000 * 60 * 60 * 24));
}

function scoreRecency(item: FMProofEvidenceItem) {
  const days = daysSince(item.chronologyAt);

  if (days <= 14) return 100;
  if (days <= 30) return 88;
  if (days <= 60) return 72;
  if (days <= 120) return 56;
  if (days <= 240) return 38;
  return 24;
}

function scoreVerification(item: FMProofEvidenceItem) {
  switch (item.verificationStatus) {
    case "witness-verified":
      return 100;
    case "timestamp-verified":
      return 90;
    case "documented":
      return 78;
    case "self-logged":
      return 48;
    case "unverified":
    default:
      return 24;
  }
}

function scoreAccomplishmentWeight(item: FMProofEvidenceItem) {
  switch (item.category) {
    case "employment":
    case "housing":
    case "legal":
      return 88;
    case "sobriety":
    case "stability":
    case "documents":
      return 76;
    case "education":
    case "family":
    case "accomplishment":
      return 68;
    case "finances":
    case "responsibility":
      return 72;
    case "general":
    default:
      return 54;
  }
}

function scoreSpecificity(item: FMProofEvidenceItem) {
  let score = 30;
  const content = `${item.title} ${item.summary} ${item.supportingLabel ?? ""}`.trim();
  const wordCount = content.split(/\s+/).filter(Boolean).length;

  if (wordCount >= 8) score += 18;
  if (wordCount >= 16) score += 16;
  if (/\d/.test(content)) score += 12;
  if (item.supportingLabel) score += 10;
  if (item.relatedAction || item.relatedGoal) score += 8;

  return clamp(score);
}

function scoreChronologySupport(item: FMProofEvidenceItem) {
  let score = 35;

  if (item.chronologyAt) score += 25;
  if (item.chronologyLabel && item.chronologyLabel !== "Current plan") score += 20;
  if (item.chronologyLabel === "Current") score += 8;

  return clamp(score);
}

function getConsistencyGroupKey(item: FMProofEvidenceItem) {
  return `${item.category}|${item.relatedGoal ?? ""}|${item.relatedAction ?? item.title}`;
}

function scoreConsistency(item: FMProofEvidenceItem, items: FMProofEvidenceItem[]) {
  const relatedCount = items.filter(
    (candidate) =>
      candidate.id !== item.id &&
      (candidate.category === item.category ||
        candidate.relatedGoal === item.relatedGoal ||
        candidate.narrativeTags.some((tag) => item.narrativeTags.includes(tag))),
  ).length;

  if (relatedCount >= 4) return 92;
  if (relatedCount >= 2) return 74;
  if (relatedCount >= 1) return 58;
  return 36;
}

function scoreRepeatedFollowThrough(item: FMProofEvidenceItem, items: FMProofEvidenceItem[]) {
  const key = getConsistencyGroupKey(item);
  const repeats = items.filter((candidate) => getConsistencyGroupKey(candidate) === key).length;

  if (repeats >= 4) return 94;
  if (repeats >= 3) return 80;
  if (repeats >= 2) return 62;
  return 34;
}

function buildAudienceScores(item: FMProofEvidenceItem) {
  const scores = {} as Record<FMProofAudienceTarget, number>;

  for (const strategy of getFMAudienceStrategyOptions()) {
    let score = 30;
    const categoryIndex = strategy.proofCategoryPriority.indexOf(item.category);
    if (categoryIndex >= 0) {
      score += Math.max(0, 30 - categoryIndex * 4);
    }

    if (strategy.preferredVerificationStatuses.includes(item.verificationStatus)) {
      const verificationIndex = strategy.preferredVerificationStatuses.indexOf(
        item.verificationStatus,
      );
      score += Math.max(0, 24 - verificationIndex * 4);
    }

    for (const tag of strategy.preferredNarrativeTags) {
      if (item.narrativeTags.includes(tag)) {
        score += 6;
      }
    }

    if (item.audienceFit.includes("general-review")) {
      score += 6;
    }

    if (
      (strategy.id === "employer" && item.audienceFit.includes("employer")) ||
      (strategy.id === "landlord" && item.audienceFit.includes("landlord")) ||
      (strategy.id === "family-member" && item.audienceFit.includes("family")) ||
      ((strategy.id === "judge-court" || strategy.id === "probation-parole-officer") &&
        (item.audienceFit.includes("court") || item.audienceFit.includes("caseworker")))
    ) {
      score += 18;
    }

    scores[strategy.id] = clamp(score);
  }

  return scores;
}

function buildStrongestReasons(breakdown: FMProofScoreBreakdown) {
  const sorted = Object.entries(breakdown).sort((left, right) => right[1] - left[1]);

  return sorted.slice(0, 3).map(([key]) => {
    switch (key) {
      case "recency":
        return "Recent enough to support a current story";
      case "consistency":
        return "Connected to a broader pattern of consistency";
      case "verification":
        return "Backed by stronger verification";
      case "audienceRelevance":
        return "Relevant to the selected audience";
      case "accomplishmentWeight":
        return "Represents a meaningful accomplishment or stability signal";
      case "specificity":
        return "Specific enough to read as concrete evidence";
      case "chronologySupport":
        return "Anchored clearly in time";
      case "repeatedFollowThrough":
        return "Supports repeated follow-through instead of a one-off claim";
      default:
        return "Useful for proof assembly";
    }
  });
}

export function buildProofScoreModel(
  item: FMProofEvidenceItem,
  items: FMProofEvidenceItem[],
  audienceTarget: FMProofAudienceTarget = "self-private",
): FMProofScoreModel {
  const audienceScores = buildAudienceScores(item);
  const breakdown: FMProofScoreBreakdown = {
    recency: scoreRecency(item),
    consistency: scoreConsistency(item, items),
    verification: scoreVerification(item),
    audienceRelevance: audienceScores[audienceTarget],
    accomplishmentWeight: scoreAccomplishmentWeight(item),
    specificity: scoreSpecificity(item),
    chronologySupport: scoreChronologySupport(item),
    repeatedFollowThrough: scoreRepeatedFollowThrough(item, items),
  };

  const weighted =
    breakdown.recency * 0.14 +
    breakdown.consistency * 0.13 +
    breakdown.verification * 0.18 +
    breakdown.audienceRelevance * 0.16 +
    breakdown.accomplishmentWeight * 0.12 +
    breakdown.specificity * 0.11 +
    breakdown.chronologySupport * 0.08 +
    breakdown.repeatedFollowThrough * 0.08;

  const overall = round(clamp(weighted));
  const strongestReasons = buildStrongestReasons(breakdown);

  return {
    overall,
    explanation: `Proof usefulness ${overall}/100. Strongest because ${strongestReasons
      .map((reason) => reason.toLowerCase())
      .join(", ")}.`,
    breakdown,
    audienceScores,
    strongestReasons,
  };
}

export function scoreProofItems(
  items: FMProofEvidenceItem[],
  audienceTarget: FMProofAudienceTarget = "self-private",
) {
  return items.map((item) => ({
    ...item,
    proofScore: buildProofScoreModel(item, items, audienceTarget),
  }));
}
