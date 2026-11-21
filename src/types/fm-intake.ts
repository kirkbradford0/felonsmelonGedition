export type FMIntakeCategory =
  | "employment"
  | "housing"
  | "legal"
  | "sobriety"
  | "finances"
  | "family"
  | "self-control"
  | "education"
  | "general";

export type FMIntakeUrgency = "low" | "medium" | "high";

export type FMProofOpportunity = {
  category: FMIntakeCategory;
  label: string;
  reason: string;
  evidenceHint: string;
};

export type FMIntakeResult = {
  rawInput: string;
  cleanedInput: string;
  focus: string;
  summary: string;
  categories: FMIntakeCategory[];
  urgency: FMIntakeUrgency;
  blockers: string[];
  goals: string[];
  proofOpportunities: FMProofOpportunity[];
  coreGoals: string[];
  firstAssignment: string;
  plan: string[];
  obstacles: string[];
};
