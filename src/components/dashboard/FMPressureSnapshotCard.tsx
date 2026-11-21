"use client";

import type { FMPressureItem } from "../../types/fm-dashboard";

type FMPressureSnapshotCardProps = {
  items: FMPressureItem[];
};

const SEVERITY_CLASSES: Record<FMPressureItem["severity"], string> = {
  low: "border-[#22c55e]/25 bg-[#052e16]/40 text-[#bbf7d0]",
  medium: "border-[#00ff41]/25 bg-[#111318] text-[#e8c96d]",
  high: "border-red-400/25 bg-red-950/35 text-red-200",
};

export default function FMPressureSnapshotCard({ items }: FMPressureSnapshotCardProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
        Pressure
      </p>
      <h2 className="mt-2 text-2xl font-black text-white">Pressure Snapshot</h2>
      <p className="mt-3 text-sm leading-7 text-white/65">
        These are the areas currently reducing flexibility or increasing pressure.
      </p>

      <div className="mt-5 grid gap-3">
        {items.length ? (
          items.map((item) => (
            <div className="rounded-md border border-white/10 bg-black/35 p-4" key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${SEVERITY_CLASSES[item.severity]}`}
                >
                  {item.severity}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-white/65">{item.description}</p>
              {item.actionHint ? (
                <p className="mt-2 text-xs leading-5 text-[#e8c96d]">{item.actionHint}</p>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-md border border-white/10 bg-black/35 p-4 text-sm leading-6 text-white/55">
            No major pressure signals added yet.
          </p>
        )}
      </div>
    </section>
  );
}
