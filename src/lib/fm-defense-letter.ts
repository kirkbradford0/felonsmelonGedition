"use client";

import { buildAudienceEvidenceHighlights } from "./fm-audience-strategy";
import { buildFMNarrativeDocument } from "./fm-narrative-engine";
import { buildFMProofEngineResult } from "./fm-proof-engine";
import { getDefenseLetterMetadata } from "./fm-generation-metadata";
import { loadRecordContextData } from "./record-context-storage";
import type {
  FMDefenseLetterAudience,
  FMDefenseLetterDateMode,
  FMDefenseLetterDocument,
  FMDefenseLetterEvidenceEmphasis,
  FMDefenseLetterOptions,
  FMDefenseLetterTone,
} from "../types/fm-defense-letter";
import type { FMProofEvidenceItem } from "../types/fm-proof-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
} from "../types/record-context";

type AudienceConfig = {
  label: string;
  subtitle: string;
  opening: string;
  closing: string;
  narrativeType:
    | "employment"
    | "housing"
    | "court_probation"
    | "family"
    | "general";
  narrativeAudience: NarrativeAudience;
  defaultTone: NarrativeTonePreset;
};

const AUDIENCE_CONFIG: Record<FMDefenseLetterAudience, AudienceConfig> = {
  employer: {
    label: "Employer Review Letter",
    subtitle:
      "A proof-backed letter for hiring or work-readiness review built from tracked progress records.",
    opening:
      "This letter is provided to help an employer review current reliability, work readiness, and documented follow-through in a serious and organized way.",
    closing:
      "The request is not for special treatment. It is for a fair review based on current conduct, consistency, and documented progress.",
    narrativeType: "employment",
    narrativeAudience: "employer",
    defaultTone: "employer-safe",
  },
  landlord: {
    label: "Housing Review Letter",
    subtitle:
      "A proof-backed letter for housing review focused on stability, structure, and trustworthiness.",
    opening:
      "This letter is provided to support housing review with clear context, current stability, and tracked progress records.",
    closing:
      "The request is for a fair housing review based on present stability, structure, and follow-through rather than assumption alone.",
    narrativeType: "housing",
    narrativeAudience: "landlord",
    defaultTone: "housing-safe",
  },
  court: {
    label: "Formal Progress Letter",
    subtitle:
      "A restrained formal letter for court-adjacent review focused on accountability, compliance, and what is true now.",
    opening:
      "This letter is provided to present progress in a formal, organized, and accountable way using tracked records and supporting proof.",
    closing:
      "It is offered as a factual progress summary and should be read as a user-prepared statement backed by tracked records, not as legal advocacy.",
    narrativeType: "court_probation",
    narrativeAudience: "attorney",
    defaultTone: "legal-formal",
  },
  "probation-parole": {
    label: "Probation / Parole Progress Letter",
    subtitle:
      "A formal progress letter centered on responsibility, structure, compliance, and sustained behavior.",
    opening:
      "This letter is provided to summarize current progress for probation, parole, or supervision-related review using tracked records and supporting proof.",
    closing:
      "It is intended to show dated effort, accountability, and current structure without overstating legal standing or outcomes.",
    narrativeType: "court_probation",
    narrativeAudience: "caseworker",
    defaultTone: "legal-formal",
  },
  "family-decision-maker": {
    label: "Family Credibility Letter",
    subtitle:
      "A serious family-facing letter focused on accountability, steadier behavior, and earned trust.",
    opening:
      "This letter is provided to help a family decision-maker review progress through changed behavior, structure, and proof rather than promises alone.",
    closing:
      "The request is not for immediate trust without evidence. It is for a fair look at sustained behavior and what can now be trusted.",
    narrativeType: "family",
    narrativeAudience: "general-review",
    defaultTone: "human-heartfelt",
  },
  "personal-credibility": {
    label: "Personal Credibility Repair Letter",
    subtitle:
      "A strong but grounded letter focused on credibility repair, current truth, and evidence of change.",
    opening:
      "This letter is provided as a formal account of what changed, what has been sustained, and the proof currently on record.",
    closing:
      "The purpose is to present a serious, grounded account of current credibility based on trackable conduct rather than language alone.",
    narrativeType: "general",
    narrativeAudience: "general-review",
    defaultTone: "professional-concise",
  },
};

const TONE_CONFIG: Record<
  FMDefenseLetterTone,
  { label: string; lead: string; narrativeTone: NarrativeTonePreset }
> = {
  "restrained-formal": {
    label: "Restrained formal",
    lead: "The tone here stays formal, plain, and measured.",
    narrativeTone: "legal-formal",
  },
  "professional-warm": {
    label: "Professional warm",
    lead: "The tone here stays professional while still sounding human.",
    narrativeTone: "professional-concise",
  },
  "firm-accountable": {
    label: "Firm accountable",
    lead: "The tone here stays direct about responsibility and avoids soft language.",
    narrativeTone: "firm-accountable",
  },
  "direct-concise": {
    label: "Direct concise",
    lead: "The tone here stays tight, plainspoken, and free of fluff.",
    narrativeTone: "plainspoken",
  },
};

const EMPHASIS_LABELS: Record<FMDefenseLetterEvidenceEmphasis, string> = {
  chronology: "Chronology first",
  verification: "Verification first",
  stability: "Stability first",
  employment: "Employment first",
  accountability: "Accountability first",
  "change-pattern": "Change pattern first",
};

function getDateRange(dateMode: FMDefenseLetterDateMode, startDate?: string, endDate?: string) {
  const now = new Date();

  if (dateMode === "last-90-days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 90);
    return {
      start,
      end: now,
      label: "Last 90 days",
    };
  }

  if (dateMode === "custom" && startDate && endDate) {
    return {
      start: new Date(startDate),
      end: new Date(endDate),
      label: `${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}`,
    };
  }

  return {
    start: null,
    end: null,
    label: "All tracked records",
  };
}

function filterItemsByRange(
  items: FMProofEvidenceItem[],
  dateMode: FMDefenseLetterDateMode,
  startDate?: string,
  endDate?: string,
) {
  const range = getDateRange(dateMode, startDate, endDate);

  if (!range.start || !range.end) {
    return {
      items,
      label: range.label,
    };
  }

  const filtered = items.filter((item) => {
    const date = new Date(item.chronologyAt);
    return date >= range.start! && date <= range.end!;
  });

  return {
    items: filtered.length ? filtered : items,
    label: range.label,
  };
}

function listToSentence(items: string[], fallback: string) {
  const filtered = items.map((item) => item.trim()).filter(Boolean);

  if (!filtered.length) {
    return fallback;
  }

  if (filtered.length === 1) {
    return filtered[0];
  }

  return `${filtered.slice(0, -1).join(", ")}, and ${filtered.at(-1)}`;
}

function toSentence(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function rankItemsByEmphasis(
  items: FMProofEvidenceItem[],
  emphasis: FMDefenseLetterEvidenceEmphasis,
) {
  const scored = items.map((item) => {
    let score = item.confidenceScore * 100;

    if (item.proofStrength === "high") {
      score += 25;
    } else if (item.proofStrength === "strong") {
      score += 15;
    }

    if (emphasis === "verification") {
      if (item.verificationStatus === "witness-verified") score += 30;
      if (item.verificationStatus === "timestamp-verified") score += 20;
    }

    if (emphasis === "chronology") {
      score += new Date(item.chronologyAt).getTime() / 10 ** 11;
    }

    if (emphasis === "stability" && item.narrativeTags.includes("stability")) {
      score += 18;
    }

    if (emphasis === "employment" && item.category === "employment") {
      score += 18;
    }

    if (emphasis === "accountability") {
      if (item.category === "legal") score += 18;
      if (item.narrativeTags.includes("responsibility")) score += 12;
    }

    if (emphasis === "change-pattern" && item.narrativeTags.includes("forward-motion")) {
      score += 18;
    }

    return { item, score };
  });

  return scored.sort((left, right) => right.score - left.score).map((entry) => entry.item);
}

function buildEvidenceSummary(
  items: FMProofEvidenceItem[],
  emphasis: FMDefenseLetterEvidenceEmphasis,
  audience: FMDefenseLetterAudience,
) {
  const ranked = rankItemsByEmphasis(items, emphasis).slice(0, 5);
  const audienceTarget =
    audience === "court"
      ? "judge-court"
      : audience === "probation-parole"
        ? "probation-parole-officer"
        : audience === "family-decision-maker"
          ? "family-member"
          : audience === "personal-credibility"
            ? "self-private"
            : audience;

  return buildAudienceEvidenceHighlights(ranked, audienceTarget, 5);
}

function buildChronologyHighlights(items: FMProofEvidenceItem[]) {
  return [...items]
    .sort(
      (left, right) =>
        new Date(left.chronologyAt).getTime() - new Date(right.chronologyAt).getTime(),
    )
    .slice(-6)
    .map((item) => `${item.chronologyLabel}: ${item.title}`);
}

function buildNarrativeTone(
  audience: FMDefenseLetterAudience,
  tone: FMDefenseLetterTone,
): NarrativeTonePreset {
  const audienceDefault = AUDIENCE_CONFIG[audience].defaultTone;
  const toneMapped = TONE_CONFIG[tone].narrativeTone;
  return tone === "professional-warm" ? audienceDefault : toneMapped;
}

function buildCurrentTrustBody(evidenceHighlights: string[], audience: FMDefenseLetterAudience) {
  const trustSentence = `Current trust is supported by ${listToSentence(
    evidenceHighlights.map((item) => item.toLowerCase()),
    "tracked progress that is still being strengthened",
  )}.`;

  switch (audience) {
    case "employer":
      return `${trustSentence} The record is strongest where it shows reliability, structure, and present work readiness.`;
    case "landlord":
      return `${trustSentence} The record is strongest where it shows structure, stability, and follow-through that matter in housing review.`;
    case "court":
    case "probation-parole":
      return `${trustSentence} The record is strongest where it shows responsibility, compliance, and sustained behavior rather than promises.`;
    case "family-decision-maker":
      return `${trustSentence} The record is strongest where it shows steadier behavior and earned trust through repetition.`;
    case "personal-credibility":
    default:
      return `${trustSentence} The record is strongest where it shows a believable pattern of change over time.`;
  }
}

export function getDefaultDefenseLetterOptions(): FMDefenseLetterOptions {
  return {
    audience: "court",
    tone: "restrained-formal",
    evidenceEmphasis: "accountability",
    dateMode: "last-90-days",
    includeAttestationBlock: true,
    includePreparedFromRecordsFooter: true,
  };
}

export function buildFMDefenseLetter(
  options: FMDefenseLetterOptions,
): FMDefenseLetterDocument {
  const recordContext = loadRecordContextData();
  const proof = buildFMProofEngineResult();
  const audienceConfig = AUDIENCE_CONFIG[options.audience];
  const direction: NarrativeDirection = "outward-facing";
  const exportType: NarrativeExportType = "print-letter";
  const filtered = filterItemsByRange(
    proof.items,
    options.dateMode,
    options.startDate,
    options.endDate,
  );
  const narrative = buildFMNarrativeDocument({
    recordContext,
    narrativeType: audienceConfig.narrativeType,
    direction,
    audience: audienceConfig.narrativeAudience,
    exportType,
    tone: buildNarrativeTone(options.audience, options.tone),
  });
  const evidenceHighlights = buildEvidenceSummary(
    filtered.items,
    options.evidenceEmphasis,
    options.audience,
  );
  const chronologyHighlights = buildChronologyHighlights(filtered.items);
  const proofSummary = proof.summary;
  const filteredVerifiedCount = filtered.items.filter(
    (item) =>
      item.verificationStatus === "timestamp-verified" ||
      item.verificationStatus === "witness-verified",
  ).length;

  const sections = [
    {
      heading: "Purpose",
      body: toSentence(
        `${audienceConfig.opening} ${TONE_CONFIG[options.tone].lead}`,
        "This letter is provided to organize tracked progress in a serious and accurate way.",
      ),
    },
    {
      heading: "Background",
      body:
        narrative.sections.find((section) => section.heading === "What happened")?.body ??
        "A direct description of what happened should be added here.",
    },
    {
      heading: "Progress And Change",
      body: toSentence(
        [
          narrative.sections.find((section) => section.heading === "What changed")?.body,
          narrative.sections.find((section) => section.heading === "What the user did")?.body,
        ]
          .filter(Boolean)
          .join(" "),
        "Progress and change are still being assembled from the saved record context.",
      ),
    },
    {
      heading: "Tracked Evidence",
      body: toSentence(
        [
          `${filtered.items.length} tracked evidence item${filtered.items.length === 1 ? "" : "s"} ${options.dateMode === "all-time" ? "are" : "were"} used for this letter across ${filtered.label.toLowerCase()}.`,
          `${filteredVerifiedCount} of those item${filteredVerifiedCount === 1 ? "" : "s"} include timestamp or witness verification.`,
          `The selected emphasis for this version is ${EMPHASIS_LABELS[options.evidenceEmphasis].toLowerCase()}.`,
          evidenceHighlights.length
            ? `Key support includes ${listToSentence(evidenceHighlights, "tracked proof still being assembled")}`
            : "",
        ]
          .filter(Boolean)
          .join(" "),
        "Tracked evidence is still being assembled for this letter.",
      ),
    },
    {
      heading: "Current Credibility",
      body: toSentence(
        [
          narrative.sections.find((section) => section.heading === "What has been sustained")?.body,
          buildCurrentTrustBody(evidenceHighlights, options.audience),
        ]
          .filter(Boolean)
          .join(" "),
        "Current credibility should be supported by more specific present-day facts and proof.",
      ),
    },
    {
      heading: "Closing",
      body: toSentence(
        `${audienceConfig.closing} ${narrative.sections.find((section) => section.heading === "Closing")?.body ?? ""}`,
        "This letter is intended as a grounded summary of tracked progress and current credibility.",
      ),
    },
  ];

  return {
    metadata: {
      ...getDefenseLetterMetadata(),
      feature: "pro-defense-letter",
      audience: options.audience,
      tone: options.tone,
      evidenceEmphasis: options.evidenceEmphasis,
      dateMode: options.dateMode,
      startDate: options.startDate,
      endDate: options.endDate,
      accessTier: "free",
      polishMode: "ai-polish-ready",
    },
    title: audienceConfig.label,
    subtitle: audienceConfig.subtitle,
    audienceLabel: audienceConfig.label,
    toneLabel: TONE_CONFIG[options.tone].label,
    emphasisLabel: EMPHASIS_LABELS[options.evidenceEmphasis],
    dateRangeLabel: filtered.label,
    summary: toSentence(
      [
        `${proofSummary.totalItems} total proof item${proofSummary.totalItems === 1 ? "" : "s"} are on record`,
        `${proofSummary.verifiedItems} verified`,
        `${proofSummary.strongItems} strong or high-strength`,
        `with this letter drawing from ${filtered.items.length} item${filtered.items.length === 1 ? "" : "s"} in scope`,
      ].join(", "),
      "This letter is built from tracked progress records and supporting proof.",
    ),
    sections,
    evidenceHighlights,
    chronologyHighlights,
    attestationBlock: options.includeAttestationBlock
      ? {
          lineOne: "Prepared by / reviewed by",
          lineTwo: "Attestation / signature",
        }
      : undefined,
    footer: options.includePreparedFromRecordsFooter
      ? "Prepared from tracked progress records, saved narrative context, and proof signals inside Felons Melon. This document is user-prepared and is not legal advice or attorney work product."
      : undefined,
    guardrails: [
      ...narrative.guardrails,
      "Do not add claims that are not supported by tracked records or saved context.",
      "Do not describe this letter as written by an attorney unless it has actually been reviewed and signed by one.",
      "Do not overstate legal standing, case status, or compliance beyond what is documented.",
    ],
  };
}
