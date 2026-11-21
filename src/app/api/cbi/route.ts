import { NextResponse } from "next/server";
import { getApiAuthErrorMessage, getAuthenticatedApiContext } from "../../../lib/api-auth";
import type {
  CBIExerciseRequest,
  CBIExerciseResponse,
  CBIExerciseRow,
  CBIExercisesResponse,
  MVPErrorResponse,
} from "../../../types/mvp";

export const runtime = "nodejs";

function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const { data, error } = await auth.client
    .from("fm_cbi_exercises")
    .select("id,user_id,exercise_date,trigger_text,thought_pattern,reframe_text,pause_plan,impulse_intensity,created_at,updated_at")
    .eq("user_id", auth.userId)
    .order("exercise_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not load CBI exercises." }, { status: 500 });
  }

  return NextResponse.json<CBIExercisesResponse>({
    ok: true,
    exercises: (data ?? []) as CBIExerciseRow[],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const body = (await request.json().catch(() => null)) as CBIExerciseRequest | null;

  const triggerText = typeof body?.triggerText === "string" ? body.triggerText.trim().slice(0, 280) : "";
  const thoughtPattern = typeof body?.thoughtPattern === "string" ? body.thoughtPattern.trim().slice(0, 280) : "";
  const reframeText = typeof body?.reframeText === "string" ? body.reframeText.trim().slice(0, 600) : "";
  const pausePlan = typeof body?.pausePlan === "string" ? body.pausePlan.trim().slice(0, 600) : "";
  const exerciseDate = typeof body?.exerciseDate === "string" ? body.exerciseDate.trim() : "";
  const impulseIntensityRaw = body?.impulseIntensity;
  const impulseIntensity =
    typeof impulseIntensityRaw === "number" && Number.isInteger(impulseIntensityRaw)
      ? impulseIntensityRaw
      : null;

  if (!triggerText || !thoughtPattern || !reframeText) {
    return NextResponse.json<MVPErrorResponse>(
      { ok: false, error: "Trigger, thought pattern, and reframe are required." },
      { status: 400 },
    );
  }

  if (exerciseDate && !isDateKey(exerciseDate)) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Date must use YYYY-MM-DD." }, { status: 400 });
  }

  if (impulseIntensity !== null && (impulseIntensity < 1 || impulseIntensity > 10)) {
    return NextResponse.json<MVPErrorResponse>(
      { ok: false, error: "Impulse intensity must be between 1 and 10." },
      { status: 400 },
    );
  }

  const { data, error } = await auth.client
    .from("fm_cbi_exercises")
    .insert({
      user_id: auth.userId,
      exercise_date: exerciseDate || new Date().toISOString().slice(0, 10),
      trigger_text: triggerText,
      thought_pattern: thoughtPattern,
      reframe_text: reframeText,
      pause_plan: pausePlan || null,
      impulse_intensity: impulseIntensity,
    })
    .select("id,user_id,exercise_date,trigger_text,thought_pattern,reframe_text,pause_plan,impulse_intensity,created_at,updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not save CBI exercise." }, { status: 500 });
  }

  return NextResponse.json<CBIExerciseResponse>({
    ok: true,
    exercise: data as CBIExerciseRow,
  });
}
