import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import type { RecoveryVaultDashboardData, RecoveryVaultProfile } from "../../../../lib/recovery-vault/types";

export const runtime = "nodejs";

function computeDayStreak(isoDates: string[]) {
  if (!isoDates.length) {
    return 0;
  }

  const uniqueDays = [...new Set(isoDates.map((iso) => iso.slice(0, 10)))].sort(
    (a, b) => (a > b ? -1 : 1),
  );
  const today = new Date().toISOString().slice(0, 10);

  let expected = today;
  let streak = 0;

  for (const day of uniqueDays) {
    if (day !== expected) {
      break;
    }

    streak += 1;
    const next = new Date(`${expected}T00:00:00.000Z`);
    next.setUTCDate(next.getUTCDate() - 1);
    expected = next.toISOString().slice(0, 10);
  }

  return streak;
}

function buildRecommendations(data: {
  worksheetCompletions: number;
  moduleCompletions: number;
  upcomingGroups: number;
  streakDays: number;
  profile: RecoveryVaultProfile | null;
}) {
  const recommendations: string[] = [];

  if (!data.profile?.onboarding_goal) {
    recommendations.push("Complete your Recovery Vault onboarding goal.");
  }
  if (data.worksheetCompletions < 3) {
    recommendations.push("Finish your first 3 worksheet reflections.");
  }
  if (data.moduleCompletions < 2) {
    recommendations.push("Complete one lesson in Anxiety Reset or Reentry Translation.");
  }
  if (data.upcomingGroups < 1) {
    recommendations.push("Join one weekly AI process group room.");
  }
  if (data.streakDays < 3) {
    recommendations.push("Build a 3-day structure streak with one daily completion.");
  }

  return recommendations.slice(0, 4);
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  try {
    const [profileResult, worksheetDrafts, worksheetEvents, moduleProgress, memberships, checkins, reflections] =
      await Promise.all([
        auth.client
          .from("recovery_vault_profiles")
          .select("*")
          .eq("user_id", auth.userId)
          .maybeSingle(),
        auth.client
          .from("recovery_vault_worksheet_drafts")
          .select("id,status")
          .eq("user_id", auth.userId),
        auth.client
          .from("recovery_vault_worksheet_events")
          .select("worksheet_id,event_type")
          .eq("user_id", auth.userId),
        auth.client
          .from("recovery_vault_module_progress")
          .select("id,status,updated_at")
          .eq("user_id", auth.userId),
        auth.client
          .from("recovery_vault_group_memberships")
          .select("id,status")
          .eq("user_id", auth.userId)
          .eq("status", "active"),
        auth.client
          .from("recovery_vault_group_checkins")
          .select("id,created_at")
          .eq("user_id", auth.userId)
          .gte("created_at", new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()),
        auth.client
          .from("recovery_vault_reflections")
          .select("id")
          .eq("user_id", auth.userId),
      ]);

    if (
      profileResult.error ||
      worksheetDrafts.error ||
      worksheetEvents.error ||
      moduleProgress.error ||
      memberships.error ||
      checkins.error ||
      reflections.error
    ) {
      throw new Error("Could not load Recovery Vault dashboard.");
    }

    const completedWorksheets = (worksheetDrafts.data ?? []).filter((item) => item.status === "completed").length;
    const bookmarkedWorksheets = new Set(
      (worksheetEvents.data ?? [])
        .filter((item) => item.event_type === "bookmark" || item.event_type === "favorite")
        .map((item) => item.worksheet_id),
    ).size;
    const completedModules = (moduleProgress.data ?? []).filter((item) => item.status === "completed").length;
    const streakDays = computeDayStreak(
      (moduleProgress.data ?? [])
        .filter((item) => item.status === "completed")
        .map((item) => item.updated_at),
    );

    const profile = (profileResult.data ?? null) as RecoveryVaultProfile | null;
    const response: RecoveryVaultDashboardData = {
      profile,
      worksheetCompletions: completedWorksheets,
      bookmarkedWorksheets,
      moduleCompletions: completedModules,
      upcomingGroups: (memberships.data ?? []).length,
      recentCheckins: (checkins.data ?? []).length,
      reflectionsSaved: (reflections.data ?? []).length,
      streakDays,
      recommendedNext: buildRecommendations({
        worksheetCompletions: completedWorksheets,
        moduleCompletions: completedModules,
        upcomingGroups: (memberships.data ?? []).length,
        streakDays,
        profile,
      }),
    };

    return NextResponse.json({ ok: true, dashboard: response });
  } catch (issue) {
    return NextResponse.json(
      { ok: false, error: issue instanceof Error ? issue.message : "Could not load Recovery Vault dashboard." },
      { status: 500 },
    );
  }
}
