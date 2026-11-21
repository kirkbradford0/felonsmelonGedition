import { NextResponse } from "next/server";
import { calculateFMScore, type FMScoreSession } from "../../../../lib/fmScore";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

type CheckinRow = {
  session_date: string;
  atom_scores: FMScoreSession["atom_scores"];
  corrupted_state: boolean | null;
  note?: string | null;
  created_at?: string | null;
};

export async function GET() {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Auth not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  try {
    const [checkinResult, intakeResult, profileResult] = await Promise.all([
      supabase
        .from("checkin_sessions")
        .select("session_date,atom_scores,corrupted_state,note,created_at")
        .eq("user_id", user.id)
        .order("session_date", { ascending: true }),
      supabase.from("user_intake").select("q_responses,top_3_goals").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("user_profiles")
        .select("honesty_score,honesty_breakdown,fm_score")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (checkinResult.error) {
      throw checkinResult.error;
    }

    const sessions = ((checkinResult.data ?? []) as CheckinRow[]).map((row) => ({
      session_date: row.session_date,
      atom_scores: row.atom_scores,
      corrupted_state: row.corrupted_state,
      note: row.note,
      created_at: row.created_at,
    }));

    const intakeResponses =
      (intakeResult.data?.q_responses as Record<string, string | string[]> | undefined) ?? {};
    const goals = (intakeResult.data?.top_3_goals as string[] | undefined) ?? [];
    const completedGoals = goals.filter((goal) => goal.trim().length > 0).length;

    const score = calculateFMScore({
      sessions,
      intake_responses: intakeResponses,
      completed_goals: completedGoals,
      total_goals: Math.max(goals.length, 3),
      verified_count: 0,
      self_reported_count: 0,
    });

    const profilePatch = {
      user_id: user.id,
      fm_score: score.score,
      honesty_score: score.honesty.score,
      honesty_breakdown: {
        ...score.honesty.breakdown,
        dimensions: score.honesty.dimensions,
      },
    };

    if (profileResult.data) {
      await supabase.from("user_profiles").update(profilePatch).eq("user_id", user.id);
    } else {
      await supabase.from("user_profiles").insert(profilePatch);
    }

    return NextResponse.json({
      ok: true,
      score: score.score,
      breakdown: score.breakdown,
      honesty: score.honesty,
      privateOnly: true,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Could not calculate FM Score.",
      },
      { status: 500 },
    );
  }
}