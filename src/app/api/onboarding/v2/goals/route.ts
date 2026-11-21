import { NextResponse } from "next/server";
import { deriveGateBDrafts } from "../../../../../lib/fm-v2/intake-helpers";
import {
  generateNarrativeLetter,
  generateSevenDayPlan,
} from "../../../../../lib/fm-v2/narrative-engine";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type GoalsBody = {
  goals?: string[];
  obstacles?: string[];
  narrative?: string;
  lock?: boolean;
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

  const intake = await supabase
    .from("user_intake")
    .select("q_responses, top_3_goals, top_3_obstacles, gate_a_complete")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!intake.data?.gate_a_complete) {
    return NextResponse.json(
      { ok: false, error: "Complete Gate A intake before goals." },
      { status: 409 },
    );
  }

  const responses = (intake.data.q_responses ?? {}) as Record<string, string | string[]>;
  const drafts = deriveGateBDrafts(
    responses,
    intake.data.top_3_goals,
    intake.data.top_3_obstacles,
  );

  const profile = await supabase
    .from("user_profiles")
    .select("narrative")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    drafts,
    narrative: profile.data?.narrative ?? "",
  });
}

export async function POST(request: Request) {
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

  const body = (await request.json().catch(() => null)) as GoalsBody | null;
  const goals = (body?.goals ?? []).map((value) => value.trim()).filter(Boolean).slice(0, 3);
  const obstacles = (body?.obstacles ?? []).map((value) => value.trim()).filter(Boolean).slice(0, 3);

  if (goals.length < 3 || obstacles.length < 3) {
    return NextResponse.json(
      { ok: false, error: "Enter all 3 goals and all 3 obstacles." },
      { status: 400 },
    );
  }

  const intake = await supabase
    .from("user_intake")
    .select("q_responses")
    .eq("user_id", user.id)
    .maybeSingle();

  const responses = (intake.data?.q_responses ?? {}) as Record<string, string | string[]>;

  let narrative = body?.narrative?.trim() ?? "";

  if (!narrative) {
    const generated = await generateNarrativeLetter({ goals, obstacles, responses });
    narrative = generated.narrative;
  }

  if (body?.lock) {
    await supabase
      .from("user_intake")
      .update({
        top_3_goals: goals,
        top_3_obstacles: obstacles,
        gate_b_complete: true,
      })
      .eq("user_id", user.id);

    await supabase
      .from("user_profiles")
      .update({ narrative, destination_goal: goals[0] ?? null })
      .eq("user_id", user.id);

    const planData = generateSevenDayPlan({ goals, obstacles, responses });

    await supabase.from("user_plans").insert({
      user_id: user.id,
      plan_data: planData,
      approved_by_user: false,
    });

    await supabase
      .from("user_intake")
      .update({ day_plan: planData })
      .eq("user_id", user.id);

    return NextResponse.json({
      ok: true,
      narrative,
      nextPath: "/onboarding/plan",
    });
  }

  return NextResponse.json({ ok: true, narrative });
}