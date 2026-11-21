"use client";

import { useState } from "react";
import type { LifeMapZone, LifeMapZoneId } from "../../../lib/life-map/life-map-types";
import LifeMapZoneDetail from "./LifeMapZoneDetail";
import LifeMapZoneTile from "./LifeMapZoneTile";

type LifeMapCardProps = {
  onPrimaryCta?: () => void;
  zones: LifeMapZone[];
};

export default function LifeMapCard({ onPrimaryCta, zones }: LifeMapCardProps) {
  const [selectedZoneId, setSelectedZoneId] = useState<LifeMapZoneId | null>(null);
  const selectedZone = selectedZoneId
    ? zones.find((zone) => zone.id === selectedZoneId) ?? null
    : null;
  const urgentCount = zones.filter((zone) => zone.status === "red").length;

  return (
    <section
      aria-labelledby="life-map-title"
      className="rounded-lg border border-white/10 bg-[#111111] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#86efac]">Life Map</p>
          <h2 id="life-map-title" className="mt-2 text-2xl font-black text-white">
            This week&apos;s stability map
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">
            See which life areas are most unstable right now, then pick the next
            clear move.
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/40 px-4 py-3">
          <p className="text-sm font-semibold text-white">{urgentCount}</p>
          <p className="text-xs text-white/50">
            urgent {urgentCount === 1 ? "zone" : "zones"}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {zones.map((zone) => (
          <LifeMapZoneTile
            isSelected={selectedZoneId === zone.id}
            key={zone.id}
            onSelect={setSelectedZoneId}
            zone={zone}
          />
        ))}
      </div>

      <div className="mt-4">
        {selectedZone ? (
          <LifeMapZoneDetail
            onClose={() => setSelectedZoneId(null)}
            onPrimaryCta={onPrimaryCta}
            zone={selectedZone}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-white/10 bg-black/30 p-4 text-sm leading-6 text-white/55">
            Pick a zone to see why it matters and what to do next.
          </div>
        )}
      </div>
    </section>
  );
}
