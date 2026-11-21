"use client";

import { getSupabaseBrowserClient } from "./supabase";

export const AUTH_USER_ID_CACHE_KEY = "fm-auth-user-id";
export const PROFILE_STORAGE_KEY = "fm-profile";

export const DRAFT_STORAGE_KEYS = [
  "fm-intake",
  "fm-state",
  "fm-base-state",
  "fm-history",
  "fm-completed",
  "fm-structured-intake",
  "fm-inference-input",
  "fm_record_context_v1",
  "fm_support_packet_v1",
  "fm_trackers_v1",
  "fm_partners_v1",
  "fm-outcome-events",
  "fm-gate-a-draft-v1",
] as const;

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getScopedStorageKey(userId: string, key: string) {
  return `fm:user:${userId}:${key}`;
}

export function getStoredAuthUserId() {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(AUTH_USER_ID_CACHE_KEY);
}

export function setStoredAuthUserId(userId: string | null) {
  if (!canUseStorage()) {
    return;
  }

  if (userId) {
    window.localStorage.setItem(AUTH_USER_ID_CACHE_KEY, userId);
    return;
  }

  window.localStorage.removeItem(AUTH_USER_ID_CACHE_KEY);
}

export function loadScopedStorageValue(key: string) {
  if (!canUseStorage()) {
    return null;
  }

  const userId = getStoredAuthUserId();

  if (userId) {
    const scoped = window.localStorage.getItem(getScopedStorageKey(userId, key));
    if (scoped !== null) {
      return scoped;
    }
  }

  return window.localStorage.getItem(key);
}

export function saveScopedStorageValue(key: string, value: string) {
  if (!canUseStorage()) {
    return;
  }

  const userId = getStoredAuthUserId();

  if (userId) {
    window.localStorage.setItem(getScopedStorageKey(userId, key), value);
    return;
  }

  window.localStorage.setItem(key, value);
}

export function removeScopedStorageValue(key: string) {
  if (!canUseStorage()) {
    return;
  }

  const userId = getStoredAuthUserId();

  if (userId) {
    window.localStorage.removeItem(getScopedStorageKey(userId, key));
    return;
  }

  window.localStorage.removeItem(key);
}

export function removeDraftStorageValue(key: string) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(key);
}

export function hydrateDraftStorageToUserScope(userId: string) {
  if (!canUseStorage()) {
    return false;
  }

  let hydrated = false;

  for (const key of DRAFT_STORAGE_KEYS) {
    const draftValue = window.localStorage.getItem(key);
    const scopedKey = getScopedStorageKey(userId, key);
    const existingScopedValue = window.localStorage.getItem(scopedKey);

    if (draftValue && !existingScopedValue) {
      window.localStorage.setItem(scopedKey, draftValue);
      hydrated = true;
    }
  }

  return hydrated;
}

export async function hydrateDraftsForAuthenticatedUser() {
  const client = getSupabaseBrowserClient();

  if (!client) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    const {
      data: { user },
    } = await client.auth.getUser();

    window.clearTimeout(timeoutId);

    const userId = user?.id ?? null;
    setStoredAuthUserId(userId);

    if (userId) {
      hydrateDraftStorageToUserScope(userId);
    }

    return userId;
  } catch {
    return null;
  }
}
