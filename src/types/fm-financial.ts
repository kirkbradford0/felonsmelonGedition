export type FMDebtSituationLevel =
  | "none"
  | "manageable"
  | "regular_stress"
  | "overwhelming"
  | "unsure";

export type FMDebtRange =
  | "under_1000"
  | "1000_5000"
  | "5000_10000"
  | "10000_25000"
  | "25000_plus"
  | "prefer_not_to_say";

export type FMDebtType =
  | "credit_cards"
  | "medical"
  | "court_fines_fees"
  | "child_support"
  | "car_loan"
  | "personal_loans"
  | "collections"
  | "housing_utilities"
  | "other";

export type FMDebtPressureLevel = "low" | "medium" | "high" | "severe";

export type FMDebtImpactArea =
  | "housing"
  | "transportation"
  | "employment"
  | "family"
  | "credit_applications"
  | "daily_bills"
  | "stress_peace_of_mind"
  | "other";

export interface FMDebtUsagePermissions {
  useInPlan: boolean;
  useInNarrative: boolean;
  useInProof: boolean;
  privatePlanningOnly: boolean;
}

export interface FMDebtSituationInput {
  situationLevel: FMDebtSituationLevel;
  debtRange: FMDebtRange;
  debtTypes: FMDebtType[];
  debtTypeOtherText?: string | null;
  monthlyPressure: FMDebtPressureLevel;
  impactAreas: FMDebtImpactArea[];
  impactAreaOtherText?: string | null;
  hardestPart?: string | null;
  storyContext?: string | null;
  currentEffort?: string | null;
  progress90Days?: string | null;
  permissions: FMDebtUsagePermissions;
}

export interface FMDebtSituationRecord extends FMDebtSituationInput {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface FMFinancialLearningModule {
  id: string;
  title: string;
  summary: string;
  body: string[];
  example: string;
  actionStep: string;
}

export interface FMDebtContextForOutputs {
  planningSummary: string | null;
  narrativeSummary: string | null;
  proofSummary: string | null;
}

export type DebtApiSuccess = {
  ok: true;
  debtProfile: FMDebtSituationRecord | null;
};

export type DebtApiError = {
  ok: false;
  error: string;
};

export type DebtApiResponse = DebtApiSuccess | DebtApiError;
