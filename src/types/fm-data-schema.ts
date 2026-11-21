export type FMUuid = string;
export type FMTimestamp = string;
export type FMDate = string;

export type FMSystemRole =
  | "user"
  | "admin"
  | "caseworker"
  | "sponsor"
  | "trusted_contact"
  | "employer_viewer"
  | "housing_viewer";

export type FMLifeLight = "green" | "yellow" | "red";

export type FMGoalStatus = "active" | "paused" | "completed" | "archived";
export type FMPlanStatus = "active" | "completed" | "archived";
export type FMOpportunityStatus =
  | "suggested"
  | "saved"
  | "applied"
  | "completed"
  | "dismissed";
export type FMProofVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";
export type FMVerificationResult = "pending" | "verified" | "failed";
export type FMStabilityTrend = "up" | "down" | "flat";
export type FMLifeFactorSeverity = "low" | "medium" | "high";
export type FMDeliveryStatus = "pending" | "sent" | "failed" | "opened";
export type FMGroupPrivacy = boolean;

export type FMUserRow = {
  id: FMUuid;
  phone: string | null;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  alias: string | null;
  secret_phrase: string | null;
  onboarding_completed: boolean;
  fm_start_date: FMDate | null;
  last_login_at: FMTimestamp | null;
  current_score: number;
  streak_count: number;
  recovery_date: FMDate | null;
  current_life_light: FMLifeLight;
  status_label: string | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMUserProfileRow = {
  id: FMUuid;
  user_id: FMUuid;
  public_name: string | null;
  public_alias: string | null;
  bio: string | null;
  gender_label: string | null;
  jail_compliance_gender_label: string | null;
  belongs_to_text: string | null;
  primary_recovery_type: string | null;
  employed_at: string | null;
  hours_per_week: number | null;
  sponsor_name: string | null;
  has_sponsor: boolean;
  worked_12_steps: boolean | null;
  public_step_work_visible: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMUserTraitRow = {
  id: FMUuid;
  user_id: FMUuid;
  readiness_level: string | null;
  recovery_stability_label: string | null;
  compliance_needs: string | null;
  housing_status: string | null;
  transportation_status: string | null;
  relationship_status: string | null;
  parent_status: string | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMBaselineAssessmentRow = {
  id: FMUuid;
  user_id: FMUuid;
  baseline_stability: number | null;
  baseline_routine: number | null;
  baseline_health: number | null;
  baseline_work_progress: number | null;
  baseline_support: number | null;
  baseline_score: number | null;
  past_sessions_saved: boolean;
  modules_completed_count: number;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMUserStabilityProfileRow = {
  id: FMUuid;
  user_id: FMUuid;
  reentry_status: string | null;
  state: string | null;
  county: string | null;
  primary_goal: string | null;
  biggest_barrier: string | null;
  reminder_preference: string | null;
  consent_progress_tracking: boolean;
  consent_partner_summary: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMStabilitySelfRatingRow = {
  id: FMUuid;
  user_id: FMUuid;
  assessment_type: "baseline" | "follow_up" | "check_in";
  housing_stability: number;
  employment_readiness: number;
  money_stability: number;
  transportation_access: number;
  recovery_support: number;
  supervision_compliance_confidence: number;
  family_social_support: number;
  stress_level: number;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMOutcomeEventRow = {
  id: FMUuid;
  user_id: FMUuid;
  event_type: string;
  source: string;
  metadata: Record<string, unknown>;
  created_at: FMTimestamp;
  event_date: FMDate;
};

export type FMUserGoalRow = {
  id: FMUuid;
  user_id: FMUuid;
  title: string;
  description: string | null;
  category: string | null;
  priority: number | null;
  target_date: FMDate | null;
  status: FMGoalStatus;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMUserBlockerRow = {
  id: FMUuid;
  user_id: FMUuid;
  blocker_type: string | null;
  severity: number | null;
  description: string | null;
  active: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMUserGroupRow = {
  id: FMUuid;
  name: string;
  group_type: string | null;
  is_public: FMGroupPrivacy;
  created_by_user_id: FMUuid | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMGroupMembershipRow = {
  id: FMUuid;
  user_id: FMUuid;
  group_id: FMUuid;
  role_label: string | null;
  joined_at: FMTimestamp;
};

export type FMDailyCheckinRow = {
  id: FMUuid;
  user_id: FMUuid;
  checkin_date: FMDate;
  mood: string | null;
  stayed_on_track: boolean | null;
  completed_sleep: boolean | null;
  completed_food: boolean | null;
  completed_hygiene: boolean | null;
  showed_up: boolean | null;
  progress_made: boolean | null;
  urges_or_triggers: string | null;
  wins_text: string | null;
  environment_notes: string | null;
  decision_notes: string | null;
  living_situation_notes: string | null;
  people_around_notes: string | null;
  score_delta: number;
  resulting_score: number | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMWeeklyCheckinRow = {
  id: FMUuid;
  user_id: FMUuid;
  week_start_date: FMDate;
  living_arrangement_status: string | null;
  who_do_you_live_with: string | null;
  who_do_you_make_decisions_with: string | null;
  why_do_you_make_these_decisions: string | null;
  major_weekly_stressors: string | null;
  support_system_update: string | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMLifeStatusRow = {
  id: FMUuid;
  user_id: FMUuid;
  current_light_status: FMLifeLight;
  status_reason: string | null;
  summary: string | null;
  updated_by_system: boolean;
  updated_at: FMTimestamp;
};

export type FMLifeFactorEventRow = {
  id: FMUuid;
  user_id: FMUuid;
  factor_type: string | null;
  severity: FMLifeFactorSeverity | null;
  title: string | null;
  notes: string | null;
  started_at: FMTimestamp | null;
  resolved_at: FMTimestamp | null;
  active: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMProofEntryRow = {
  id: FMUuid;
  user_id: FMUuid;
  daily_checkin_id: FMUuid | null;
  title: string;
  description: string | null;
  proof_type: string | null;
  timeline_when: string | null;
  timeline_what: string | null;
  timeline_how: string | null;
  positive_change_text: string | null;
  mitigation_text: string | null;
  verification_status: FMProofVerificationStatus;
  proof_date: FMDate | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMProofFileRow = {
  id: FMUuid;
  proof_entry_id: FMUuid;
  file_url: string | null;
  file_name: string | null;
  file_type: string | null;
  uploaded_at: FMTimestamp;
};

export type FMProofVerificationRow = {
  id: FMUuid;
  proof_entry_id: FMUuid;
  verification_source: string | null;
  verifier_name: string | null;
  verification_notes: string | null;
  status: FMVerificationResult;
  verified_at: FMTimestamp | null;
  created_at: FMTimestamp;
};

export type FMNarrativeProfileRow = {
  id: FMUuid;
  user_id: FMUuid;
  before_story: string | null;
  after_story: string | null;
  context_summary: string | null;
  background_story: string | null;
  current_narrative_version: string | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMNarrativePacketRow = {
  id: FMUuid;
  user_id: FMUuid;
  proof_entry_id: FMUuid | null;
  packet_type: string | null;
  title: string | null;
  narrative_text: string | null;
  generated_for_context: string | null;
  included_in_monthly_report: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMMonthlyProgressReportRow = {
  id: FMUuid;
  user_id: FMUuid;
  report_month: FMDate;
  fm_score_snapshot: number | null;
  life_light_snapshot: FMLifeLight | null;
  stability_trend: FMStabilityTrend | null;
  proof_summary_text: string | null;
  narrative_progress_summary: string | null;
  behavior_consistency_summary: string | null;
  key_life_updates: string | null;
  packet_file_url: string | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMTrustedContactRow = {
  id: FMUuid;
  user_id: FMUuid;
  name: string;
  role_label: string | null;
  relationship_type: string | null;
  email: string | null;
  phone: string | null;
  monthly_send_enabled: boolean;
  sort_order: number | null;
  active: boolean;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMTrustedContactDeliveryRow = {
  id: FMUuid;
  trusted_contact_id: FMUuid;
  monthly_progress_report_id: FMUuid;
  delivery_channel: string | null;
  delivery_status: FMDeliveryStatus;
  sent_at: FMTimestamp | null;
  opened_at: FMTimestamp | null;
  created_at: FMTimestamp;
};

export type FMActionPlanRow = {
  id: FMUuid;
  user_id: FMUuid;
  title: string;
  description: string | null;
  source_type: string | null;
  status: FMPlanStatus;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMActionItemRow = {
  id: FMUuid;
  action_plan_id: FMUuid;
  user_id: FMUuid;
  title: string;
  description: string | null;
  due_date: FMDate | null;
  completed: boolean;
  completed_at: FMTimestamp | null;
  updated_at: FMTimestamp;
  created_at: FMTimestamp;
};

export type FMOpportunityRow = {
  id: FMUuid;
  user_id: FMUuid;
  title: string;
  opportunity_type: string | null;
  description: string | null;
  source: string | null;
  eligibility_notes: string | null;
  match_score: number | null;
  status: FMOpportunityStatus;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMResourceRow = {
  id: FMUuid;
  title: string;
  name: string | null;
  resource_type: string | null;
  description: string | null;
  scored_id: FMUuid | null;
  created_at: FMTimestamp;
  updated_at: FMTimestamp;
};

export type FMScoreHistoryRow = {
  id: FMUuid;
  user_id: FMUuid;
  streak_date: FMDate;
  score_value: number;
  score_delta: number;
  reason: string | null;
  created_at: FMTimestamp;
};

export type FMChatRequestRow = {
  id: FMUuid;
  user_id: FMUuid;
  request_context: string | null;
  original_message: string | null;
  rewritten_message: string | null;
  audience_type: string | null;
  email_included: boolean;
  created_at: FMTimestamp;
};

export type FMAuditLogRow = {
  id: FMUuid;
  user_id: FMUuid | null;
  entity_type: string | null;
  entity_id: FMUuid | null;
  action_type: string | null;
  action_details: string | null;
  created_at: FMTimestamp;
};

export type FMCoachRow = {
  id: FMUuid;
  slug: string;
  display_name: string;
  intro_text: string | null;
  avatar_url: string | null;
  persona_prompt: string | null;
  is_active: boolean;
  created_at: FMTimestamp;
};

export type FMCoachSessionStatus = "active" | "archived" | "closed";

export type FMCoachSessionRow = {
  id: FMUuid;
  user_id: FMUuid;
  coach_id: FMUuid;
  status: FMCoachSessionStatus;
  started_at: FMTimestamp;
  updated_at: FMTimestamp;
  last_message_preview: string | null;
  metadata: Record<string, unknown>;
};

export type FMCoachMessageSenderType = "user" | "coach" | "system";

export type FMCoachMessageRow = {
  id: FMUuid;
  session_id: FMUuid;
  sender_type: FMCoachMessageSenderType;
  sender_id: string | null;
  message_text: string;
  message_type: string;
  animation_mode: string;
  render_speed_ms: number;
  sequence_order: number;
  metadata: Record<string, unknown>;
  created_at: FMTimestamp;
};
