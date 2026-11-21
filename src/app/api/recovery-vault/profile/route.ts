import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";

export const runtime = "nodejs";

type ProfileRequest = {
  displayName?: string;
  onboardingGoal?: string;
  privacyMode?: "private" | "community" | "mentor";
  membershipTier?: "free" | "premium" | "group";
};

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const { data, error } = await auth.client
    .from("recovery_vault_profiles")
    .select("*")
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, error: "Could not load profile." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, profile: data ?? null });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as ProfileRequest | null;
  const displayName = typeof body?.displayName === "string" ? body.displayName.trim().slice(0, 80) : null;
  const onboardingGoal =
    typeof body?.onboardingGoal === "string" ? body.onboardingGoal.trim().slice(0, 220) : null;
  const privacyMode =
    body?.privacyMode === "community" || body?.privacyMode === "mentor" ? body.privacyMode : "private";
  const membershipTier =
    body?.membershipTier === "premium" || body?.membershipTier === "group" ? body.membershipTier : "free";

  const { data, error } = await auth.client
    .from("recovery_vault_profiles")
    .upsert(
      {
        user_id: auth.userId,
        display_name: displayName,
        onboarding_goal: onboardingGoal,
        privacy_mode: privacyMode,
        membership_tier: membershipTier,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id",
      },
    )
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ ok: false, error: "Could not save profile." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, profile: data });
}
