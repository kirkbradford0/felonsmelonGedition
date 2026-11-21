"use client";

import type { PlanStatus } from "./fmkb-subscription";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
} from "../types/record-context";

export type FMPlanFeature =
  | "basic-tracking"
  | "basic-proof-export"
  | "limited-narrative-generation"
  | "multiple-proof-variants"
  | "multiple-narrative-variants"
  | "premium-formatting"
  | "expanded-date-ranges"
  | "advanced-audience-targeting"
  | "narrative-polish-controls"
  | "premium-packet-builder"
  | "premium-defense-letter";

type FMPlanCapabilitySet = {
  features: FMPlanFeature[];
  allowedNarrativeExportTypes: NarrativeExportType[];
  canCustomizeNarrativeAudience: boolean;
  canUsePremiumPacketBuilder: boolean;
  canUseExpandedDateRanges: boolean;
};

const FREE_CAPABILITIES: FMPlanCapabilitySet = {
  features: ["basic-tracking", "basic-proof-export"],
  allowedNarrativeExportTypes: ["text-only", "one-page-summary"],
  canCustomizeNarrativeAudience: false,
  canUsePremiumPacketBuilder: false,
  canUseExpandedDateRanges: false,
};

const PRO_CAPABILITIES: FMPlanCapabilitySet = {
  features: [
    "basic-tracking",
    "basic-proof-export",
    "limited-narrative-generation",
    "multiple-proof-variants",
    "multiple-narrative-variants",
    "premium-formatting",
    "expanded-date-ranges",
    "advanced-audience-targeting",
    "narrative-polish-controls",
    "premium-packet-builder",
    "premium-defense-letter",
  ],
  allowedNarrativeExportTypes: [
    "print-letter",
    "email-ready",
    "text-only",
    "packet-addendum",
    "one-page-summary",
    "pdf-ready",
  ],
  canCustomizeNarrativeAudience: true,
  canUsePremiumPacketBuilder: true,
  canUseExpandedDateRanges: true,
};

const FEATURE_COPY: Record<
  FMPlanFeature,
  { label: string; description: string; shortUpsell: string }
> = {
  "basic-tracking": {
    label: "Basic tracking",
    description: "Track goals, actions, and current progress with the core FM utility layer.",
    shortUpsell: "Included on every plan.",
  },
  "basic-proof-export": {
    label: "Basic proof export",
    description: "Generate a simple proof view from tracked records.",
    shortUpsell: "Included on every plan.",
  },
  "limited-narrative-generation": {
    label: "Narrative generation",
    description: "Create an inward or outward-facing narrative from the same saved proof data.",
    shortUpsell: "Start FM+ for narrative generation.",
  },
  "multiple-proof-variants": {
    label: "Multiple proof variants",
    description: "Unlock employment, housing, recovery, formal, and growth-focused proof document variants.",
    shortUpsell: "Start FM+ for multiple proof variants.",
  },
  "multiple-narrative-variants": {
    label: "Multiple narrative variants",
    description: "Unlock the full library of narrative types built from the same proof-backed data.",
    shortUpsell: "Start FM+ for multiple narrative variants.",
  },
  "premium-formatting": {
    label: "Premium formatting",
    description: "Unlock print-letter, packet-addendum, PDF-ready, and more polished export formats.",
    shortUpsell: "Start FM+ for premium formatting and export styles.",
  },
  "expanded-date-ranges": {
    label: "Expanded date ranges",
    description: "Unlock broader and custom date-range controls for higher-stakes documents.",
    shortUpsell: "Start FM+ for expanded date ranges.",
  },
  "advanced-audience-targeting": {
    label: "Advanced audience targeting",
    description: "Tune outputs for specific review audiences instead of sticking to the default framing.",
    shortUpsell: "Start FM+ for advanced audience targeting.",
  },
  "narrative-polish-controls": {
    label: "Narrative polish controls",
    description: "Use stronger structure, audience-specific framing, and premium narrative controls.",
    shortUpsell: "Start FM+ for stronger narrative controls.",
  },
  "premium-packet-builder": {
    label: "Full packet unlock",
    description:
      "Assemble polished support packets for jobs, housing, mitigation, or review contexts.",
    shortUpsell: "Unlock the full packet with one purchase.",
  },
  "premium-defense-letter": {
    label: "Defense-style letter builder",
    description: "Create a formal proof-backed letter for court-adjacent and credibility repair situations.",
    shortUpsell: "Start FM+ for the defense-style letter builder.",
  },
};

export function getFMPlanCapabilities(planStatus: PlanStatus) {
  return planStatus === "pro" ? PRO_CAPABILITIES : FREE_CAPABILITIES;
}

export function hasFMPlanFeature(planStatus: PlanStatus, feature: FMPlanFeature) {
  return getFMPlanCapabilities(planStatus).features.includes(feature);
}

export function getFMFeatureCopy(feature: FMPlanFeature) {
  return FEATURE_COPY[feature];
}

export function getAllowedNarrativeExportTypes(planStatus: PlanStatus) {
  return getFMPlanCapabilities(planStatus).allowedNarrativeExportTypes;
}

export function canCustomizeNarrativeAudience(planStatus: PlanStatus) {
  return getFMPlanCapabilities(planStatus).canCustomizeNarrativeAudience;
}

export function canUsePremiumPacketBuilder(planStatus: PlanStatus) {
  return getFMPlanCapabilities(planStatus).canUsePremiumPacketBuilder;
}

export function canUseExpandedDateRanges(planStatus: PlanStatus) {
  return getFMPlanCapabilities(planStatus).canUseExpandedDateRanges;
}

export function getDefaultAudienceForPlan(
  planStatus: PlanStatus,
  direction: NarrativeDirection,
  currentAudience: NarrativeAudience,
) {
  if (direction === "inward-facing") {
    return "inward-facing";
  }

  if (canCustomizeNarrativeAudience(planStatus)) {
    return currentAudience;
  }

  return currentAudience === "inward-facing" ? "employer" : currentAudience;
}
