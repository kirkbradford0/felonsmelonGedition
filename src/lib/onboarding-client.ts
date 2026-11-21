import {
  isFMLane,
  loadClientSessionContext,
  resolveNextUserFlow,
  type FMLane,
  type UserSessionContext,
} from "./fm-master-flow";
import { getSessionAccessToken } from "./supabase";
import type {
  OnboardingErrorResponse,
  OnboardingStatusResponse,
  UserOnboardingRow,
} from "../types/onboarding";

function mapOnboardingLaneToFMLane(laneMode: UserOnboardingRow["lane_mode"]): FMLane {
  if (laneMode && isFMLane(laneMode)) {
    return laneMode;
  }
  if (laneMode === "long_game") {
    return "employment";
  }
  return "fresh_start";
}

export function buildSessionContextFromOnboarding(
  onboarding: UserOnboardingRow,
  overrides?: Partial<UserSessionContext>,
): UserSessionContext {
  const local = loadClientSessionContext();
  return {
    ...local,
    userId: onboarding.user_id || local.userId,
    lane: mapOnboardingLaneToFMLane(onboarding.lane_mode),
    consentGranted: Boolean(onboarding.consent_complete),
    onboardingComplete: Boolean(onboarding.onboarding_complete),
    ...overrides,
  };
}

export function getOnboardingDestination(
  onboarding: UserOnboardingRow,
  overrides?: Partial<UserSessionContext>,
) {
  const ctx = buildSessionContextFromOnboarding(onboarding, overrides);
  return resolveNextUserFlow(ctx).route;
}

export async function fetchOnboardingDestination(fallback = "/app/dashboard") {
  const token = await getSessionAccessToken();

  if (!token) {
    const localFlow = resolveNextUserFlow(loadClientSessionContext());
    return localFlow.route || fallback;
  }

  const response = await fetch("/api/onboarding/status", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    method: "GET",
  });
  const payload = (await response
    .json()
    .catch(() => null)) as OnboardingStatusResponse | OnboardingErrorResponse | null;

  if (!response.ok || !payload || !("onboarding" in payload)) {
    return fallback;
  }

  return getOnboardingDestination(payload.onboarding);
}
