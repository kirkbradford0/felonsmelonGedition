"use client";

import { useEffect, useState } from "react";

interface GodsEyeInitSequenceProps {
  subjectDisplayName: string;
  regionLabel: string;
  goalsCount: number;
  resourcesCount: number;
  onComplete: () => void;
}

const SEQUENCE_STEPS = [
  "Locking user-centered privacy boundaries & zero-surveillance defaults...",
  "Mapping confirmed goals, recovery blocks, and stated obstacles...",
  "Scanning verified community portals & platform tools around your mission...",
  "Calibrating Sparky mission briefing & adaptive operating mode...",
] as const;

export default function GodsEyeInitSequence({
  subjectDisplayName,
  regionLabel,
  goalsCount,
  resourcesCount,
  onComplete,
}: GodsEyeInitSequenceProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setStepIdx(SEQUENCE_STEPS.length - 1);
      return;
    }

    const interval = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= SEQUENCE_STEPS.length - 1) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 650);

    const autoClose = window.setTimeout(() => {
      onComplete();
    }, 3100);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(autoClose);
    };
  }, [onComplete]);

  return (
    <section
      aria-label="God's Eye Initialization Sequence"
      className="rounded-2xl border border-[#f97316]/45 bg-[#0b111a] p-6 shadow-[0_0_50px_rgba(249,115,22,0.12)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#f97316]">
            FELONS MELON // GOD&apos;S EYE INITIALIZATION
          </p>
          <h2 className="mt-1 text-xl font-black text-white">
            Building {subjectDisplayName}&apos;s Personal Command Center ({regionLabel})
          </h2>
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white hover:border-[#f97316] hover:text-[#f97316]"
        >
          Enter Command Center →
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        {SEQUENCE_STEPS.map((label, idx) => {
          const active = idx <= stepIdx;
          return (
            <div
              key={label}
              className={`rounded-xl border p-3 transition-colors ${
                active
                  ? "border-[#f97316]/60 bg-[#131d2b] text-slate-100"
                  : "border-slate-800 bg-[#0d141f] text-slate-500"
              }`}
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f97316]">
                Stage 0{idx + 1} {active ? "· READY" : "· QUEUED"}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed">{label}</p>
            </div>
          );
        })}
      </div>

      <p className="mt-4 font-mono text-xs text-slate-400">
        {goalsCount} goal(s) · {resourcesCount} territory node(s) · User-controlled sharing only
      </p>
    </section>
  );
}
