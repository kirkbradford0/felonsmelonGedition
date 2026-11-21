import type { FMGenerationMetadata } from "../lib/fm-generation-metadata";
import type { VerificationHookStatus } from "./fmkb-verification";

export type FMProofCategory =
  | "employment"
  | "housing"
  | "legal"
  | "sobriety"
  | "finances"
  | "family"
  | "education"
  | "stability"
  | "responsibility"
  | "accomplishment"
  | "documents"
  | "general";

export type FMProofNarrativeTag =
  | FMProofCategory
  | "change-pattern"
  | "consistency"
  | "current-truth"
  | "emerging-proof"
  | "employment-ready"
  | "forward-motion";

export type FMProofVerificationStatus =
  | "self-logged"
  | "timestamp-verified"
  | "witness-verified"
  | "documented"
  | "unverified";

export type FMProofStrength = "emerging" | "moderate" | "strong" | "high";

export type FMProofAudience =
  | "employer"
  | "landlord"
  | "court"
  | "family"
  | "caseworker"
  | "general-review";

export type FMProofAudienceTarget =
  | "employer"
  | "landlord"
  | "judge-court"
  | "probation-parole-officer"
  | "family-member"
  | "romantic-partner"
  | "self-private";

export type FMProofScoreBreakdown = {
  recency: number;
  consistency: number;
  verification: number;
  audienceRelevance: number;
  accomplishmentWeight: number;
  specificity: number;
  chronologySupport: number;
  repeatedFollowThrough: number;
};

export type FMProofScoreModel = {
  overall: number;
  explanation: string;
  breakdown: FMProofScoreBreakdown;
  audienceScores: Record<FMProofAudienceTarget, number>;
  strongestReasons: string[];
};

export type FMProofVerificationHooks = {
  statusLabel: string;
  detailLabels: string[];
  manualReviewStatus: VerificationHookStatus;
  timestampStatus: VerificationHookStatus;
  attachmentStatus: VerificationHookStatus;
  attendanceStatus: VerificationHookStatus;
  signedAcknowledgmentStatus: VerificationHookStatus;
  locationTimeStatus: VerificationHookStatus;
  attachmentCount: number;
};

export type FMProofOutputType =
  | "compact-summary"
  | "monthly-proof-report"
  | "employment-packet"
  | "housing-packet"
  | "recovery-effort-packet"
  | "defense-attorney-style-formal-packet"
  | "personal-growth-packet";

export type FMProofAccessTier = "free" | "pro";

export type FMProofEvidenceItem = {
  id: string;
  title: string;
  summary: string;
  category: FMProofCategory;
  sourceLabel: "user" | "system" | "verification" | "document";
  verificationStatus: FMProofVerificationStatus;
  proofStrength: FMProofStrength;
  confidenceScore: number;
  audienceFit: FMProofAudience[];
  narrativeTags: FMProofNarrativeTag[];
  chronologyAt: string;
  chronologyLabel: string;
  relatedGoal?: string;
  relatedAction?: string;
  supportingLabel?: string;
  proofScore?: FMProofScoreModel;
  verificationHooks?: FMProofVerificationHooks;
};

export type FMProofSignal = {
  label: string;
  reason: string;
  strength: FMProofStrength;
  itemIds: string[];
};

export type FMProofChronologyEntry = {
  id: string;
  date: string;
  label: string;
  category: FMProofCategory;
  proofStrength: FMProofStrength;
};

export type FMProofDocument = {
  type: FMProofOutputType;
  accessTier: FMProofAccessTier;
  title: string;
  subtitle: string;
  dateRangeLabel?: string;
  summary: string;
    highlights: string[];
    highlightExplanations?: Array<{
      label: string;
      score: number;
      explanation: string;
      verificationLabel?: string;
      verificationDetails?: string[];
    }>;
  chronology: FMProofChronologyEntry[];
  emphasis: string[];
  sections: Array<{
    heading: string;
    body: string;
  }>;
};

export type FMProofEngineResult = {
  metadata: FMGenerationMetadata;
  items: FMProofEvidenceItem[];
  strongSignals: FMProofSignal[];
  chronology: FMProofChronologyEntry[];
  categories: FMProofCategory[];
  summary: {
    totalItems: number;
    verifiedItems: number;
    strongItems: number;
    topCategories: FMProofCategory[];
  };
  outputs: Record<FMProofOutputType, FMProofDocument>;
};
