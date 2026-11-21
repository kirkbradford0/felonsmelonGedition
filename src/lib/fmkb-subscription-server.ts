import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";
import {
  getTrialDaysRemaining,
  getTrialPhase,
  isInvestedMember,
  isSuccessfulSubscriptionCheckout,
  isTrialActive,
  resolveEffectivePlan,
  type FMBillingAccessRecord,
  type FMSubscriptionStatus,
} from "./fm-trial";

export const PLAN_COOKIE_NAME = "fm-plan";
export const EXPORT_UNLOCK_COOKIE_NAME = "fm-export-unlocked";
export type PlanStatus = "free" | "pro";

export type UserAccessSnapshot = {
  exportUnlocked: boolean;
  plan: PlanStatus;
  isInvested: boolean;
  trialActive: boolean;
  trialDaysRemaining: number;
  trialEndsAt: string | null;
  trialPhase: ReturnType<typeof getTrialPhase>;
  subscriptionStatus: FMSubscriptionStatus;
  hasPaymentMethod: boolean;
};

type BillingLikeRecord = FMBillingAccessRecord;

export function normalizePlanCookie(value: string | undefined) {
  return value === "pro" ? "pro" : "free";
}

export function resolvePlanFromBillingRecord(record: BillingLikeRecord | null | undefined): PlanStatus {
  return resolveEffectivePlan(record);
}

export function resolveExportUnlockFromBillingRecord(record: BillingLikeRecord | null | undefined) {
  if (!record) {
    return false;
  }

  if (resolvePlanFromBillingRecord(record) === "pro") {
    return true;
  }

  return record.payment_status === "paid" && record.last_payment_kind === "export";
}

export function resolveUserAccessFromBillingRecord(
  record: BillingLikeRecord | null | undefined,
  now = new Date(),
): UserAccessSnapshot {
  const plan = resolveEffectivePlan(record, now);
  const trialActive = isTrialActive(record, now);

  return {
    exportUnlocked: resolveExportUnlockFromBillingRecord(record),
    plan,
    isInvested: isInvestedMember(record, now),
    trialActive,
    trialDaysRemaining: getTrialDaysRemaining(record?.trial_ends_at, now),
    trialEndsAt: record?.trial_ends_at ?? null,
    trialPhase: getTrialPhase(record, now),
    subscriptionStatus: (record?.subscription_status as FMSubscriptionStatus | undefined) ?? "none",
    hasPaymentMethod: Boolean(record?.has_payment_method),
  };
}

export function getPlanCookieOptions(): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function getExportUnlockCookieOptions(): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function getAppUrl(origin: string | null) {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    origin?.replace(/\/$/, "") ??
    "http://localhost:3000"
  );
}

export function getPacketBuilderPriceId() {
  return (
    process.env.STRIPE_PACKET_PRICE_ID ??
    process.env.STRIPE_EXPORT_PRICE_ID ??
    process.env.STRIPE_PRICE_ID ??
    null
  );
}

export function getPacketCheckoutMissingEnv(secretKey: string | undefined) {
  const missing: string[] = [];

  if (!secretKey) {
    missing.push("STRIPE_SECRET_KEY");
  }

  if (!process.env.STRIPE_PACKET_PRICE_ID && !process.env.STRIPE_EXPORT_PRICE_ID) {
    missing.push("STRIPE_PACKET_PRICE_ID");
  }

  if (!process.env.NEXT_PUBLIC_APP_URL) {
    missing.push("NEXT_PUBLIC_APP_URL");
  }

  return missing;
}

export function isPaidCheckoutSession(status: string | null, paymentStatus: string | null) {
  return isSuccessfulSubscriptionCheckout(status, paymentStatus);
}

export function isPaidOneTimeCheckoutSession(
  status: string | null,
  paymentStatus: string | null,
) {
  return status === "complete" && paymentStatus === "paid";
}

export function canUseDeveloperUnlock() {
  return process.env.NODE_ENV !== "production";
}