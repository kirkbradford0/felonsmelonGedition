"use client";

import type { FMStatusLevel } from "../../types/fm-dashboard";

type FMTopStatusStripProps = {
  badges: string[];
  statusLevel: FMStatusLevel;
  statusSummary: string;
  userName?: string;
};

const STATUS_LABELS: Record<FMStatusLevel, string> = {
  stable: "Stable",
  attention: "Needs attention",
  high_pressure: "High pressure",
  unknown: "Still learning",
};

const STATUS_CLASSES: Record<FMStatusLevel, string> = {
  stable: "border-[#22c55e]/25 bg-[#052e16]/40 text-[#bbf7d0]",
  attention: "border-[#00ff41]/25 bg-[#111318] text-[#e8c96d]",
  high_pressure: "border-red-400/25 bg-red-950/35 text-red-200",
  unknown: "border-white/10 bg-black/35 text-white/55",
};

export default function FMTopStatusStrip({
  badges,
  statusLevel,
  statusSummary,
  userName,
}: FMTopStatusStripProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5 shadow-2xl shadow-black/30">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
            Your FM Dashboard
          </p>
          <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">
            {userName ? `Welcome back, ${userName}.` : "Your FM Dashboard"}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/65">
            {statusSummary}
          </p>
        </div>
        <span
          className={`w-fit rounded-md border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] ${STATUS_CLASSES[statusLevel]}`}
        >
          {STATUS_LABELS[statusLevel]}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {badges.map((badge) => (
          <span
            className="rounded-md border border-white/10 bg-black/35 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/55"
            key={badge}
          >
            {badge}
          </span>
        ))}
      </div>
    </section>
  );
}
