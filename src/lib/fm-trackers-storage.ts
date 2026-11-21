"use client";

import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";

export type FMTracker = {
  id: string;
  label: string;
  startDate: string;
  goalLabel: string;
  accent: "melon" | "gold" | "blue" | "red";
  createdAt: string;
  updatedAt: string;
};

export const FM_TRACKERS_STORAGE_KEY = "fm_trackers_v1";

const DEFAULT_TRACKERS: FMTracker[] = [
  {
    id: "days-active-in-fm",
    label: "Days active in FM",
    startDate: "",
    goalLabel: "Count the days you keep showing up to the system.",
    accent: "melon",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "days-since-last-arrest",
    label: "Days since last arrest",
    startDate: "",
    goalLabel: "Keep the streak visible and turn clean time into proof.",
    accent: "melon",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "sobriety-days",
    label: "Sobriety days",
    startDate: "",
    goalLabel: "Track steady days, meetings, treatment, or clean choices.",
    accent: "blue",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "days-employed",
    label: "Days employed",
    startDate: "",
    goalLabel: "Show work stability and follow-through over time.",
    accent: "gold",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "days-on-plan",
    label: "Days on current plan",
    startDate: "",
    goalLabel: "Keep momentum alive between check-ins.",
    accent: "red",
    createdAt: "",
    updatedAt: "",
  },
];

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function stampDefaultTrackers() {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  return DEFAULT_TRACKERS.map((tracker) => ({
    ...tracker,
    startDate: tracker.id === "days-active-in-fm" ? today : tracker.startDate,
    createdAt: now,
    updatedAt: now,
  }));
}

function normalizeTracker(value: Partial<FMTracker>, fallback: FMTracker): FMTracker {
  const now = new Date().toISOString();
  const accent =
    value.accent === "melon" ||
    value.accent === "gold" ||
    value.accent === "blue" ||
    value.accent === "red"
      ? value.accent
      : fallback.accent;

  return {
    id: value.id || fallback.id,
    label: value.label || fallback.label,
    startDate: value.startDate || "",
    goalLabel: value.goalLabel || fallback.goalLabel,
    accent,
    createdAt: value.createdAt || fallback.createdAt || now,
    updatedAt: value.updatedAt || fallback.updatedAt || now,
  };
}

export function getDefaultFMTrackers() {
  return stampDefaultTrackers();
}

export function loadFMTrackers() {
  if (!canUseStorage()) {
    return getDefaultFMTrackers();
  }

  const defaults = getDefaultFMTrackers();
  const fallbackById = new Map(defaults.map((tracker) => [tracker.id, tracker]));

  try {
    const raw = loadScopedStorageValue(FM_TRACKERS_STORAGE_KEY);

    if (!raw) {
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<FMTracker>[];
    const saved = Array.isArray(parsed) ? parsed : [];
    const normalizedSaved = saved
      .filter((tracker) => typeof tracker.id === "string" && tracker.id)
      .map((tracker) =>
        normalizeTracker(
          tracker,
          fallbackById.get(tracker.id ?? "") ?? defaults[0],
        ),
      );
    const savedIds = new Set(normalizedSaved.map((tracker) => tracker.id));
    const missingDefaults = defaults.filter((tracker) => !savedIds.has(tracker.id));

    return [...normalizedSaved, ...missingDefaults];
  } catch {
    return defaults;
  }
}

export function saveFMTrackers(trackers: FMTracker[]) {
  if (!canUseStorage()) {
    return;
  }

  saveScopedStorageValue(FM_TRACKERS_STORAGE_KEY, JSON.stringify(trackers));
}
