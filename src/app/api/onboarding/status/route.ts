import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import { FM_LANE_USER_COOKIE, isFMLaneMode } from "../../../../lib/fm-lane";
import type {
  OnboardingErrorResponse,
  OnboardingStatusResponse,
  UserOnboardingRow,
} from "../../../../types/onboarding";

export const runtime = "nodejs";

const DEFAULT_ONBOARDING = {
  consent_complete: false,
  onboarding_complete: false,
  profile_questions_completed: 0,
  lane_mode: null,
  lane_selected_at: null,
};

function normalizeOnboarding(row: Partial<UserOnboardingRow> | null, userId: string): UserOnboardingRow {
  const laneMode = isFMLaneMode(String(row?.lane_mode ?? "")) ? row?.lane_mode ?? null : null;

  return {
    user_id: userId,
    consent_complete: row?.consent_complete ?? DEFAULT_ONBOARDING.consent_complete,
    profile_questions_completed:
      row?.profile_questions_completed ?? DEFAULT_ONBOARDING.profile_questions_completed,
    onboarding_complete: row?.onboarding_complete ?? DEFAULT_ONBOARDING.onboarding_complete,
    lane_mode: laneMode,
    lane_selected: Boolean(laneMode),
    lane_selected_at: row?.lane_selected_at ?? DEFAULT_ONBOARDING.lane_selected_at,
    updated_at: row?.updated_at,
  };
}

async function loadOnboarding(client: SupabaseClient, userId: string) {
  const { data, error } = await client
    .from("user_onboarding")
    .select(
      "user_id,consent_complete,profile_questions_completed,onboarding_complete,lane_mode,lane_selected_at,updated_at",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    return normalizeOnboarding(data as Partial<UserOnboardingRow>, userId);
  }

  const { data: inserted, error: insertError } = await client
    .from("user_onboarding")
    .insert({
      user_id: userId,
      ...DEFAULT_ONBOARDING,
    })
    .select(
      "user_id,consent_complete,profile_questions_completed,onboarding_complete,lane_mode,lane_selected_at,updated_at",
    )
    .single();

  if (insertError) {
    throw insertError;
  }

  return normalizeOnboarding(inserted as Partial<UserOnboardingRow>, userId);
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
    const onboarding = await loadOnboarding(auth.client, auth.userId);
    const response = NextResponse.json<OnboardingStatusResponse>({
      ok: true,
      onboarding,
    });

    if (onboarding.lane_selected) {
      response.cookies.set(FM_LANE_USER_COOKIE, auth.userId, {
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    } else {
      response.cookies.set(FM_LANE_USER_COOKIE, "", {
        maxAge: 0,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }

    return response;
  } catch {
    return NextResponse.json<OnboardingErrorResponse>(
      { ok: false, error: "Could not load onboarding status." },
      { status: 500 },
    );
  }
}
