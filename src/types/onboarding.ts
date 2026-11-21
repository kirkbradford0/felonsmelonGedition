import type { FMLaneMode } from "../lib/fm-lane";

export type UserOnboardingRow = {
  user_id: string;
  consent_complete: boolean;
  profile_questions_completed: number;
  onboarding_complete: boolean;
  lane_mode: FMLaneMode | null;
  lane_selected: boolean;
  lane_selected_at?: string | null;
  updated_at?: string;
};

export type OnboardingStatusResponse = {
  ok: true;
  onboarding: UserOnboardingRow;
};

export type OnboardingErrorResponse = {
  ok: false;
  error: string;
};

export type OnboardingLaneRequest = {
  laneMode: FMLaneMode;
};

export type OnboardingLaneStatusResponse = {
  ok: true;
  laneMode: FMLaneMode | null;
  laneSelected: boolean;
  laneSelectedAt: string | null;
};

export type OnboardingLaneResponse = {
  ok: true;
  laneMode: FMLaneMode;
  laneSelectedAt: string;
};
