import { NextResponse } from "next/server";
import { getApiAuthErrorMessage, getAuthenticatedApiContext } from "../../../../lib/api-auth";
import type {
  GoalRow,
  GoalStatus,
  GoalUpdateRequest,
  GoalResponse,
  MVPErrorResponse,
} from "../../../../types/mvp";

export const runtime = "nodejs";

const GOAL_STATUS: GoalStatus[] = ["active", "paused", "completed", "archived"];

function isGoalStatus(value: string): value is GoalStatus {
  return GOAL_STATUS.includes(value as GoalStatus);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ goalId: string }> },
) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const { goalId } = await context.params;
  const body = (await request.json().catch(() => null)) as GoalUpdateRequest | null;
  const nextTitle = typeof body?.title === "string" ? body.title.trim().slice(0, 140) : null;
  const nextStatus = typeof body?.status === "string" ? body.status : null;

  if (!nextTitle && !nextStatus) {
    return NextResponse.json<MVPErrorResponse>(
      { ok: false, error: "Provide a title or status update." },
      { status: 400 },
    );
  }

  if (nextStatus && !isGoalStatus(nextStatus)) {
    return NextResponse.json<MVPErrorResponse>(
      { ok: false, error: "Invalid goal status." },
      { status: 400 },
    );
  }

  const updates: {
    status?: GoalStatus;
    title?: string;
  } = {};

  if (nextTitle) {
    updates.title = nextTitle;
  }

  if (nextStatus) {
    updates.status = nextStatus;
  }

  const { data, error } = await auth.client
    .from("user_goals")
    .update(updates)
    .eq("id", goalId)
    .eq("user_id", auth.userId)
    .select("id,user_id,title,description,category,priority,target_date,status,created_at,updated_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not update goal." }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Goal not found." }, { status: 404 });
  }

  return NextResponse.json<GoalResponse>({
    ok: true,
    goal: data as GoalRow,
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ goalId: string }> },
) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const { goalId } = await context.params;
  const { error } = await auth.client
    .from("user_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", auth.userId);

  if (error) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not delete goal." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
