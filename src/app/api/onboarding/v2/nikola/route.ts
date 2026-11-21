import { NextResponse } from "next/server";
import { runEngineA } from "../../../../../lib/inference/inferenceEngine";
import { parseObstacleList } from "../../../../../lib/fm-v2/intake-helpers";
import { getOrCreateIntake } from "../../../../../lib/fm-v2/onboarding-server";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type NikolaBody = {
  responses?: Record<string, string | string[]>;
};

function mapLane(value: string) {
  if (value.toLowerCase().includes("employment")) return "employment";
  if (value.toLowerCase().includes("recovery")) return "recovery";
  return "both";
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

  const body = (await request.json().catch(() => null)) as NikolaBody | null;
  const responses = body?.responses ?? {};
  const obstaclesText = String(responses.obstacles_open ?? "");
  const obstacles = parseObstacleList(obstaclesText);

  const engine = runEngineA({
    primaryLane: mapLane(String(responses.primary_lane ?? "both")),
    timeHorizon: String(responses.time_horizon ?? "This week"),
    clarityLevel: String(responses.clarity_level ?? "fuzzy"),
    communicationStyle: String(responses.communication_style ?? "adaptive"),
    recordDisclosureReady: String(responses.record_disclosure_ready ?? "need help"),
    obstaclesText,
    userId: user.id,
  });

  await getOrCreateIntake(supabase, user.id);

  const existing = await supabase
    .from("user_intake")
    .select("q_responses")
    .eq("user_id", user.id)
    .maybeSingle();

  const mergedResponses = {
    ...((existing.data?.q_responses as Record<string, string | string[]>) ?? {}),
    ...responses,
    obstacle_1_draft: obstacles[0] ?? "",
    obstacle_2_draft: obstacles[1] ?? "",
    obstacle_3_draft: obstacles[2] ?? "",
  };

  const { error } = await supabase.from("user_intake").upsert(
    {
      user_id: user.id,
      q_responses: mergedResponses,
      top_3_obstacles: obstacles,
      disambiguation_profile: {
        responses,
        signals: engine.signals,
        route: engine.route,
      },
      nikola_complete: true,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    handoffScript: engine.route.handoffScript,
    nextPath: "/onboarding/sparky",
  });
}