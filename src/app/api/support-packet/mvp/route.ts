import { NextResponse } from "next/server";
import { getApiAuthErrorMessage, getAuthenticatedApiContext } from "../../../../lib/api-auth";
import { calculateCleanCheckinStreak, calculateFMScore, type FMScoreSession } from "../../../../lib/fmScore";
import type {
  BudgetEntryType,
  MVPErrorResponse,
  MVPSupportPacketPreview,
  MVPSupportPacketResponse,
} from "../../../../types/mvp";

export const runtime = "nodejs";

type CheckinRow = {
  session_date: string;
  atom_scores: Record<string, unknown>;
  corrupted_state: boolean;
  created_at: string;
  note: string | null;
};

function toScoreSessions(rows: CheckinRow[]) {
  return rows.map(
    (row) =>
      ({
        session_date: row.session_date,
        atom_scores: row.atom_scores,
        corrupted_state: row.corrupted_state,
        created_at: row.created_at,
        note: row.note,
      }) satisfies FMScoreSession,
  );
}

function sumByType(rows: Array<{ entry_type: BudgetEntryType; amount: unknown }>, type: BudgetEntryType) {
  return rows
    .filter((row) => row.entry_type === type)
    .reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const [onboardingResult, checkinsResult, goalsResult, budgetResult, cbiResult] = await Promise.all([
    auth.client
      .from("user_onboarding")
      .select("lane_mode")
      .eq("user_id", auth.userId)
      .maybeSingle(),
    auth.client
      .from("checkin_sessions")
      .select("session_date,atom_scores,corrupted_state,created_at,note")
      .eq("user_id", auth.userId)
      .order("session_date", { ascending: true }),
    auth.client
      .from("user_goals")
      .select("status")
      .eq("user_id", auth.userId),
    auth.client
      .from("fm_budget_entries")
      .select("entry_type,amount")
      .eq("user_id", auth.userId),
    auth.client
      .from("fm_cbi_exercises")
      .select("reframe_text,created_at")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false }),
  ]);

  if (onboardingResult.error || checkinsResult.error || goalsResult.error || budgetResult.error || cbiResult.error) {
    return NextResponse.json<MVPErrorResponse>(
      { ok: false, error: "Could not build support packet preview." },
      { status: 500 },
    );
  }

  const scoreSessions = toScoreSessions((checkinsResult.data ?? []) as CheckinRow[]);
  const score = calculateFMScore({ sessions: scoreSessions });
  const streakDays = calculateCleanCheckinStreak(scoreSessions);
  const goals = (goalsResult.data ?? []) as Array<{ status: string }>;
  const activeGoals = goals.filter((goal) => goal.status !== "archived");
  const completedGoals = activeGoals.filter((goal) => goal.status === "completed").length;

  const budgetRows = (budgetResult.data ?? []) as Array<{ entry_type: BudgetEntryType; amount: unknown }>;
  const income = sumByType(budgetRows, "income");
  const bills = sumByType(budgetRows, "bill");
  const expenses = sumByType(budgetRows, "expense");
  const savings = sumByType(budgetRows, "savings");
  const cbiRows = (cbiResult.data ?? []) as Array<{ reframe_text: string; created_at: string }>;

  const preview: MVPSupportPacketPreview = {
    generatedAt: new Date().toISOString(),
    laneMode: onboardingResult.data?.lane_mode ?? null,
    fmScore: score.score,
    streakDays,
    cleanCheckinDays: score.clean_session_count_30_days,
    completedGoals,
    totalGoals: activeGoals.length,
    budget: {
      income,
      bills,
      expenses,
      savings,
      net: income - bills - expenses + savings,
    },
    cbiExercisesLogged: cbiRows.length,
    latestCbiReframe: cbiRows[0]?.reframe_text ?? null,
  };

  return NextResponse.json<MVPSupportPacketResponse>({
    ok: true,
    preview,
  });
}
