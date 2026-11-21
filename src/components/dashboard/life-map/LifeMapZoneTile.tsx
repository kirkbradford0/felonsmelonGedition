"use client";

import { LIFE_MAP_STATUS_LABELS } from "../../../lib/life-map/life-map-state";
import type { LifeMapZone, LifeMapZoneId } from "../../../lib/life-map/life-map-types";

type LifeMapZoneTileProps = {
  isSelected: boolean;
  onSelect: (zoneId: LifeMapZoneId) => void;
  zone: LifeMapZone;
};

const STATUS_STYLES = {
  red: {
    border: "border-[#ef4444]/55",
    dot: "bg-[#ef4444]",
    chip: "border-[#ef4444]/45 bg-[#450a0a]/60 text-[#fecaca]",
  },
  yellow: {
    border: "border-[#eab308]/55",
    dot: "bg-[#eab308]",
    chip: "border-[#eab308]/45 bg-[#422006]/60 text-[#fde68a]",
  },
  green: {
    border: "border-[#22c55e]/50",
    dot: "bg-[#22c55e]",
    chip: "border-[#22c55e]/40 bg-[#052e16]/60 text-[#bbf7d0]",
  },
  gray: {
    border: "border-white/15",
    dot: "bg-[#94a3b8]",
    chip: "border-white/15 bg-white/5 text-white/60",
  },
};

export default function LifeMapZoneTile({
  isSelected,
  onSelect,
  zone,
}: LifeMapZoneTileProps) {
  const styles = STATUS_STYLES[zone.status];

  return (
    <button
      aria-pressed={isSelected}
      className={[
        "min-h-[142px] rounded-lg border bg-black/45 p-4 text-left transition",
        "hover:bg-black/70 focus:outline-none focus:ring-2 focus:ring-[#00ff41]/70",
        isSelected ? "ring-2 ring-[#00ff41]/65" : "",
        styles.border,
      ].join(" ")}
      onClick={() => onSelect(zone.id)}
      type="button"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-base font-black text-white">{zone.title}</span>
        <span
          className={`inline-flex items-center gap-2 rounded-md border px-2 py-1 text-xs font-semibold ${styles.chip}`}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${styles.dot}`} />
          {LIFE_MAP_STATUS_LABELS[zone.status]}
        </span>
      </span>

      <span className="mt-4 block text-2xl font-black text-white">
        {zone.activeCount}
      </span>
      <span className="mt-1 block text-xs font-semibold text-white/50">
        active {zone.activeCount === 1 ? "item" : "items"}
      </span>
      <span className="mt-3 block text-sm leading-5 text-white/70">
        {zone.summary}
      </span>
    </button>
  );
}
