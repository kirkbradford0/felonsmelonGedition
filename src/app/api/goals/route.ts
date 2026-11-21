import { NextResponse } from "next/server";
import { getApiAuthErrorMessage, getAuthenticatedApiContext } from "../../../lib/api-auth";
import type {
  GoalCreateRequest,
  GoalRow,
  GoalsResponse,
  GoalResponse,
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
    .from("user_goals")
    .select("id,user_id,title,description,category,priority,target_date,status,created_at,updated_at")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not load goals." }, { status: 500 });
  }

  return NextResponse.json<GoalsResponse>({
    ok: true,
    goals: (data ?? []) as GoalRow[],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const body = (await request.json().catch(() => null)) as GoalCreateRequest | null;
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 140) : "";
  const category = typeof body?.category === "string" ? body.category.trim().slice(0, 60) : "";
  const targetDateRaw = typeof body?.targetDate === "string" ? body.targetDate.trim() : "";

  if (!title) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Goal title is required." }, { status: 400 });
  }

  if (targetDateRaw && !isDateKey(targetDateRaw)) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Target date must use YYYY-MM-DD." }, { status: 400 });
  }

  const { data, error } = await auth.client
    .from("user_goals")
    .insert({
      user_id: auth.userId,
      title,
      category: category || null,
      target_date: targetDateRaw || null,
      status: "active",
    })
    .select("id,user_id,title,description,category,priority,target_date,status,created_at,updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not save goal." }, { status: 500 });
  }

  return NextResponse.json<GoalResponse>({
    ok: true,
    goal: data as GoalRow,
  });
}
