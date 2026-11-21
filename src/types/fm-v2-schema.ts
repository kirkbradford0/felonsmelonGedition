export type FMV2ModuleStatus = "unstarted" | "incomplete" | "complete";

export type FMV2ReminderLevel = "light" | "medium" | "full" | "custom";

export type FMV2ScoreStatus = "green" | "yellow" | "red";

export type PitchDeckSlideType = "text" | "metric" | "quote" | "image";

export type UserIntakeRow = {
  id: string;
  user_id: string;
  q_responses: Record<string, string | string[]>;
  top_3_goals: string[];
  top_3_obstacles: string[];
  day_plan: Record<string, unknown> | null;
  gate_a_complete: boolean;
  gate_b_complete: boolean;
  gate_c_complete: boolean;
  created_at: string;
  updated_at: string;
};

export type UserPlanRow = {
  id: string;
  user_id: string;
  plan_data: Record<string, unknown>;
  generated_at: string;
  approved_by_user: boolean;
};

export type UserModuleRow = {
  id: string;
  user_id: string;
  module_id: string;
  module_name: string;
  status: FMV2ModuleStatus;
  completed_at: string | null;
};

export type PitchDeckSlide = {
  id: string;
  slide_order: number;
  slide_title: string;
  slide_content: string;
  slide_type: PitchDeckSlideType;
  is_active: boolean;
  updated_at: string;
};

export type FMV2OnboardingStatus = {
  consentGranted: boolean;
  nikolaComplete: boolean;
  sparkySessionComplete: boolean;
  substanceQuarantineComplete: boolean;
  gateAComplete: boolean;
  gateBComplete: boolean;
  gateCComplete: boolean;
  reminderLevel?: FMV2ReminderLevel | null;
  onboardingComplete: boolean;
  canAccessModules: boolean;
  nextGatePath: string;
};