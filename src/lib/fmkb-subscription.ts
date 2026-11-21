"use client";

import {
  loadScopedStorageValue,
  removeScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";
import { getSessionAccessToken } from "./supabase";
import type { FMTrialPhase } from "./fm-trial";
import type { FMSubscriptionStatus } from "./fm-trial";

export type PlanStatus = "free" | "pro";
export type UserAccess = {
  exportUnlocked: boolean;
  plan: PlanStatus;
  isInvested: boolean;
  trialActive: boolean;
  trialDaysRemaining: number;
  trialEndsAt: string | null;
  trialPhase: FMTrialPhase;
  subscriptionStatus: FMSubscriptionStatus;
  hasPaymentMethod: boolean;
};

const PLAN_STORAGE_KEY = "fm-plan";
const ACCESS_STORAGE_KEY = "fm-access";

const DEFAULT_ACCESS: UserAccess = {
  exportUnlocked: false,
  plan: "free",
  isInvested: false,
  trialActive: false,
  trialDaysRemaining: 0,
  trialEndsAt: null,
  trialPhase: "none",
  subscriptionStatus: "none",
  hasPaymentMethod: false,
};

function normalizeAccess(data: Partial<UserAccess> | null | undefined): UserAccess {
  const plan = data?.plan === "pro" ? "pro" : "free";

  return {
    exportUnlocked: Boolean(data?.exportUnlocked),
    plan,
    isInvested: Boolean(data?.isInvested) || plan === "pro",
    trialActive: Boolean(data?.trialActive),
    trialDaysRemaining:
      typeof data?.trialDaysRemaining === "number" ? data.trialDaysRemaining : 0,
    trialEndsAt: data?.trialEndsAt ?? null,
    trialPhase: data?.trialPhase ?? "none",
    subscriptionStatus: data?.subscriptionStatus ?? "none",
    hasPaymentMethod: Boolean(data?.hasPaymentMethod),
  };
}

export function getCachedUserPlan(): PlanStatus {
  const access = getCachedUserAccess();
  return access.plan;
}

export function getCachedUserAccess(): UserAccess {
  if (typeof window === "undefined") {
    return DEFAULT_ACCESS;
  }

  const raw = loadScopedStorageValue(ACCESS_STORAGE_KEY);

  if (raw) {
    try {
      return normalizeAccess(JSON.parse(raw) as Partial<UserAccess>);
    } catch {
      return DEFAULT_ACCESS;
    }
  }

  const plan = loadScopedStorageValue(PLAN_STORAGE_KEY);
  return normalizeAccess({
    plan: plan === "pro" ? "pro" : "free",
    isInvested: plan === "pro",
  });
}

export function getUserPlan(): PlanStatus {
  return getCachedUserPlan();
}

export function cacheUserAccess(access: UserAccess) {
  if (typeof window === "undefined") {
    return;
  }

  saveScopedStorageValue(ACCESS_STORAGE_KEY, JSON.stringify(access));
  saveScopedStorageValue(PLAN_STORAGE_KEY, access.plan);
}

export function cacheUserPlan(plan: PlanStatus) {
  cacheUserAccess({
    ...getCachedUserAccess(),
    plan,
    isInvested: plan === "pro" ? true : getCachedUserAccess().isInvested,
  });
}

export function setUserPlan(plan: PlanStatus) {
  cacheUserPlan(plan);
}

export function clearCachedUserPlan() {
  if (typeof window === "undefined") {
    return;
  }

  removeScopedStorageValue(PLAN_STORAGE_KEY);
  removeScopedStorageValue(ACCESS_STORAGE_KEY);
}

async function loadAccessFromApi(token: string | null) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  const response = await fetch("/api/stripe/plan", {
    cache: "no-store",
    credentials: "include",
    signal: controller.signal,
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });

  window.clearTimeout(timeoutId);

  if (!response.ok) {
    throw new Error("Unable to load plan.");
  }

  const data = (await response.json()) as Partial<UserAccess>;
  const access = normalizeAccess(data);
  cacheUserAccess(access);
  return access;
}

export async function fetchUserPlan() {
  try {
    const token = await getSessionAccessToken();
    const access = await loadAccessFromApi(token);
    return access.plan;
  } catch {
    return getCachedUserPlan();
  }
}

export async function fetchUserAccess(): Promise<UserAccess> {
  try {
    const token = await getSessionAccessToken();
    return await loadAccessFromApi(token);
  } catch {
    return getCachedUserAccess();
  }
}