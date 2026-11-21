"use client";

import { useEffect, useMemo, useState } from "react";
import {
  loadFMTrackers,
  saveFMTrackers,
  type FMTracker,
} from "../../lib/fm-trackers-storage";

const DAY_MS = 24 * 60 * 60 * 1000;

const ACCENT_CLASSES: Record<FMTracker["accent"], string> = {
  melon: "border-[#00ff41]/30 bg-[#00ff41]/10 text-[#00ff41]",
  gold: "border-[#e8c96d]/30 bg-[#e8c96d]/10 text-[#e8c96d]",
  blue: "border-[#8db5ff]/30 bg-[#8db5ff]/10 text-[#8db5ff]",
  red: "border-[#ff6b7f]/30 bg-[#ff6b7f]/10 text-[#ff9aaa]",
};

function getTodayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function getDayCount(startDate: string) {
  if (!startDate) {
    return null;
  }

  const start = new Date(`${startDate}T00:00:00`);

  if (Number.isNaN(start.getTime())) {
    return null;
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return Math.max(0, Math.floor((todayStart.getTime() - start.getTime()) / DAY_MS));
}

function getTrackerStatus(days: number | null) {
  if (days === null) {
    return "Set the date";
  }

  if (days === 0) {
    return "Starts today";
  }

  if (days < 7) {
    return "First week";
  }

  if (days < 30) {
    return "Building";
  }

  if (days < 90) {
    return "Real momentum";
  }

  return "Proof-ready streak";
}

export default function FMCountdownTrackers() {
  const [trackers, setTrackers] = useState<FMTracker[]>([]);
  const [customLabel, setCustomLabel] = useState("");

  useEffect(() => {
    setTrackers(loadFMTrackers());
  }, []);

  const activeCount = useMemo(
    () => trackers.filter((tracker) => tracker.startDate).length,
    [trackers],
  );
  const longestStreak = useMemo(
    () =>
      trackers.reduce((longest, tracker) => {
        const days = getDayCount(tracker.startDate);

        return days === null ? longest : Math.max(longest, days);
      }, 0),
    [trackers],
  );

  const persist = (nextTrackers: FMTracker[]) => {
    setTrackers(nextTrackers);
    saveFMTrackers(nextTrackers);
  };

  const updateTracker = (id: string, updates: Partial<FMTracker>) => {
    persist(
      trackers.map((tracker) =>
        tracker.id === id
          ? {
              ...tracker,
              ...updates,
              updatedAt: new Date().toISOString(),
            }
          : tracker,
      ),
    );
  };

  const addCustomTracker = () => {
    const label = customLabel.trim();

    if (!label) {
      return;
    }

    const now = new Date().toISOString();
    persist([
      ...trackers,
      {
        id: `custom-${crypto.randomUUID()}`,
        label,
        startDate: getTodayInputValue(),
        goalLabel: "Track something that matters enough to come back for.",
        accent: "melon",
        createdAt: now,
        updatedAt: now,
      },
    ]);
    setCustomLabel("");
  };

  return (
    <section className="rounded-3xl border border-[#00ff41]/20 bg-[#111318] p-6 shadow-2xl shadow-black/40">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
            Countdowns + Trackers
          </p>
          <h2 className="mt-3 text-2xl font-black text-white">
            Make the comeback visible.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70">
            Track streaks people care about: clean time, no new arrests, work stability, and the plan you are following now.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white/70">
          <span className="font-semibold text-[#00ff41]">{activeCount}</span> active streaks
          <span className="mx-2 text-white/25">/</span>
          longest <span className="font-semibold text-[#e8c96d]">{longestStreak}</span> days
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[1.35rem] border border-[#e8c96d]/25 bg-[#e8c96d]/10 p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold leading-5 text-white">Longest streak</p>
            <span className="shrink-0 rounded-full border border-[#e8c96d]/30 bg-black/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e8c96d]">
              Derived
            </span>
          </div>
          <p className="mt-5 text-4xl font-black text-white">{longestStreak.toLocaleString()}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">
            days
          </p>
          <p className="mt-4 text-sm leading-6 text-white/60">
            FM counts the highest active streak from the trackers you choose to fill in.
          </p>
        </article>
        {trackers.map((tracker) => {
          const days = getDayCount(tracker.startDate);

          return (
            <article
              className="rounded-[1.35rem] border border-white/10 bg-black/35 p-4"
              key={tracker.id}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold leading-5 text-white">{tracker.label}</p>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${ACCENT_CLASSES[tracker.accent]}`}
                >
                  {getTrackerStatus(days)}
                </span>
              </div>
              <p className="mt-5 text-4xl font-black text-white">
                {days === null ? "--" : days.toLocaleString()}
              </p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">
                days
              </p>
              <p className="mt-4 min-h-12 text-sm leading-6 text-white/60">
                {tracker.goalLabel}
              </p>
              <label className="mt-4 block">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
                  Start date
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  max={getTodayInputValue()}
                  onChange={(event) =>
                    updateTracker(tracker.id, {
                      startDate: event.currentTarget.value,
                    })
                  }
                  type="date"
                  value={tracker.startDate}
                />
              </label>
              <button
                className="mt-3 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-[#00ff41]/40 hover:text-white"
                onClick={() =>
                  updateTracker(tracker.id, {
                    startDate: getTodayInputValue(),
                  })
                }
                type="button"
              >
                Start today
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-[1.35rem] border border-white/10 bg-black/30 p-4 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
            Add another tracker
          </span>
          <input
            className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#00ff41]"
            onChange={(event) => setCustomLabel(event.currentTarget.value)}
            placeholder="Example: Days in housing, days on meds, gym streak"
            value={customLabel}
          />
        </label>
        <button
          className="rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
          disabled={!customLabel.trim()}
          onClick={addCustomTracker}
          type="button"
        >
          Add tracker
        </button>
      </div>
    </section>
  );
}
