import type { Referral } from "../types/fmkb-referral";
import { getUserPlan } from "./fmkb-subscription";

const REFERRAL_KEY = "fm-referrals";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function generateReferralCode() {
  return `FM-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

export function getAllReferrals() {
  if (!canUseStorage()) {
    return [] as Referral[];
  }

  return JSON.parse(
    window.localStorage.getItem(REFERRAL_KEY) ?? "[]",
  ) as Referral[];
}

function saveAllReferrals(referrals: Referral[]) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(REFERRAL_KEY, JSON.stringify(referrals));
}

export function createReferralForUser(userId: string) {
  const existing = getReferral(userId);
  if (existing) {
    return existing;
  }

  const referral: Referral = {
    code: generateReferralCode(),
    ownerUserId: userId,
    referralsCount: 0,
    rewards: {},
    createdAt: new Date().toISOString(),
  };

  const all = getAllReferrals();
  all.push(referral);
  saveAllReferrals(all);
  return referral;
}

export function getReferral(userId: string) {
  return getAllReferrals().find((referral) => referral.ownerUserId === userId);
}

export function applyReferralReward(userId: string, count: number) {
  const plan = getUserPlan();

  if (plan === "pro") {
    if (count >= 5) {
      return {
        freeMonth: true,
      };
    }

    return {};
  }

  return {
    printDiscount: count >= 1,
    proDiscount: count >= 5,
  };
}

export function incrementReferralCount(code: string) {
  const referrals = getAllReferrals();
  let updatedReferral: Referral | null = null;

  const updated = referrals.map((referral) => {
    if (referral.code !== code) {
      return referral;
    }

    const referralsCount = referral.referralsCount + 1;
    updatedReferral = {
      ...referral,
      referralsCount,
      rewards: applyReferralReward(referral.ownerUserId, referralsCount),
    };

    return updatedReferral;
  });

  saveAllReferrals(updated);
  return updatedReferral;
}
