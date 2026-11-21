import { NextResponse } from "next/server";
import { markOnboardingComplete } from "../../../../../lib/fm-v2/onboarding-server";
import { sendInitialOnboardingReminder } from "../../../../../lib/onboarding-reminders/server";
import type { FMV2ReminderLevel } from "../../../../../types/fm-v2-schema";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type CompleteBody = {
  reminderLevel?: FMV2ReminderLevel;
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

  const body = (await request.json().catch(() => null)) as CompleteBody | null;
  const reminderLevel = body?.reminderLevel ?? "medium";

  const intake = await supabase
    .from("user_intake")
    .select("gate_a_complete, gate_b_complete, gate_c_complete")
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    !intake.data?.gate_a_complete ||
    !intake.data?.gate_b_complete ||
    !intake.data?.gate_c_complete
  ) {
    return NextResponse.json(
      { ok: false, error: "Finish all onboarding gates first." },
      { status: 400 },
    );
  }

  await markOnboardingComplete(supabase, user.id, reminderLevel);

  let reminderEnrollment: {
    enrolled: boolean;
    sent: boolean;
    reason: string | null;
  } | null = null;

  try {
    reminderEnrollment = await sendInitialOnboardingReminder(
      user.id,
      request.headers.get("origin"),
    );
  } catch {
    reminderEnrollment = {
      enrolled: false,
      sent: false,
      reason: "Reminder enrollment unavailable.",
    };
  }

  return NextResponse.json({
    ok: true,
    nextPath: "/dashboard",
    reminderEnrollment,
  });
}