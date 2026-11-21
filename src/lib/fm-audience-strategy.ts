"use client";

import type { FMProofEvidenceItem } from "../types/fm-proof-engine";
import type {
  FMAudienceSectionId,
  FMAudienceStrategy,
  FMAudienceTarget,
} from "../types/fm-audience-strategy";

const AUDIENCE_STRATEGIES: Record<FMAudienceTarget, FMAudienceStrategy> = {
  employer: {
    id: "employer",
    label: "Employer",
    signalsMatterMost: ["reliability", "work readiness", "consistency", "follow-through"],
    avoid: ["self-pity", "dramatic language", "vague promises", "therapy framing"],
    toneAdjustments: ["professional", "direct", "steady", "results-focused"],
    sectionOrder: [
      "purpose",
      "what-changed",
      "what-the-user-did",
      "tracked-evidence",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "background",
      "closing",
    ],
    strongestEvidencePriorities: ["employment", "documents", "verified", "stability", "recent"],
    preferredNarrativeAudience: "employer",
    preferredTone: "employer-safe",
    proofCategoryPriority: ["employment", "documents", "stability", "education", "accomplishment", "general"],
    preferredVerificationStatuses: ["documented", "timestamp-verified", "witness-verified", "self-logged", "unverified"],
    preferredNarrativeTags: ["consistency", "stability", "forward-motion"],
  },
  landlord: {
    id: "landlord",
    label: "Landlord",
    signalsMatterMost: ["stability", "income", "structure", "trustworthiness"],
    avoid: ["excuse-making", "chaotic storytelling", "overpromising", "emotional oversharing"],
    toneAdjustments: ["reassuring", "structured", "plain", "responsible"],
    sectionOrder: [
      "purpose",
      "what-changed",
      "tracked-evidence",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "background",
      "closing",
    ],
    strongestEvidencePriorities: ["housing", "finances", "employment", "stability", "verified"],
    preferredNarrativeAudience: "landlord",
    preferredTone: "housing-safe",
    proofCategoryPriority: ["housing", "finances", "employment", "stability", "documents", "general"],
    preferredVerificationStatuses: ["documented", "timestamp-verified", "witness-verified", "self-logged", "unverified"],
    preferredNarrativeTags: ["stability", "consistency", "current-truth"],
  },
  "judge-court": {
    id: "judge-court",
    label: "Judge / Court",
    signalsMatterMost: ["accountability", "compliance", "change pattern", "verified follow-through"],
    avoid: ["legal overclaiming", "minimizing", "blame shifting", "melodrama"],
    toneAdjustments: ["formal", "restrained", "fact-first", "respectful"],
    sectionOrder: [
      "purpose",
      "background",
      "what-happened",
      "what-changed",
      "what-the-user-did",
      "tracked-evidence",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "closing",
    ],
    strongestEvidencePriorities: ["legal", "verified", "consistency", "stability", "recent"],
    preferredNarrativeAudience: "attorney",
    preferredTone: "legal-formal",
    proofCategoryPriority: ["legal", "sobriety", "stability", "employment", "documents", "general"],
    preferredVerificationStatuses: ["witness-verified", "timestamp-verified", "documented", "self-logged", "unverified"],
    preferredNarrativeTags: ["responsibility", "consistency", "current-truth"],
  },
  "probation-parole-officer": {
    id: "probation-parole-officer",
    label: "Probation / Parole Officer",
    signalsMatterMost: ["compliance", "routine", "accountability", "sustained effort"],
    avoid: ["grand claims", "soft accountability", "speculation", "performative language"],
    toneAdjustments: ["formal", "clear", "compliance-aware", "steady"],
    sectionOrder: [
      "purpose",
      "what-changed",
      "what-the-user-did",
      "tracked-evidence",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "background",
      "closing",
    ],
    strongestEvidencePriorities: ["legal", "verified", "sobriety", "stability", "consistency"],
    preferredNarrativeAudience: "caseworker",
    preferredTone: "legal-formal",
    proofCategoryPriority: ["legal", "sobriety", "stability", "employment", "general", "documents"],
    preferredVerificationStatuses: ["witness-verified", "timestamp-verified", "documented", "self-logged", "unverified"],
    preferredNarrativeTags: ["responsibility", "consistency", "forward-motion"],
  },
  "family-member": {
    id: "family-member",
    label: "Family Member",
    signalsMatterMost: ["repair", "steadier behavior", "honesty", "earned trust"],
    avoid: ["guilt pressure", "self-victimizing", "overselling change", "empty apology"],
    toneAdjustments: ["human", "accountable", "warm", "grounded"],
    sectionOrder: [
      "purpose",
      "background",
      "what-changed",
      "what-the-user-did",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "tracked-evidence",
      "closing",
    ],
    strongestEvidencePriorities: ["family", "stability", "consistency", "verified", "recent"],
    preferredNarrativeAudience: "general-review",
    preferredTone: "human-heartfelt",
    proofCategoryPriority: ["family", "stability", "sobriety", "employment", "general", "accomplishment"],
    preferredVerificationStatuses: ["timestamp-verified", "witness-verified", "documented", "self-logged", "unverified"],
    preferredNarrativeTags: ["consistency", "stability", "forward-motion"],
  },
  "romantic-partner": {
    id: "romantic-partner",
    label: "Romantic Partner",
    signalsMatterMost: ["honesty", "self-control", "consistency", "trustworthiness"],
    avoid: ["love-bombing", "pressure", "therapy jargon", "promises without evidence"],
    toneAdjustments: ["plainspoken", "human", "honest", "non-performative"],
    sectionOrder: [
      "purpose",
      "background",
      "what-changed",
      "what-the-user-did",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "tracked-evidence",
      "closing",
    ],
    strongestEvidencePriorities: ["family", "stability", "consistency", "change-pattern", "recent"],
    preferredNarrativeAudience: "general-review",
    preferredTone: "plainspoken",
    proofCategoryPriority: ["family", "stability", "sobriety", "employment", "general", "accomplishment"],
    preferredVerificationStatuses: ["timestamp-verified", "witness-verified", "documented", "self-logged", "unverified"],
    preferredNarrativeTags: ["consistency", "stability", "responsibility"],
  },
  "self-private": {
    id: "self-private",
    label: "Self / Private",
    signalsMatterMost: ["truthfulness", "pattern awareness", "consistency", "self-trust"],
    avoid: ["performance language", "image management", "empty inspiration", "false certainty"],
    toneAdjustments: ["plain", "inward", "honest", "unembellished"],
    sectionOrder: [
      "what-happened",
      "what-changed",
      "what-the-user-did",
      "what-has-been-sustained",
      "what-can-now-be-trusted",
      "tracked-evidence",
      "closing",
    ],
    strongestEvidencePriorities: ["change-pattern", "consistency", "recent", "verified", "stability"],
    preferredNarrativeAudience: "inward-facing",
    preferredTone: "plainspoken",
    proofCategoryPriority: ["stability", "accomplishment", "family", "sobriety", "employment", "general"],
    preferredVerificationStatuses: ["timestamp-verified", "self-logged", "documented", "witness-verified", "unverified"],
    preferredNarrativeTags: ["forward-motion", "consistency", "current-truth"],
  },
};

const SECTION_ORDER_WEIGHT: Record<FMAudienceSectionId, number> = {
  purpose: 0,
  background: 0,
  "what-happened": 0,
  "what-changed": 0,
  "what-the-user-did": 0,
  "tracked-evidence": 0,
  "what-has-been-sustained": 0,
  "what-can-now-be-trusted": 0,
  "current-credibility": 0,
  closing: 0,
};

export function getFMAudienceStrategy(audience: FMAudienceTarget): FMAudienceStrategy {
  return AUDIENCE_STRATEGIES[audience];
}

export function getFMAudienceStrategyOptions() {
  return Object.values(AUDIENCE_STRATEGIES);
}

export function mapNarrativeAudienceToFMAudienceTarget(
  audience:
    | "inward-facing"
    | "employer"
    | "landlord"
    | "school-training"
    | "licensing-board"
    | "caseworker"
    | "attorney"
    | "general-review",
): FMAudienceTarget {
  switch (audience) {
    case "employer":
      return "employer";
    case "landlord":
      return "landlord";
    case "attorney":
    case "licensing-board":
      return "judge-court";
    case "caseworker":
      return "probation-parole-officer";
    case "inward-facing":
      return "self-private";
    case "general-review":
    case "school-training":
    default:
      return "family-member";
  }
}

export function getAudiencePriorityScore(
  item: FMProofEvidenceItem,
  audience: FMAudienceTarget,
) {
  if (item.proofScore?.audienceScores[audience]) {
    return item.proofScore.audienceScores[audience] + item.proofScore.overall * 0.35;
  }

  const strategy = getFMAudienceStrategy(audience);
  let score = item.confidenceScore * 100;
  const categoryIndex = strategy.proofCategoryPriority.indexOf(item.category);

  if (categoryIndex >= 0) {
    score += Math.max(0, 40 - categoryIndex * 5);
  }

  const verificationIndex = strategy.preferredVerificationStatuses.indexOf(item.verificationStatus);
  if (verificationIndex >= 0) {
    score += Math.max(0, 24 - verificationIndex * 4);
  }

  for (const tag of strategy.preferredNarrativeTags) {
    if (item.narrativeTags.includes(tag)) {
      score += 8;
    }
  }

  if (strategy.strongestEvidencePriorities.includes("verified")) {
    if (item.verificationStatus === "witness-verified") score += 18;
    if (item.verificationStatus === "timestamp-verified") score += 12;
  }

  if (strategy.strongestEvidencePriorities.includes("recent")) {
    score += new Date(item.chronologyAt).getTime() / 10 ** 11;
  }

  if (
    strategy.strongestEvidencePriorities.includes("consistency") &&
    item.narrativeTags.includes("consistency")
  ) {
    score += 10;
  }

  return score;
}

export function rankProofItemsForAudience(
  items: FMProofEvidenceItem[],
  audience: FMAudienceTarget,
) {
  return [...items].sort(
    (left, right) =>
      getAudiencePriorityScore(right, audience) - getAudiencePriorityScore(left, audience),
  );
}

export function buildAudienceEvidenceHighlights(
  items: FMProofEvidenceItem[],
  audience: FMAudienceTarget,
  maxItems = 5,
) {
  return rankProofItemsForAudience(items, audience)
    .slice(0, maxItems)
    .map((item) => `${item.chronologyLabel}: ${item.title}`);
}

export function orderSectionsForAudience<T extends { id: FMAudienceSectionId }>(
  sections: T[],
  audience: FMAudienceTarget,
) {
  const strategy = getFMAudienceStrategy(audience);
  strategy.sectionOrder.forEach((id, index) => {
    SECTION_ORDER_WEIGHT[id] = index;
  });

  return [...sections].sort(
    (left, right) => SECTION_ORDER_WEIGHT[left.id] - SECTION_ORDER_WEIGHT[right.id],
  );
}
