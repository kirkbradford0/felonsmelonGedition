import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  EXPORT_UNLOCK_COOKIE_NAME,
  normalizePlanCookie,
  PLAN_COOKIE_NAME,
  resolveUserAccessFromBillingRecord,
} from "../../../../lib/fmkb-subscription-server";
import { getAuthenticatedBillingContext } from "../../../../lib/fm-billing-server";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const cookiePlan = normalizePlanCookie(cookieStore.get(PLAN_COOKIE_NAME)?.value);
  const cookieExportUnlocked =
    cookieStore.get(EXPORT_UNLOCK_COOKIE_NAME)?.value === "true";
  const billingContext = await getAuthenticatedBillingContext(request, {
    includeBillingProfile: true,
  });

  if (billingContext.billingProfile) {
    const access = resolveUserAccessFromBillingRecord(billingContext.billingProfile);
    return NextResponse.json(access);
  }

  return NextResponse.json({
    exportUnlocked: cookieExportUnlocked,
    plan: cookiePlan,
    isInvested: cookiePlan === "pro",
    trialActive: false,
    trialDaysRemaining: 0,
    trialEndsAt: null,
    trialPhase: "none",
    subscriptionStatus: "none",
    hasPaymentMethod: false,
  });
}