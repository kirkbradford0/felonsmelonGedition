"use client";

import { trackOutcomeEvent } from "./fm-event-breadcrumbs";
import { getStoredAuthUserId } from "./fm-user-scope";
import { getSupabaseUserId } from "./supabase";

type ResetQuizCompletedInput = {
  primaryGoal?: string | null;
  biggestBarrier?: string | null;
  reentryStatus?: string | null;
};

type SevenDayPlanGeneratedInput = {
  planId?: string | null;
  primaryGoal?: string | null;
  planLength?: number | null;
};

type DailyMoveCompletedInput = {
  actionIndex?: number;
  assignmentId?: string;
  planId?: string | null;
};

async function getOutcomeUserId() {
  const storedUserId = getStoredAuthUserId();

  if (storedUserId) {
    return storedUserId;
  }

  try {
    return (await getSupabaseUserId()) ?? "draft-local";
  } catch {
    return "draft-local";
  }
}

export async function trackResetQuizCompleted(input: ResetQuizCompletedInput) {
  const userId = await getOutcomeUserId();

  return trackOutcomeEvent(userId, "reset_quiz_completed", {
    source: "reset_flow",
    primaryGoal: input.primaryGoal ?? null,
    biggestBarrier: input.biggestBarrier ?? null,
    reentryStatus: input.reentryStatus ?? null,
  });
}

export async function trackSevenDayPlanGenerated(
  input: SevenDayPlanGeneratedInput,
) {
  const userId = await getOutcomeUserId();

  return trackOutcomeEvent(userId, "seven_day_plan_generated", {
    source: "reset_flow",
    planId: input.planId ?? null,
    primaryGoal: input.primaryGoal ?? null,
    planLength: input.planLength ?? null,
  });
}

export async function trackTodayOneMoveCompleted(
  input: DailyMoveCompletedInput = {},
) {
  const userId = await getOutcomeUserId();

  return trackOutcomeEvent(userId, "daily_move_completed", {
    source: "today_one_move",
    actionIndex: input.actionIndex ?? null,
    assignmentId: input.assignmentId ?? null,
    planId: input.planId ?? null,
  });
}
