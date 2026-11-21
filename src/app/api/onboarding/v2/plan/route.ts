import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateSevenDayPlan } from "../../../../../lib/fm-v2/narrative-engine";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

type PlanPayload = {
  marching_orders_today?: string;
  days?: string[];
  urgency?: string;
  lane?: string;
};

type PlanBody = {
  approve?: boolean;
  save?: boolean;
  regenerate?: boolean;
  plan?: PlanPayload;
};

function normalizePlanEdits(
  edits: PlanPayload | undefined,
  existing: Record<string, unknown>,
) {
  const marching =
    edits?.marching_orders_today?.trim() ||
    String(existing.marching_orders_today ?? "").trim();
  const days = (edits?.days ?? (existing.days as string[] | undefined) ?? [])
    .map((day) => day.trim())
    .filter(Boolean);

  return {
    ...existing,
    marching_orders_today: marching,
    days,
    urgency: edits?.urgency ?? existing.urgency,
    lane: edits?.lane ?? existing.lane,
    edited_at: new Date().toISOString(),
  };
}

function validatePlan(planData: Record<string, unknown>) {
  const marching = String(planData.marching_orders_today ?? "").trim();
  const days = Array.isArray(planData.days)
    ? planData.days.map((day) => String(day).trim()).filter(Boolean)
    : [];

  if (marching.length < 8) {
    return "Add marching orders for today (at least a short sentence).";
  }

  if (days.length < 7) {
    return "Fill in all 7 days before continuing.";
  }

  if (days.some((day) => day.length < 6)) {
    return "Each day needs a real step — not a blank line.";
  }

  return null;
}

async function persistPlanDraft(
  supabase: SupabaseClient,
  userId: string,
  planData: Record<string, unknown>,
) {
  await supabase.from("user_intake").update({ day_plan: planData }).eq("user_id", userId);

  const pendingPlan = await supabase
    .from("user_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("approved_by_user", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (pendingPlan.data?.id) {
    await supabase
      .from("user_plans")
      .update({ plan_data: planData })
      .eq("id", pendingPlan.data.id);
    return;
  }

  await supabase.from("user_plans").insert({
    user_id: userId,
    plan_data: planData,
    approved_by_user: false,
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

  const body = (await request.json().catch(() => null)) as PlanBody | null;

  const intake = await supabase
    .from("user_intake")
    .select("top_3_goals, top_3_obstacles, q_responses, day_plan")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!intake.data) {
    return NextResponse.json({ ok: false, error: "Complete Gate A first." }, { status: 400 });
  }

  let planData = body?.regenerate
    ? null
    : ((intake.data.day_plan as Record<string, unknown> | null) ?? null);

  if (!planData) {
    planData = generateSevenDayPlan({
      goals: intake.data.top_3_goals ?? [],
      obstacles: intake.data.top_3_obstacles ?? [],
      responses: (intake.data.q_responses ?? {}) as Record<string, string | string[]>,
    });

    await persistPlanDraft(supabase, user.id, planData);
  }

  if (body?.plan) {
    planData = normalizePlanEdits(body.plan, planData);
  }

  if (body?.save) {
    const validationError = validatePlan(planData);
    if (validationError) {
      return NextResponse.json({ ok: false, error: validationError }, { status: 400 });
    }

    await persistPlanDraft(supabase, user.id, planData);
    return NextResponse.json({ ok: true, plan: planData, saved: true });
  }

  if (body?.approve) {
    const validationError = validatePlan(planData);
    if (validationError) {
      return NextResponse.json({ ok: false, error: validationError }, { status: 400 });
    }

    await persistPlanDraft(supabase, user.id, planData);

    const pendingPlan = await supabase
      .from("user_plans")
      .select("id")
      .eq("user_id", user.id)
      .eq("approved_by_user", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (pendingPlan.data?.id) {
      await supabase
        .from("user_plans")
        .update({ approved_by_user: true, plan_data: planData })
        .eq("id", pendingPlan.data.id);
    }

    await supabase
      .from("user_intake")
      .update({ gate_c_complete: true, day_plan: planData })
      .eq("user_id", user.id);

    return NextResponse.json({
      ok: true,
      plan: planData,
      nextPath: "/onboarding/reminders",
    });
  }

  return NextResponse.json({ ok: true, plan: planData });
}