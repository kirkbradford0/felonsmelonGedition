import { NextResponse } from "next/server";
import {
  buildContestableFMScoreEnvelope,
} from "../../../../lib/agentic-optimization-contract";
import {
  calculateCleanCheckinStreak,
  calculateFMScore,
  getRecruiterUnlockStatus,
  type FMScoreChallengeStatus,
  type FMScoreSession,
} from "../../../../lib/fmScore";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

type CheckinRow = {
  session_date: string;
  atom_scores: FMScoreSession["atom_scores"];
  corrupted_state: boolean | null;
  challenged_by_member?: boolean | null;
  challenge_status?: FMScoreChallengeStatus | null;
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
      challenged_by_member: row.challenged_by_member ?? null,
      challenge_status: row.challenge_status ?? null,
      note: row.note,
      created_at: row.created_at,
    }));

    const intakeResponses =
      (intakeResult.data?.q_responses as Record<string, string | string[]> | undefined) ?? {};
    const goals = (intakeResult.data?.top_3_goals as string[] | undefined) ?? [];
    const completedGoals = goals.filter((goal) => goal.trim().length > 0).length;
    const previousCleanScore =
      typeof profileResult.data?.fm_score === "number" ? profileResult.data.fm_score : undefined;

    const score = calculateFMScore({
      sessions,
      intake_responses: intakeResponses,
      completed_goals: completedGoals,
      total_goals: Math.max(goals.length, 3),
      previous_clean_score: previousCleanScore,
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

    const cleanStreak = calculateCleanCheckinStreak(sessions);
    const recruiterUnlock = getRecruiterUnlockStatus(cleanStreak, score.score, {
      challengeUnderHumanReview: score.challenge_status === "UNDER_HUMAN_REVIEW",
      uncontestedScoreBaseline: previousCleanScore,
    });

    return NextResponse.json({
      ok: true,
      score: score.score,
      challenge_status: score.challenge_status ?? "ACTIVE_UNCONTESTED",
      held_at_last_clean_value: score.held_at_last_clean_value,
      recruiterUnlock,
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

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      memberId?: string;
      descriptiveScore?: number;
      previousCleanScore?: number;
      cleanStreak?: number;
      challengeNote?: string;
      correctionRequested?: string;
    };

    const challengeNote =
      typeof body.challengeNote === "string" ? body.challengeNote.trim() : "";
    if (!challengeNote) {
      return NextResponse.json(
        { ok: false, error: "challengeNote is required to dispute an FM Score." },
        { status: 400 },
      );
    }

    const memberId = typeof body.memberId === "string" && body.memberId.trim()
      ? body.memberId.trim()
      : "member-challenge";
    const descriptiveScore =
      typeof body.descriptiveScore === "number" ? body.descriptiveScore : 65;
    const previousCleanScore =
      typeof body.previousCleanScore === "number" ? body.previousCleanScore : 82;
    const cleanStreak = typeof body.cleanStreak === "number" ? body.cleanStreak : 90;

    const envelope = buildContestableFMScoreEnvelope({
      descriptiveScore,
      memberChallengeText: challengeNote,
      submittedAtIso: new Date().toISOString(),
    });

    const fencedScore = calculateFMScore({
      sessions: [
        {
          session_date: new Date().toISOString().slice(0, 10),
          atom_scores: { Housing: 1, Employment: 1 },
          challenged_by_member: true,
          challenge_status: "UNDER_HUMAN_REVIEW",
        },
      ],
      challenge_status: "UNDER_HUMAN_REVIEW",
      previous_clean_score: previousCleanScore,
    });

    const recruiterUnlock = getRecruiterUnlockStatus(cleanStreak, fencedScore.score, {
      challengeUnderHumanReview: true,
      uncontestedScoreBaseline: previousCleanScore,
    });

    return NextResponse.json({
      ok: true,
      envelope,
      fencedScore: fencedScore.score,
      held_at_last_clean_value: fencedScore.held_at_last_clean_value,
      challenge_status: fencedScore.challenge_status,
      recruiterUnlock,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Failed to record member challenge.",
      },
      { status: 500 },
    );
  }
}