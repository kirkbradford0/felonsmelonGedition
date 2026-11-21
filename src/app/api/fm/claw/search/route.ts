import { NextResponse } from "next/server";
import { runClawSearch, toClawPersistedResult } from "../../../../../lib/fm/claw/search";
import { getOrCreateIntake } from "../../../../../lib/fm-v2/onboarding-server";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const skill = (url.searchParams.get("skill") ?? "").trim();
  const cityState = (url.searchParams.get("cityState") ?? "").trim();
  const employerTarget = (url.searchParams.get("employerTarget") ?? "").trim();
  const persist = url.searchParams.get("persist") !== "false";

  try {
    const result = await runClawSearch({ skill, cityState, employerTarget });

    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }

    if (persist && result.topJob) {
      await getOrCreateIntake(supabase, user.id);

      const existing = await supabase
        .from("user_intake")
        .select("q_responses")
        .eq("user_id", user.id)
        .maybeSingle();

      const mergedResponses = {
        ...((existing.data?.q_responses as Record<string, unknown>) ?? {}),
        claw_latest: toClawPersistedResult(result, { cityState, employerTarget }),
      };

      const { error } = await supabase.from("user_intake").upsert(
        {
          user_id: user.id,
          q_responses: mergedResponses,
        },
        { onConflict: "user_id" },
      );

      if (error) {
        console.error("Claw persist failed", error);
      }
    }

    return NextResponse.json(result);
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        skill,
        query: "",
        sparkyNarration: "",
        topJob: null,
        jobs: [],
        resultCount: 0,
        fetchedAt: new Date().toISOString(),
        error: issue instanceof Error ? issue.message : "Claw search failed.",
      },
      { status: 500 },
    );
  }
}