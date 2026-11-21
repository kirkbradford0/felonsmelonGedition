"use client";

import { LIFE_MAP_STATUS_LABELS } from "../../../lib/life-map/life-map-state";
import type { LifeMapZone } from "../../../lib/life-map/life-map-types";

type LifeMapZoneDetailProps = {
  onClose: () => void;
  onPrimaryCta?: () => void;
  zone: LifeMapZone;
};

const STATUS_DOT_CLASSES = {
  red: "bg-[#ef4444]",
  yellow: "bg-[#eab308]",
  green: "bg-[#22c55e]",
  gray: "bg-[#94a3b8]",
};

const ACTION_KIND_LABELS = {
  primary: "Primary",
  secondary: "Secondary",
  support: "Support",
};

export default function LifeMapZoneDetail({
  onClose,
  onPrimaryCta,
  zone,
}: LifeMapZoneDetailProps) {
  return (
    <aside
      aria-label={`${zone.title} Life Map detail`}
      className="rounded-lg border border-white/10 bg-[#080808] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span
              className={`h-3 w-3 rounded-full ${STATUS_DOT_CLASSES[zone.status]}`}
            />
            <p className="text-sm font-semibold text-white/60">
              {LIFE_MAP_STATUS_LABELS[zone.status]}
            </p>
          </div>
          <h3 className="mt-3 text-2xl font-black text-white">{zone.title}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
            {zone.summary}
          </p>
        </div>

        <button
          className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white/65 transition hover:border-white/25 hover:text-white"
          onClick={onClose}
          type="button"
        >
          Close
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border border-white/10 bg-black/45 p-4">
          <p className="text-sm font-semibold text-white">Why it matters</p>
          <p className="mt-3 text-sm leading-6 text-white/70">
            {zone.whyItMatters}
          </p>
          {zone.relatedSignals?.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {zone.relatedSignals.map((signal) => (
                <span
                  className="rounded-md border border-[#22c55e]/25 bg-[#052e16]/45 px-2 py-1 text-xs font-semibold text-[#bbf7d0]"
                  key={signal}
                >
                  {signal}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border border-white/10 bg-black/45 p-4">
          <p className="text-sm font-semibold text-white">Next actions</p>
          <ul className="mt-3 space-y-3">
            {zone.actions.map((action) => (
              <li
                className="flex items-start justify-between gap-3 rounded-md border border-white/10 bg-[#111111] p-3"
                key={action.id}
              >
                <span className="text-sm leading-5 text-white/80">
                  {action.label}
                </span>
                <span className="shrink-0 rounded-md border border-white/10 px-2 py-1 text-xs font-semibold text-white/55">
                  {ACTION_KIND_LABELS[action.kind]}
                </span>
              </li>
            ))}
          </ul>

          <button
            className="mt-4 w-full rounded-md bg-[#00ff41] px-4 py-3 font-semibold text-black transition hover:bg-[#00e63a]"
            onClick={onPrimaryCta}
            type="button"
          >
            {zone.primaryCtaLabel}
          </button>
        </div>
      </div>
    </aside>
  );
}
