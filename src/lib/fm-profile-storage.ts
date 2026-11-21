"use client";

import type { FMUserProfile } from "../types/fm-profile";
import {
  PROFILE_STORAGE_KEY,
  getStoredAuthUserId,
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";

export function getDefaultFMUserProfile(userId = ""): FMUserProfile {
  return {
    userId,
    fullName: "",
    preferredName: "",
    phone: "",
    contactEmail: "",
    updatedAt: "",
  };
}

export function loadFMUserProfile() {
  const userId = getStoredAuthUserId();
  const raw = loadScopedStorageValue(PROFILE_STORAGE_KEY);

  if (!raw) {
    return getDefaultFMUserProfile(userId ?? "");
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FMUserProfile>;

    return {
      ...getDefaultFMUserProfile(userId ?? parsed.userId ?? ""),
      ...parsed,
      userId: userId ?? parsed.userId ?? "",
    };
  } catch {
    return getDefaultFMUserProfile(userId ?? "");
  }
}

export function saveFMUserProfile(profile: Partial<FMUserProfile>) {
  const current = loadFMUserProfile();
  const next: FMUserProfile = {
    ...current,
    ...profile,
    userId: getStoredAuthUserId() ?? current.userId,
    updatedAt: new Date().toISOString(),
  };

  saveScopedStorageValue(PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}
