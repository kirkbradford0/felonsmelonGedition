// SPINGO member-workflow types. Shared by API routes, client helpers, and tests.
// Nothing here imports server-only or browser-only code.

export type MemberPath = "job" | "narrative" | "both" | "undecided";

export type PreferredContactMethod = "email" | "sms" | "phone" | "none";

export type TransportationMode =
  | "own_vehicle"
  | "public_transit"
  | "rideshare"
  | "bicycle"
  | "walk"
  | "none"
  | "other";

export type NarrativeStatus = "draft" | "complete";

export type NarrativeRevisionReason =
  | "autosave"
  | "manual"
  | "generate"
  | "complete"
  | "reopen";

export type NarrativeAction = "complete" | "reopen" | "share" | "unshare";

export type ConsentEventType =
  | "active_use"
  | "data_use"
  | "employment_contact"
  | "marketing_email"
  | "narrative_sharing"
  | "terms"
  | "privacy";

export type MemberAvailability = {
  days: string[];
  times: string[];
  notes: string;
  startDate: string;
};

export type MemberProfileInput = {
  path: MemberPath;
  preferredName: string;
  preferredContactMethod: PreferredContactMethod;
  contactEmail: string;
  contactPhone: string;
  city: string;
  state: string;
  serviceArea: string;
  skills: string[];
  workInterests: string[];
  availability: MemberAvailability;
  transportation: TransportationMode | null;
  transportationNotes: string;
  employmentNarrative: string;
};

export type MemberProfileRow = {
  user_id: string;
  path: MemberPath;
  preferred_name: string | null;
  preferred_contact_method: PreferredContactMethod;
  contact_email: string | null;
  contact_phone: string | null;
  city: string | null;
  state: string | null;
  service_area: string | null;
  skills: string[];
  work_interests: string[];
  availability: MemberAvailability | Record<string, unknown>;
  transportation: TransportationMode | null;
  transportation_notes: string | null;
  employment_narrative: string | null;
  profile_complete: boolean;
  created_at: string;
  updated_at: string;
};

export type EmploymentInterestInput = {
  desiredRoles: string[];
  skills: string[];
  workInterests: string[];
  availability: MemberAvailability;
  transportation: TransportationMode | null;
  location: string;
  preferredContactMethod: PreferredContactMethod;
  note: string;
  submit: boolean;
};

export type EmploymentInterestRow = {
  id: string;
  user_id: string;
  status: "draft" | "submitted" | "withdrawn";
  desired_roles: string[];
  skills: string[];
  work_interests: string[];
  availability: MemberAvailability | Record<string, unknown>;
  transportation: TransportationMode | null;
  location: string | null;
  preferred_contact_method: PreferredContactMethod | null;
  note: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * The persisted narrative draft. Mirrors the app's existing RecordContextData
 * shape so the deterministic narrative engine can render it unchanged.
 */
export type NarrativeDraftData = {
  incidentSummary: string;
  offenseTimeframe: string;
  ageThen: string;
  ageNow: string;
  lifeContextThen: string;
  accountabilityStatement: string;
  lessonsLearned: string;
  turningPoint: string;
  whatChanged: string;
  currentStability: string;
  supportSystem: string;
  proofItems: string[];
  futureCommitment: string;
  preferredTone: string;
  audienceNotes: string;
  exportNotes: string;
  inwardReflection: string;
};

export type NarrativeSummary = {
  id: string;
  title: string;
  narrativeType: string;
  status: NarrativeStatus;
  currentRevision: number;
  isShared: boolean;
  updatedAt: string;
  createdAt: string;
  completedAt: string | null;
  generatedAt: string | null;
};

export type NarrativeRow = NarrativeSummary & {
  draftData: NarrativeDraftData;
  generatedText: string | null;
  sharedAt: string | null;
};

export type NarrativeSaveInput = {
  draftData: NarrativeDraftData;
  title?: string;
  narrativeType?: string;
  reason?: NarrativeRevisionReason;
};

export type NarrativeActionInput = {
  action: NarrativeAction;
  generatedText?: string;
  title?: string;
};

export type CommunicationPreferencesRow = {
  email_opt_in: boolean;
  employment_updates: boolean;
  narrative_updates: boolean;
  campaign_opt_in: boolean;
  unsubscribed_at: string | null;
  unsubscribe_token: string | null;
  updated_at: string;
};

export type CommunicationPreferencesInput = {
  emailOptIn: boolean;
  employmentUpdates: boolean;
  narrativeUpdates: boolean;
  campaignOptIn: boolean;
  unsubscribe: boolean;
};

export type ApiOk<T> = { ok: true } & T;
export type ApiError = { ok: false; error: string; details?: string[] };
