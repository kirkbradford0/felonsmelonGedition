import { NextResponse } from "next/server";
import { loadEntranceFlowSnapshot } from "../../../../../lib/fm-v2/entrance-flow";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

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

  const snapshot = await loadEntranceFlowSnapshot(supabase, user.id);

  return NextResponse.json({
    ok: true,
    status: {
      consentGranted: snapshot.consentGranted,
      nikolaComplete: snapshot.nikolaComplete,
      sparkySessionComplete: snapshot.sparkySessionComplete,
      substanceQuarantineComplete: snapshot.substanceQuarantineComplete,
      gateAComplete: snapshot.gateAComplete,
      gateBComplete: snapshot.gateBComplete,
      gateCComplete: snapshot.gateCComplete,
      onboardingComplete: snapshot.onboardingComplete,
      canAccessModules: snapshot.canAccessModules,
      nextGatePath: snapshot.nextGatePath,
    },
  });
}