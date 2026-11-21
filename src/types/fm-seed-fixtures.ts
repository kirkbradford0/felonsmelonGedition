import type {
  FMIntakeCategory,
  FMIntakeResult,
  FMProofOpportunity,
} from "./fm-intake";
import type {
  FMProofAudienceTarget,
  FMProofCategory,
  FMProofEvidenceItem,
  FMProofStrength,
  FMProofVerificationStatus,
} from "./fm-proof-engine";
import type { NarrativeAudience, RecordContextData } from "./record-context";

export type FMSeedUserId =
  | "recently-released-unstable"
  | "employed-but-ashamed"
  | "consistent-recovery-effort"
  | "trying-to-get-housing"
  | "trying-to-rebuild-family-trust"
  | "trying-to-date-honestly"
  | "trying-to-get-better-job"
  | "strong-progress-sparse-documentation";

export type FMSeedActivityRecord = {
  id: string;
  occurredAt: string;
  title: string;
  detail: string;
  category: FMProofCategory;
  sourceLabel: "user" | "system" | "verification" | "document";
  verificationStatus: FMProofVerificationStatus;
  proofStrength: FMProofStrength;
  relatedGoal?: string;
  relatedAction?: string;
};

export type FMSeedMilestone = {
  id: string;
  achievedAt: string;
  title: string;
  detail: string;
  category: FMProofCategory;
  strength: FMProofStrength;
};

export type FMSeedReflectionNote = {
  id: string;
  createdAt: string;
  tone: "guarded" | "plainspoken" | "hopeful" | "emotional" | "firm-accountable";
  audienceSafe: boolean;
  text: string;
};

export type FMSeedAudienceRelevance = {
  audience: FMProofAudienceTarget;
  whyItMatters: string;
  strongestCategories: FMProofCategory[];
  caution: string;
};

export type FMSeedFixture = {
  id: FMSeedUserId;
  displayName: string;
  shortSummary: string;
  primaryCategories: FMIntakeCategory[];
  urgency: "low" | "medium" | "high";
  blockers: string[];
  goals: string[];
  proofOpportunities: FMProofOpportunity[];
  intake: FMIntakeResult;
  activityRecords: FMSeedActivityRecord[];
  evidenceItems: FMProofEvidenceItem[];
  milestoneHistory: FMSeedMilestone[];
  reflectiveNotes: FMSeedReflectionNote[];
  audienceRelevance: FMSeedAudienceRelevance[];
  suggestedNarrativeAudiences: NarrativeAudience[];
  narrativeContext: RecordContextData;
};
