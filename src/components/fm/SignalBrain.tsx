"use client";

import { useId, useMemo } from "react";
import { describeSparkySignal, getSparkySignalPresentation } from "../../lib/coaches/sparky-signal";
import { FMMetaPill } from "./FMProductPrimitives";
import { useSparkySignal } from "./useSparkySignal";

type SignalBrainProps = {
  className?: string;
  compact?: boolean;
  score?: number;
  announcement?: string | null;
};

function SignalBrainIcon({
  score,
  auraOpacity,
  fillOpacity,
  clipPathId,
  pulse,
}: {
  score: number;
  auraOpacity: number;
  fillOpacity: number;
  clipPathId: string;
  pulse: boolean;
}) {
  const fillWidth = Math.max(4, Math.round((score / 100) * 30));
  const innerCenterOpacity = Math.min(1, 0.18 + score / 120);

  return (
    <div
      className={`relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-white/12 bg-[rgba(255,255,255,0.02)] ${
        pulse ? "fm-signal-pulse" : ""
      }`}
      style={{
        boxShadow: `0 0 0 1px rgba(255,255,255,0.06), 0 0 18px rgba(255, 90, 122, ${auraOpacity})`,
      }}
    >
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 32 32">
        <defs>
          <clipPath id={clipPathId}>
            <path d="M10.5 6.75C8.01 6.75 6 8.76 6 11.25c0 1.3.56 2.47 1.45 3.28-.63.82-1 1.84-1 2.94 0 2.49 2.01 4.5 4.5 4.5.33 0 .66-.03.97-.1.56 1.48 1.99 2.53 3.68 2.53 1.1 0 2.1-.41 2.86-1.1.76.69 1.76 1.1 2.86 1.1 1.69 0 3.12-1.05 3.68-2.53.31.07.64.1.97.1 2.49 0 4.5-2.01 4.5-4.5 0-1.1-.37-2.12-1-2.94.89-.81 1.45-1.98 1.45-3.28 0-2.49-2.01-4.5-4.5-4.5-1.06 0-2.02.36-2.79.96-.77-.6-1.73-.96-2.79-.96-1.1 0-2.1.41-2.86 1.1-.76-.69-1.76-1.1-2.86-1.1-1.06 0-2.02.36-2.79.96-.77-.6-1.73-.96-2.79-.96z" />
          </clipPath>
        </defs>
        <rect clipPath={`url(#${clipPathId})`} fill="#141414" height="32" width="32" />
        <rect
          clipPath={`url(#${clipPathId})`}
          fill="var(--fm-pink)"
          height="32"
          opacity={fillOpacity}
          width={fillWidth}
        />
        <circle
          clipPath={`url(#${clipPathId})`}
          cx="16"
          cy="15.5"
          fill="var(--fm-pink)"
          r={4.2 + score / 28}
          opacity={innerCenterOpacity}
        />
        <path
          d="M10.5 6.75C8.01 6.75 6 8.76 6 11.25c0 1.3.56 2.47 1.45 3.28-.63.82-1 1.84-1 2.94 0 2.49 2.01 4.5 4.5 4.5.33 0 .66-.03.97-.1.56 1.48 1.99 2.53 3.68 2.53 1.1 0 2.1-.41 2.86-1.1.76.69 1.76 1.1 2.86 1.1 1.69 0 3.12-1.05 3.68-2.53.31.07.64.1.97.1 2.49 0 4.5-2.01 4.5-4.5 0-1.1-.37-2.12-1-2.94.89-.81 1.45-1.98 1.45-3.28 0-2.49-2.01-4.5-4.5-4.5-1.06 0-2.02.36-2.79.96-.77-.6-1.73-.96-2.79-.96-1.1 0-2.1.41-2.86 1.1-.76-.69-1.76-1.1-2.86-1.1-1.06 0-2.02.36-2.79.96-.77-.6-1.73-.96-2.79-.96z"
          fill="none"
          opacity="0.78"
          stroke="rgba(255,255,255,0.42)"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeWidth="0.9"
        />
        <path
          d="M13.2 10.2c.8-.7 1.6-1 2.8-1m-4.4 4.1c1-.7 2.1-1 3.5-1m-5 4.6c1-.6 2.2-.8 3.5-.8m3.5-7.9c.8-.7 1.9-1 3.2-1m-1.6 4.3c1-.5 2.2-.8 3.5-.8m1.1 4.6c-.8-.6-1.9-.9-3.2-.9"
          fill="none"
          opacity={0.56 + score / 240}
          stroke="rgba(255,90,122,0.95)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="0.75"
        />
      </svg>
    </div>
  );
}

export default function SignalBrain({
  className = "",
  compact = false,
  score,
  announcement,
}: SignalBrainProps) {
  const liveSignal = useSparkySignal();
  const resolvedScore = score ?? liveSignal.score;
  const resolvedAnnouncement = announcement ?? liveSignal.announcement;
  const clipPathId = useId().replace(/:/g, "");

  const presentation = useMemo(
    () => getSparkySignalPresentation(resolvedScore),
    [resolvedScore],
  );

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border border-[var(--fm-border)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-left ${className}`}
      data-band={presentation.band}
    >
      <SignalBrainIcon
        auraOpacity={presentation.auraOpacity}
        clipPathId={clipPathId}
        fillOpacity={presentation.fillOpacity}
        pulse={presentation.pulse}
        score={resolvedScore}
      />
      <div className="min-w-0">
        <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.2em] text-[var(--fm-muted)]">
          Signal
        </p>
        <p className="text-sm font-black text-white">{describeSparkySignal(resolvedScore)}</p>
      </div>
      {!compact && resolvedAnnouncement ? (
        <FMMetaPill tone={presentation.statusTone === "pink" ? "pink" : "melon"}>
          {resolvedAnnouncement}
        </FMMetaPill>
      ) : null}
    </div>
  );
}
