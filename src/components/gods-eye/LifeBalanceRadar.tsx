"use client";

import type { GodsEyeLifeRadarScores } from "@/lib/gods-eye/context-types";

interface LifeBalanceRadarProps {
  scores: GodsEyeLifeRadarScores;
  onChangeScore: (key: keyof GodsEyeLifeRadarScores, value: number) => void;
}

const AXES: Array<{ key: keyof GodsEyeLifeRadarScores; label: string; angleDeg: number }> = [
  { key: "employment", label: "Employment", angleDeg: -90 },
  { key: "recovery", label: "Recovery", angleDeg: -30 },
  { key: "supportNetwork", label: "Support", angleDeg: 30 },
  { key: "housing", label: "Housing", angleDeg: 90 },
  { key: "finances", label: "Finances", angleDeg: 150 },
  { key: "legalSupervision", label: "Legal / Prep", angleDeg: 210 },
];

function polarPoint(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(2)),
  };
}

export default function LifeBalanceRadar({ scores, onChangeScore }: LifeBalanceRadarProps) {
  const cx = 130;
  const cy = 130;
  const maxR = 92;

  const polygonPoints = AXES.map((axis) => {
    const val = Math.max(0, Math.min(100, scores[axis.key])) / 100;
    const pt = polarPoint(cx, cy, maxR * val, axis.angleDeg);
    return `${pt.x},${pt.y}`;
  }).join(" ");

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#101824] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#f97316]">
            Life Balance Radar (Self-Reported Stability Snapshot)
          </p>
          <h3 className="mt-1 text-base font-bold text-white">
            Where You Stand Today — Editable Anytime
          </h3>
        </div>
        <span className="font-mono text-xs text-slate-400">0–100 self-calibrated</span>
      </div>

      <div className="mt-4 grid items-center gap-6 md:grid-cols-[260px_1fr]">
        <div className="flex justify-center">
          <svg
            viewBox="0 0 260 260"
            className="h-60 w-60"
            role="img"
            aria-label="Life Balance 6-axis radar chart"
          >
            {[0.25, 0.5, 0.75, 1].map((ring) => {
              const pts = AXES.map((axis) => {
                const pt = polarPoint(cx, cy, maxR * ring, axis.angleDeg);
                return `${pt.x},${pt.y}`;
              }).join(" ");
              return (
                <polygon
                  key={ring}
                  points={pts}
                  fill="none"
                  stroke="#1f2c3f"
                  strokeWidth="1"
                />
              );
            })}

            {AXES.map((axis) => {
              const outer = polarPoint(cx, cy, maxR, axis.angleDeg);
              const labelPt = polarPoint(cx, cy, maxR + 18, axis.angleDeg);
              return (
                <g key={axis.key}>
                  <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#243449" strokeWidth="1" />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#cbd5e1"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            <polygon
              points={polygonPoints}
              fill="rgba(249, 115, 22, 0.24)"
              stroke="#f97316"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {AXES.map((axis) => {
            const val = scores[axis.key];
            return (
              <label
                key={axis.key}
                className="rounded-xl border border-slate-800 bg-[#0b111a] p-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{axis.label}</span>
                  <span className="font-mono font-bold text-[#f97316]">{val}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={val}
                  onChange={(e) => onChangeScore(axis.key, Number(e.currentTarget.value))}
                  className="mt-2 w-full accent-[#f97316]"
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
