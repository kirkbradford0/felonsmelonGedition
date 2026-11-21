import { NextResponse } from "next/server";
import { parseObstacleList } from "../../../../../lib/fm-v2/intake-helpers";
import { generateSparkyNickname } from "../../../../../lib/fm-v2/narrative-engine";
import { getOrCreateIntake } from "../../../../../lib/fm-v2/onboarding-server";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type IntakeBody = {
  responses?: Record<string, string | string[]>;
};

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

  const body = (await request.json().catch(() => null)) as IntakeBody | null;
  const responses = body?.responses ?? {};

  await getOrCreateIntake(supabase, user.id);

  const existingIntake = await supabase
    .from("user_intake")
    .select("q_responses,top_3_obstacles,substance_quarantine_complete,nikola_complete,sparky_session_complete")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existingIntake.data?.substance_quarantine_complete) {
    return NextResponse.json(
      { ok: false, error: "Complete substance quarantine before Gate A intake." },
      { status: 409 },
    );
  }

  const mergedResponses = {
    ...((existingIntake.data?.q_responses as Record<string, string | string[]>) ?? {}),
    ...responses,
  };

  const goals = [
    String(mergedResponses.goal_1_draft ?? ""),
    String(mergedResponses.goal_2_draft ?? ""),
    String(mergedResponses.goal_3_draft ?? ""),
  ].filter(Boolean);

  const obstacles = [
    String(mergedResponses.obstacle_1_draft ?? ""),
    String(mergedResponses.obstacle_2_draft ?? ""),
    String(mergedResponses.obstacle_3_draft ?? ""),
  ].filter(Boolean);

  if (!obstacles.length) {
    obstacles.push(...parseObstacleList(String(mergedResponses.obstacles_open ?? "")));
  }

  if (!obstacles.length && existingIntake.data?.top_3_obstacles?.length) {
    obstacles.push(...existingIntake.data.top_3_obstacles);
  }

  const sparkyNickname = await generateSparkyNickname(mergedResponses);

  const { error: intakeError } = await supabase
    .from("user_intake")
    .upsert(
      {
        user_id: user.id,
        q_responses: mergedResponses,
        top_3_goals: goals,
        top_3_obstacles: obstacles,
        gate_a_complete: true,
      },
      { onConflict: "user_id" },
    );

  if (intakeError) {
    return NextResponse.json({ ok: false, error: intakeError.message }, { status: 500 });
  }

  const profileExists = await supabase
    .from("user_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const profilePatch = {
    user_id: user.id,
    sparky_nickname: sparkyNickname,
    destination_goal: String(responses.destination_big ?? ""),
    avatar_gender: String(responses.avatar_gender ?? "Neutral"),
    city: String(responses.city_state ?? "").split(",")[0]?.trim() || null,
    state: String(responses.city_state ?? "").split(",")[1]?.trim() || null,
    reminder_level: String(responses.accountability_style ?? "medium")
      .toLowerCase()
      .includes("light")
      ? "light"
      : String(responses.accountability_style ?? "").toLowerCase().includes("full")
        ? "full"
        : "medium",
  };

  if (profileExists.data?.id) {
    await supabase.from("user_profiles").update(profilePatch).eq("user_id", user.id);
  } else {
    await supabase.from("user_profiles").insert(profilePatch);
  }

  return NextResponse.json({
    ok: true,
    sparkyNickname,
    nextPath: "/onboarding/goals",
  });
}