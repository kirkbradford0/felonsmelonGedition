import { NextResponse } from "next/server";
import { generateSparkyNickname } from "../../../../../lib/fm-v2/narrative-engine";
import { getOrCreateIntake } from "../../../../../lib/fm-v2/onboarding-server";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type SparkyPostBody = {
  hardest?: string;
  oneDegree?: string;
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
    .select("top_3_obstacles,disambiguation_profile,q_responses")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!intake.data?.top_3_obstacles?.length) {
    return NextResponse.json(
      { ok: false, error: "Complete Nikola disambiguation first." },
      { status: 409 },
    );
  }

  const responses = (intake.data.q_responses as Record<string, string | string[]>) ?? {};
  const sparkyNickname = await generateSparkyNickname(responses);
  const profile = intake.data.disambiguation_profile as { route?: { handoffScript?: string } } | null;

  return NextResponse.json({
    ok: true,
    obstacles: intake.data.top_3_obstacles,
    sparkyNickname,
    handoffScript: profile?.route?.handoffScript ?? null,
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

  const body = (await request.json().catch(() => null)) as SparkyPostBody | null;
  const hardest = String(body?.hardest ?? "").trim();
  const oneDegree = String(body?.oneDegree ?? "").trim();

  if (!hardest || !oneDegree) {
    return NextResponse.json({ ok: false, error: "Both Sparky prompts are required." }, { status: 400 });
  }

  await getOrCreateIntake(supabase, user.id);

  const existing = await supabase
    .from("user_intake")
    .select("q_responses,top_3_obstacles")
    .eq("user_id", user.id)
    .maybeSingle();

  const responses = {
    ...((existing.data?.q_responses as Record<string, string | string[]>) ?? {}),
    sparky_hardest_obstacle: hardest,
    sparky_one_degree_better: oneDegree,
  };

  const sparkyNickname = await generateSparkyNickname(responses);

  const { error: intakeError } = await supabase.from("user_intake").upsert(
    {
      user_id: user.id,
      q_responses: responses,
      sparky_session_complete: true,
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

  if (profileExists.data?.id) {
    await supabase
      .from("user_profiles")
      .update({ sparky_nickname: sparkyNickname })
      .eq("user_id", user.id);
  } else {
    await supabase.from("user_profiles").insert({
      user_id: user.id,
      sparky_nickname: sparkyNickname,
    });
  }

  return NextResponse.json({
    ok: true,
    sparkyNickname,
    nextPath: "/onboarding/quarantine",
  });
}