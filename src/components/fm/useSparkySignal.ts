"use client";

import { useEffect, useRef, useState } from "react";
import {
  FM_EVENT_BREADCRUMB_EVENT,
  type FMEventBreadcrumb,
} from "../../lib/fm-event-breadcrumbs";
import {
  advanceSparkySignalState,
  getInitialSparkySignalState,
  SPARKY_SIGNAL_STORAGE_KEY,
  type SparkySignalState,
} from "../../lib/coaches/sparky-signal";

type SparkySignalView = SparkySignalState & {
  announcement: string | null;
};

function readStoredSignalState() {
  if (typeof window === "undefined") {
    return getInitialSparkySignalState();
  }

  try {
    const rawValue = window.localStorage.getItem(SPARKY_SIGNAL_STORAGE_KEY);

    if (!rawValue) {
      return getInitialSparkySignalState();
    }

    const parsed = JSON.parse(rawValue) as Partial<SparkySignalState>;
    const clampScore = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
    const clampCount = (value: number) => Math.max(0, Math.round(value));
    return {
      ...getInitialSparkySignalState(),
      ...parsed,
      score:
        typeof parsed.score === "number"
          ? clampScore(parsed.score)
          : getInitialSparkySignalState().score,
      streakDays:
        typeof parsed.streakDays === "number"
          ? clampCount(parsed.streakDays)
          : getInitialSparkySignalState().streakDays,
      meaningfulInteractionCount:
        typeof parsed.meaningfulInteractionCount === "number"
          ? clampCount(parsed.meaningfulInteractionCount)
          : getInitialSparkySignalState().meaningfulInteractionCount,
      moduleSignalCount:
        typeof parsed.moduleSignalCount === "number"
          ? clampCount(parsed.moduleSignalCount)
          : getInitialSparkySignalState().moduleSignalCount,
      lastDelta:
        typeof parsed.lastDelta === "number" ? parsed.lastDelta : getInitialSparkySignalState().lastDelta,
      lastMeaningfulAt:
        typeof parsed.lastMeaningfulAt === "string" ? parsed.lastMeaningfulAt : null,
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === "string" ? parsed.lastUpdatedAt : null,
      lastSource: typeof parsed.lastSource === "string" ? parsed.lastSource : null,
    };
  } catch {
    return getInitialSparkySignalState();
  }
}

function storeSignalState(state: SparkySignalView) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const { announcement, ...persisted } = state;
    void announcement;
    window.localStorage.setItem(SPARKY_SIGNAL_STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Storage can fail in private mode or locked-down sessions. Ignore it.
  }
}

export function useSparkySignal() {
  const [state, setState] = useState<SparkySignalView>(() => ({
    ...readStoredSignalState(),
    announcement: null,
  }));
  const announcementTimerRef = useRef<number | null>(null);

  useEffect(() => {
    storeSignalState(state);
  }, [state]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const onBreadcrumb = (event: Event) => {
      const detail = (event as CustomEvent<FMEventBreadcrumb>).detail;

      if (!detail) {
        return;
      }

      setState((current) => {
        const next = advanceSparkySignalState(current, detail);

        if (next.score > current.score) {
          if (announcementTimerRef.current) {
            window.clearTimeout(announcementTimerRef.current);
          }

          announcementTimerRef.current = window.setTimeout(() => {
            setState((snapshot) =>
              snapshot.announcement ? { ...snapshot, announcement: null } : snapshot,
            );
            announcementTimerRef.current = null;
          }, 2400);

          return {
            ...next,
            announcement: "Signal strengthened",
          };
        }

        return {
          ...next,
          announcement: current.announcement,
        };
      });
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== SPARKY_SIGNAL_STORAGE_KEY || !event.newValue) {
        return;
      }

      try {
        const parsed = JSON.parse(event.newValue) as Partial<SparkySignalState>;
        setState((current) => ({
          ...current,
          ...parsed,
          announcement: current.announcement,
        }));
      } catch {
        // Ignore malformed cross-tab signal state.
      }
    };

    window.addEventListener(FM_EVENT_BREADCRUMB_EVENT, onBreadcrumb as EventListener);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(FM_EVENT_BREADCRUMB_EVENT, onBreadcrumb as EventListener);
      window.removeEventListener("storage", onStorage);
      if (announcementTimerRef.current) {
        window.clearTimeout(announcementTimerRef.current);
        announcementTimerRef.current = null;
      }
    };
  }, []);

  return state;
}
