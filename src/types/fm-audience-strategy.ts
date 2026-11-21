import type {
  FMProofAudienceTarget,
  FMProofCategory,
  FMProofNarrativeTag,
  FMProofVerificationStatus,
} from "./fm-proof-engine";
import type {
  NarrativeAudience,
  NarrativeTonePreset,
} from "./record-context";

export type FMAudienceTarget = FMProofAudienceTarget;

export type FMProofEmphasisTag =
  | "verified"
  | "recent"
  | "consistency"
  | "change-pattern"
  | "forward-motion";

export type FMAudienceSectionId =
  | "purpose"
  | "background"
  | "what-happened"
  | "what-changed"
  | "what-the-user-did"
  | "tracked-evidence"
  | "what-has-been-sustained"
  | "what-can-now-be-trusted"
  | "current-credibility"
  | "closing";

export type FMAudienceStrategy = {
  id: FMProofAudienceTarget;
  label: string;
  signalsMatterMost: string[];
  avoid: string[];
  toneAdjustments: string[];
  sectionOrder: FMAudienceSectionId[];
  strongestEvidencePriorities: Array<FMProofCategory | FMProofEmphasisTag>;
  preferredNarrativeAudience: NarrativeAudience;
  preferredTone: NarrativeTonePreset;
  proofCategoryPriority: FMProofCategory[];
  preferredVerificationStatuses: FMProofVerificationStatus[];
  preferredNarrativeTags: FMProofNarrativeTag[];
};
