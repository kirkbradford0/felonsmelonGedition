export type FMProofDomain =
  | "work"
  | "money"
  | "housing"
  | "legal"
  | "health"
  | "support"
  | "recovery"
  | "daily_life";

export type FMProofEventType =
  | "check_in"
  | "task_completed"
  | "application_submitted"
  | "appointment_attended"
  | "document_uploaded"
  | "support_contact"
  | "compliance_step"
  | "setback_logged"
  | "restart_logged"
  | "reflection_saved";

export type FMProofStrength = "low" | "medium" | "high";

export type FMProofSource = "user" | "system" | "coach" | "document";

export type FMProofEvent = {
  id: string;
  userId: string;
  createdAt: string;
  domain: FMProofDomain;
  type: FMProofEventType;
  title: string;
  description?: string;
  strength: FMProofStrength;
  verified: boolean;
  tags: string[];
  environmentTags: string[];
  source: FMProofSource;
  linkedNarrativeIds?: string[];
};
