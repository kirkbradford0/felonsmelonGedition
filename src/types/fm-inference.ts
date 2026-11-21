export type FMRecommendedRoute =
  | "coach"
  | "plan"
  | "support-packet"
  | "employment"
  | "partners"
  | "goals"
  | "crisis"
  | "proof";

export type FMActionUrgency = "low" | "medium" | "high";

export type FMInferenceEscalationKind = "none" | "coach-review" | "crisis";

export type FMDomainPrimary =
  | "work"
  | "housing"
  | "legal"
  | "money"
  | "recovery"
  | "relationships"
  | "health"
  | "general";

export type FMResponseMode =
  | "triage"
  | "proof_packet"
  | "low_trust"
  | "micro_step"
  | "momentum_capture"
  | "standard_coaching";

export type FMInferenceInput = {
  latestMessage: string;
  recentCheckIns?: string[];
  activeGoals?: string[];
  employmentState?: string;
  housingState?: string;
  legalState?: string;
  financialPressure?: string;
  relationshipSupportState?: string;
  completedActions?: string[];
  missedActions?: string[];
  priorInferredTokens?: string[];
};

export type FMNextBestAction = {
  label: string;
  description: string;
  urgency: FMActionUrgency;
};

export type FMProofSuggestion = {
  type: string;
  reason: string;
};

export type FMInferenceEscalation = {
  kind: FMInferenceEscalationKind;
  reason: string;
};

export type FMSocialState = {
  defensiveness: number;
  overwhelm: number;
  shame: number;
  urgency: number;
  trust: number;
  proofNeed: number;
  activation: number;
  engagement: number;
};

export type FMInferenceResult = {
  domainPrimary: FMDomainPrimary;
  domainSecondary: FMDomainPrimary[];
  socialState: FMSocialState;
  mode: FMResponseMode;
  primaryIntent: string;
  secondaryIntents: string[];
  stabilityLevel: number;
  riskLevel: number;
  momentum: number;
  confidence: number;
  blockers: string[];
  strengths: string[];
  needs: string[];
  opportunities: string[];
  stateTokens: string[];
  actionTokens: string[];
  proofTokens: string[];
  recommendedRoute: FMRecommendedRoute;
  nextBestAction: FMNextBestAction;
  proofSuggestion?: FMProofSuggestion;
  escalation?: FMInferenceEscalation;
};

export type FMTokenReconciliation = {
  persistent: string[];
  added: string[];
  resolved: string[];
  conflicting: string[];
};
