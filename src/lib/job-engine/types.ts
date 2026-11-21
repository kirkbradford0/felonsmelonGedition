export type JobType = "full_time" | "part_time" | "contract" | "gig";

export type JobSource = "indeed" | "linkedin" | "direct" | "manual";

export type JobRiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type JobRecommendedAction =
  | "APPLY"
  | "APPLY_WITH_NOTE"
  | "REVIEW"
  | "SKIP";

export type JobStatus =
  | "SAVED"
  | "KIT_READY"
  | "APPLIED"
  | "FOLLOW_UP_DUE"
  | "INTERVIEW"
  | "OFFER"
  | "PASS";

export type RedFlag = {
  phrase: string;
  reason: string;
  severity: "low" | "medium" | "high";
};

export type ResumeProfile = {
  id?: string;
  user_id?: string;
  profile_key: "automotive" | "journalist" | "ai_tech";
  display_name: string;
  summary?: string;
  skills: string[];
  experience_bullets: string[];
  keywords: string[];
  is_default?: boolean;
};

export type NormalizedJob = {
  id?: string;
  external_id?: string;
  user_id?: string;
  title: string;
  company: string;
  location: string;
  pay_min?: number | null;
  pay_max?: number | null;
  job_type: JobType;
  source: JobSource;
  apply_url?: string | null;
  posted_at?: string | null;
  raw_description: string;
  fit_score?: number;
  risk_level?: JobRiskLevel;
  recommended_action?: JobRecommendedAction;
  resume_profile_used?: ResumeProfile["profile_key"] | null;
  red_flags?: RedFlag[];
  status?: JobStatus;
  follow_up_date?: string | null;
  notes?: string | null;
  proof_logged?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type JobScore = {
  fit_score: number;
  risk_level: JobRiskLevel;
  recommended_action: JobRecommendedAction;
  matched_profile: ResumeProfile | null;
  matched_keywords: string[];
  red_flags: RedFlag[];
};

export type FMUser = {
  id: string;
  name?: string;
};

export type ApplicationKit = {
  id?: string;
  job_id?: string;
  user_id?: string;
  resume_bullets: string[];
  cover_letter: string;
  follow_up_script: string;
  fm_notes: string;
  resume_profile: string;
  generated_at?: string;
};

export type JobProofEventType =
  | "searched"
  | "opened"
  | "kit_generated"
  | "applied"
  | "follow_up_set"
  | "follow_up_completed"
  | "exported"
  | "skipped"
  | "interview"
  | "offer";

export type JobProofEvent = {
  id: string;
  user_id: string;
  job_id?: string | null;
  event_type: JobProofEventType;
  metadata: {
    title?: string;
    company?: string;
    timestamp: string;
    [key: string]: unknown;
  };
  created_at: string;
};
