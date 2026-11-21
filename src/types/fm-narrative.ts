export type FMNarrativeAudience =
  | "self"
  | "employer"
  | "housing"
  | "court"
  | "family"
  | "probation";

export type FMNarrativeConfidence = "low" | "medium" | "high";

export type FMNarrativeRecord = {
  id: string;
  userId: string;
  audience: FMNarrativeAudience;
  createdAt: string;
  windowStart: string;
  windowEnd: string;
  title: string;
  summary: string;
  strengths: string[];
  risks: string[];
  patternNotes: string[];
  supportingProofIds: string[];
  confidence: FMNarrativeConfidence;
};
