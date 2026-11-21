export type RecoveryVaultPrivacyMode = "private" | "community" | "mentor";

export type RecoveryVaultMembershipTier = "free" | "premium" | "group";

export type WorksheetCategory =
  | "anxiety"
  | "reentry"
  | "regulation"
  | "accountability"
  | "identity";

export interface RecoveryWorksheet {
  id: string;
  title: string;
  category: WorksheetCategory;
  priceCents: number;
  packId: string;
  printMinutes: number;
  summary: string;
  prompts: string[];
  tags: string[];
}

export interface WorksheetPack {
  id: string;
  title: string;
  priceCents: number;
  worksheetIds: string[];
  summary: string;
}

export interface RecoveryLesson {
  id: string;
  title: string;
  runtimeMinutes: number;
  summary: string;
  prompts: string[];
  worksheetIds: string[];
}

export interface RecoveryModule {
  id: string;
  title: string;
  track: WorksheetCategory;
  summary: string;
  milestone: string;
  lessons: RecoveryLesson[];
}

export interface ProcessGroupRoom {
  id: string;
  title: string;
  summary: string;
  focusTopics: string[];
  weeklyDay: number;
  weeklyHourUtc: number;
  worksheetIds: string[];
}

export type FacilitatorStage =
  | "opening_checkin"
  | "guided_discussion"
  | "worksheet_integration"
  | "weekly_challenge"
  | "closing_reflection";

export interface ProcessFacilitatorResponse {
  stage: FacilitatorStage;
  roomId: string;
  guidance: string;
  reflectionPrompt: string;
  regulationMove: string;
  worksheetRecommendations: string[];
  challenge: string;
}

export interface RecoveryVaultProfile {
  user_id: string;
  display_name: string | null;
  onboarding_goal: string | null;
  privacy_mode: RecoveryVaultPrivacyMode;
  membership_tier: RecoveryVaultMembershipTier;
  created_at: string;
  updated_at: string;
}

export interface RecoveryVaultDashboardData {
  profile: RecoveryVaultProfile | null;
  worksheetCompletions: number;
  bookmarkedWorksheets: number;
  moduleCompletions: number;
  upcomingGroups: number;
  recentCheckins: number;
  reflectionsSaved: number;
  streakDays: number;
  recommendedNext: string[];
}
