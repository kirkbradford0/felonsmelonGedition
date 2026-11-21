"use client";

import type { PlanStatus, UserAccess } from "./fmkb-subscription";

export const FM_REFERRAL_UNLOCK_COUNT = 5;

export type FMAccessState = {
  planStatus: PlanStatus;
  referralsCount: number;
  isInvested?: boolean;
  trialActive?: boolean;
};

export function hasFMPremiumAccess({
  planStatus,
  referralsCount,
  isInvested = false,
  trialActive = false,
}: FMAccessState) {
  return (
    planStatus === "pro" ||
    trialActive ||
    isInvested ||
    referralsCount >= FM_REFERRAL_UNLOCK_COUNT
  );
}

export function hasFMInvestedDashboard(access: Pick<UserAccess, "isInvested" | "plan" | "trialActive">) {
  return access.isInvested || access.trialActive || access.plan === "pro";
}

export function getEffectivePlanStatus(access: FMAccessState): PlanStatus {
  return hasFMPremiumAccess(access) ? "pro" : "free";
}

export function getFMUnlockLabel(access: FMAccessState) {
  if (access.planStatus === "pro") {
    return "Pro active";
  }

  if (access.referralsCount >= FM_REFERRAL_UNLOCK_COUNT) {
    return "Referral unlock active";
  }

  return `Pro or ${Math.max(FM_REFERRAL_UNLOCK_COUNT - access.referralsCount, 0)} referrals left`;
}
