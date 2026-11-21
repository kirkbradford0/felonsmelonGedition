"use client";

import type { FMTodaysFocusItem, FMStatusLevel } from "../../types/fm-dashboard";

type FMTodaysFocusCardProps = {
  items: FMTodaysFocusItem[];
  onNavigate: (href: string) => void;
  statusLevel: FMStatusLevel;
};

function getStatusLabel(statusLevel: FMStatusLevel) {
  if (statusLevel === "high_pressure") {
    return "High pressure";
  }

  if (statusLevel === "attention") {
    return "Needs attention";
  }

  if (statusLevel === "stable") {
    return "Stable";
  }

  return "Still learning";
}

export default function FMTodaysFocusCard({
  items,
  onNavigate,
  statusLevel,
}: FMTodaysFocusCardProps) {
  const primary = items.find((item) => item.priority === "primary") ?? items[0];
  const secondary = items.filter((item) => item.id !== primary?.id).slice(0, 3);

  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
            Today
          </p>
          <h2 className="mt-2 text-2xl font-black text-white">Today's Focus</h2>
          <p className="mt-3 text-sm leading-7 text-white/65">
            The next best moves are based on what FM currently sees as your biggest
            pressure points and progress opportunities.
          </p>
        </div>
        <span className="rounded-md border border-[#00ff41]/25 bg-[#111318] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#e8c96d]">
          {getStatusLabel(statusLevel)}
        </span>
      </div>

      {primary ? (
        <div className="mt-5 rounded-lg border border-[#00ff41]/25 bg-[#111318] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
            Do this first
          </p>
          <p className="mt-3 text-lg font-black text-white">{primary.label}</p>
          <p className="mt-2 text-sm leading-6 text-white/70">{primary.description}</p>
          {primary.href ? (
            <button
              className="mt-4 rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black"
              onClick={() => onNavigate(primary.href ?? "#")}
              type="button"
            >
              Open
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3">
        {secondary.length ? (
          secondary.map((item) => (
            <div
              className="flex flex-col gap-3 rounded-md border border-white/10 bg-black/35 p-4 sm:flex-row sm:items-center sm:justify-between"
              key={item.id}
            >
              <div>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="mt-1 text-sm leading-6 text-white/60">{item.description}</p>
              </div>
              {item.href ? (
                <button
                  className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white"
                  onClick={() => onNavigate(item.href ?? "#")}
                  type="button"
                >
                  Open
                </button>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-md border border-white/10 bg-black/35 p-4 text-sm text-white/55">
            No urgent next moves are loaded yet.
          </p>
        )}
      </div>
    </section>
  );
}
