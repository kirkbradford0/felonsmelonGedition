export type HyperJobsStatus =
  | "queued"
  | "applied"
  | "viewed"
  | "interview"
  | "offer"
  | "rejected";

export type HyperJobsRecommendation = "auto-apply" | "review" | "skip";

export interface HyperJobsApplication {
  id: string;
  fm_user_id: string;
  job_title: string;
  company: string;
  job_url: string | null;
  job_description: string;
  fit_score: number;
  recommendation: HyperJobsRecommendation;
  status: HyperJobsStatus;
  tailored_resume: string | null;
  cover_letter: string | null;
  ats_keywords: string[];
  match_reasons: string[];
  gap_reasons: string[];
  record_friendly: boolean;
  remote: boolean;
  salary_floor: number | null;
  record_statement_used: boolean;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
  follow_up_sent: boolean;
  notes: string | null;
}

export interface ScoreResult {
  score: number;
  match_reasons: string[];
  gap_reasons: string[];
  record_friendly: boolean;
  remote_confirmed: boolean;
  salary_detected: number | null;
  recommendation: HyperJobsRecommendation;
}

export interface TailorResult {
  tailored_resume: string;
  cover_letter: string;
  ats_keywords: string[];
  record_statement_used: boolean;
}

export interface MasterResume {
  full_text: string;
  name: string;
  email: string;
  phone: string;
  summary: string;
  skills: string[];
  experience: string[];
  record_statement_direct: string;
  record_statement_framed: string;
}
