import { NextResponse } from "next/server";
import { evaluateSubstanceQuarantine } from "../../../../../lib/fm-v2/quarantine";
import { getOrCreateIntake } from "../../../../../lib/fm-v2/onboarding-server";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type QuarantineBody = {
  activeUseNow?: string;
  quarantineCommitment?: string;
  supportLineReady?: string;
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

  const body = (await request.json().catch(() => null)) as QuarantineBody | null;
  const verdict = evaluateSubstanceQuarantine({
    activeUseNow: body?.activeUseNow,
    quarantineCommitment: body?.quarantineCommitment,
    supportLineReady: body?.supportLineReady,
  });

  if (!verdict.cleared) {
    return NextResponse.json(
      {
        ok: false,
        softGate: verdict.softGate,
        reason: verdict.reason,
        nextPath: verdict.redirectPath,
      },
      { status: 409 },
    );
  }

  await getOrCreateIntake(supabase, user.id);

  const existing = await supabase
    .from("user_intake")
    .select("q_responses")
    .eq("user_id", user.id)
    .maybeSingle();

  const mergedResponses = {
    ...((existing.data?.q_responses as Record<string, string | string[]>) ?? {}),
    quarantine_active_use: body?.activeUseNow ?? "",
    quarantine_commitment: body?.quarantineCommitment ?? "",
    quarantine_support_line: body?.supportLineReady ?? "",
  };

  const { error } = await supabase.from("user_intake").upsert(
    {
      user_id: user.id,
      q_responses: mergedResponses,
      quarantine_profile: {
        activeUseNow: body?.activeUseNow,
        quarantineCommitment: body?.quarantineCommitment,
        supportLineReady: body?.supportLineReady,
        verdict,
      },
      substance_quarantine_complete: true,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    nextPath: "/onboarding/intake",
  });
}