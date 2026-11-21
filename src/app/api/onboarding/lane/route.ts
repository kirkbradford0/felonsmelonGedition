import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import {
  FM_LANE_USER_COOKIE,
  isFMLaneMode,
  type FMLaneMode,
} from "../../../../lib/fm-lane";
import type {
  OnboardingErrorResponse,
  OnboardingLaneRequest,
  OnboardingLaneResponse,
  OnboardingLaneStatusResponse,
} from "../../../../types/onboarding";

export const runtime = "nodejs";

function applyLaneCookie(response: NextResponse, userId: string | null) {
  if (userId) {
    response.cookies.set(FM_LANE_USER_COOKIE, userId, {
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return;
  }

  response.cookies.set(FM_LANE_USER_COOKIE, "", {
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  try {
    const { data, error } = await auth.client
      .from("user_onboarding")
      .select("lane_mode,lane_selected_at")
      .eq("user_id", auth.userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const laneMode = isFMLaneMode(String(data?.lane_mode ?? ""))
      ? ((data?.lane_mode as FMLaneMode) ?? null)
      : null;

    const response = NextResponse.json<OnboardingLaneStatusResponse>({
      ok: true,
      laneMode,
      laneSelected: Boolean(laneMode),
      laneSelectedAt: data?.lane_selected_at ?? null,
    });

    applyLaneCookie(response, laneMode ? auth.userId : null);
    return response;
  } catch {
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: "Could not load lane status." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  const body = (await request.json().catch(() => null)) as OnboardingLaneRequest | null;
  const laneMode = typeof body?.laneMode === "string" ? body.laneMode : "";

  if (!isFMLaneMode(laneMode)) {
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: "Choose a valid lane to continue." },
      { status: 400 },
    );
  }

  try {
    const laneSelectedAt = new Date().toISOString();

    const { data, error } = await auth.client
      .from("user_onboarding")
      .upsert(
        {
          user_id: auth.userId,
          onboarding_complete: true,
          lane_mode: laneMode,
          lane_selected_at: laneSelectedAt,
          updated_at: laneSelectedAt,
        },
        { onConflict: "user_id" },
      )
      .select("lane_mode,lane_selected_at")
      .single();

    if (error || !data) {
      throw error;
    }

    const response = NextResponse.json<OnboardingLaneResponse>({
      ok: true,
      laneMode,
      laneSelectedAt: data.lane_selected_at ?? laneSelectedAt,
    });
    applyLaneCookie(response, auth.userId);
    return response;
  } catch {
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: "Could not save lane selection." },
      { status: 500 },
    );
  }
}
