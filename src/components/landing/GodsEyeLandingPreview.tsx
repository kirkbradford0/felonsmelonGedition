"use client";

import Link from "next/link";
import { useState } from "react";

type DemoNodeId =
  | "life_tools"
  | "recovery_meeting"
  | "job_opportunity"
  | "appointment"
  | "safe_support";

interface DemoNode {
  id: DemoNodeId;
  label: string;
  x: number;
  y: number;
  color: string;
  detail: string;
  href: string;
  ctaLabel: string;
  metricGroup: "opportunities" | "appointments" | "support";
}

const DEMO_NODES: DemoNode[] = [
  {
    id: "life_tools",
    label: "Life tools",
    x: 300,
    y: 74,
    color: "#c084fc",
    detail: "9-Inning CBT resets, daily check-in habit loops, and practical worksheets.",
    href: "/tools",
    ctaLabel: "Explore life tools",
    metricGroup: "support",
  },
  {
    id: "recovery_meeting",
    label: "Recovery meeting",
    x: 126,
    y: 134,
    color: "#4ade80",
    detail: "Peer support & intensive treatment blocks protected inside your weekly schedule.",
    href: "/recovery-vault",
    ctaLabel: "Open recovery vault",
    metricGroup: "support",
  },
  {
    id: "job_opportunity",
    label: "Job opportunity",
    x: 434,
    y: 134,
    color: "#60a5fa",
    detail: "Fair-chance employer matches, resume translation, and work-readiness scripts.",
    href: "/job-board",
    ctaLabel: "View work tools",
    metricGroup: "opportunities",
  },
  {
    id: "appointment",
    label: "Appointment",
    x: 156,
    y: 306,
    color: "#facc15",
    detail: "Probation, court dates, and verified obligation reminders organized in one place.",
    href: "/checkin",
    ctaLabel: "Open daily check-in",
    metricGroup: "appointments",
  },
  {
    id: "safe_support",
    label: "Safe support",
    x: 464,
    y: 296,
    color: "#34d399",
    detail: "Trusted contacts, stabilization resources, and verified community doors.",
    href: "/resources",
    ctaLabel: "Browse support doors",
    metricGroup: "support",
  },
];

const METRICS = [
  {
    id: "opportunities" as const,
    value: "3",
    label: "Opportunities",
    focusNode: "job_opportunity" as DemoNodeId,
  },
  {
    id: "appointments" as const,
    value: "2",
    label: "Appointments",
    focusNode: "appointment" as DemoNodeId,
  },
  {
    id: "support" as const,
    value: "4",
    label: "Support resources",
    focusNode: "safe_support" as DemoNodeId,
  },
];

const ACTION_TILES = [
  { label: "Recovery tools", href: "/recovery-vault", icon: "diamond" as const },
  { label: "Stability center", href: "/app/gods-eye", icon: "shield" as const },
  { label: "Find work", href: "/job-board", icon: "briefcase" as const },
  { label: "My narrative", href: "/interview", icon: "doc" as const },
  { label: "Support network", href: "/resources", icon: "users" as const },
  { label: "Next best move", href: "/app/gods-eye?init=1", icon: "compass" as const },
];

function ActionTileIcon({ kind }: { kind: (typeof ACTION_TILES)[number]["icon"] }) {
  const common = "h-4 w-4 shrink-0 text-[#f59e0b]";
  switch (kind) {
    case "diamond":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
          <path d="M2 9h20" />
        </svg>
      );
    case "shield":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <circle cx="12" cy="11" r="2.5" />
        </svg>
      );
    case "briefcase":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case "doc":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 9h8M8 13h8M8 17h5" />
        </svg>
      );
    case "users":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M16 14.5c2.6.5 4.5 2.7 4.5 5.5" />
        </svg>
      );
    case "compass":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" />
        </svg>
      );
  }
}

export default function GodsEyeLandingPreview() {
  const [selectedNodeId, setSelectedNodeId] = useState<DemoNodeId | null>(null);
  const selectedNode = DEMO_NODES.find((node) => node.id === selectedNodeId) ?? null;

  return (
    <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#1f2c3f] bg-[#0c121d] p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-5">
      {/* Top Command Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f59e0b]">
            FELONS MELON // GOD&apos;S EYE
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
            Your world. Reimagined.
          </h2>
          <p className="mt-0.5 text-xs text-[#8b9bb4]">Personal recovery command center</p>
        </div>
        <span className="shrink-0 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
          Stable
        </span>
      </div>

      {/* Interactive Radar / Territory Map */}
      <div className="relative mt-4 overflow-hidden rounded-xl border border-[#1a2638] bg-[#0a1019]">
        <svg
          viewBox="0 0 600 420"
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Felons Melon God's Eye interactive territory preview"
        >
          <defs>
            <radialGradient id="fmLandingRadarGlow" cx="50%" cy="48%" r="48%">
              <stop offset="0%" stopColor="rgba(29, 78, 92, 0.35)" />
              <stop offset="62%" stopColor="rgba(16, 36, 52, 0.18)" />
              <stop offset="100%" stopColor="rgba(10, 16, 25, 0)" />
            </radialGradient>
          </defs>

          <rect width="600" height="420" fill="#0a1019" />
          <rect width="600" height="420" fill="url(#fmLandingRadarGlow)" />

          {/* Dark city street grid */}
          {[55, 118, 182, 245, 310, 375, 440, 505, 560].map((x) => (
            <line
              key={`grid-v-${x}`}
              x1={x}
              y1={0}
              x2={x + (x > 300 ? -14 : 12)}
              y2={420}
              stroke="#1a2739"
              strokeWidth="4"
            />
          ))}
          {[56, 118, 182, 248, 314, 372].map((y) => (
            <line
              key={`grid-h-${y}`}
              x1={0}
              y1={y}
              x2={600}
              y2={y + 14}
              stroke="#1a2739"
              strokeWidth="4"
            />
          ))}

          {/* Teal corridor / river sweep */}
          <path
            d="M -10 375 Q 115 305 190 326 T 395 270 T 615 170"
            fill="none"
            stroke="#1d546b"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.72"
          />

          {/* Concentric dashed radar rings */}
          {[72, 134, 196].map((r) => (
            <circle
              key={`ring-${r}`}
              cx={300}
              cy={204}
              r={r}
              fill="none"
              stroke="#35516a"
              strokeWidth="1.25"
              strokeDasharray="4 6"
              opacity="0.82"
            />
          ))}

          {/* Dashed connector paths matching mockup geometry */}
          <polyline
            points="300,204 205,134 126,134"
            fill="none"
            stroke="#3b6e8c"
            strokeWidth="1.25"
            strokeDasharray="5 5"
            opacity={selectedNodeId === "recovery_meeting" ? "1" : "0.65"}
          />
          {DEMO_NODES.filter((node) => node.id !== "recovery_meeting").map((node) => (
            <line
              key={`ray-${node.id}`}
              x1={300}
              y1={204}
              x2={node.x}
              y2={node.y}
              stroke="#3b6e8c"
              strokeWidth="1.25"
              strokeDasharray="5 5"
              opacity={selectedNodeId === node.id ? "1" : "0.55"}
            />
          ))}

          {/* Center Beacon: YOUR MISSION */}
          <g
            onClick={() => setSelectedNodeId(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedNodeId(null);
              }
            }}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Center beacon: Your Mission (reset selection)"
          >
            <circle cx={300} cy={204} r={28} fill="rgba(245, 158, 11, 0.16)" />
            <circle
              cx={300}
              cy={204}
              r={15}
              fill="#f59e0b"
              stroke="#fdba74"
              strokeWidth="3"
            />
            <text
              x={300}
              y={242}
              textAnchor="middle"
              fill="#f59e0b"
              fontSize="16"
              fontWeight="800"
              letterSpacing="1"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              YOUR MISSION
            </text>
          </g>

          {/* Outer Territory Nodes */}
          {DEMO_NODES.map((node) => {
            const isSelected = selectedNodeId === node.id;
            return (
              <g
                key={node.id}
                onClick={() =>
                  setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
                  }
                }}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Preview node: ${node.label}`}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 22 : 16}
                  fill={node.color}
                  opacity={isSelected ? "0.32" : "0.18"}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 9 : 7.5}
                  fill={node.color}
                  stroke={isSelected ? "#ffffff" : "#0a1019"}
                  strokeWidth={isSelected ? "2.5" : "1.5"}
                />
                <text
                  x={node.x}
                  y={node.y - 18}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="14.5"
                  fontWeight="600"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {node.label}
                </text>
              </g>
            );
          })}

          {/* Map Watermark */}
          <text
            x={18}
            y={398}
            fill="#7d8fa8"
            fontSize="11"
            fontWeight="600"
            letterSpacing="0.8"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            PERSONAL TERRITORY // DEMO
          </text>
        </svg>
      </div>

      {/* Metrics Row (3 cards) */}
      <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:gap-3">
        {METRICS.map((metric) => {
          const isFocused = selectedNode?.metricGroup === metric.id;
          return (
            <button
              key={metric.id}
              type="button"
              onClick={() =>
                setSelectedNodeId((prev) =>
                  prev === metric.focusNode ? null : metric.focusNode,
                )
              }
              className={`min-w-0 rounded-xl border p-3 text-left transition ${
                isFocused
                  ? "border-[#f59e0b]/70 bg-[#182438]"
                  : "border-[#1f2d42] bg-[#131d2d] hover:border-[#f59e0b]/40"
              }`}
            >
              <p className="text-lg font-bold leading-none text-[#f59e0b] sm:text-xl">
                {metric.value}
              </p>
              <p className="mt-1.5 truncate text-[11px] font-medium text-[#9fb0c8] sm:text-xs">
                {metric.label}
              </p>
            </button>
          );
        })}
      </div>

      {/* Briefing Card */}
      <div className="mt-3.5 rounded-xl border border-[#1f2d42] bg-[#131d2d] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg
              className="h-4 w-4 shrink-0 text-[#f59e0b]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="2" fill="currentColor" />
              <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.5 9.5 0 0 0 0 13M18.5 5.5a9.5 9.5 0 0 1 0 13" />
            </svg>
            <h3 className="text-sm font-bold text-white">Sparky // Mission briefing</h3>
          </div>
          {selectedNode ? (
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="font-mono text-[11px] font-semibold text-[#f59e0b] hover:underline"
            >
              Reset
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#b8c4d4] sm:text-sm">
          You&apos;ve identified employment, recovery and stable housing as your priorities.
          I&apos;ve organized your available resources around those goals. Here&apos;s where we can
          start today.
        </p>
        {selectedNode ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2a3b55] bg-[#0d1522] px-3 py-2 text-xs">
            <p className="min-w-0 flex-1 text-[#d7e2f0]">
              <strong className="text-[#f59e0b]">{selectedNode.label}:</strong>{" "}
              {selectedNode.detail}
            </p>
            <Link
              href={selectedNode.href}
              className="shrink-0 font-semibold text-[#f59e0b] hover:underline"
            >
              {selectedNode.ctaLabel} →
            </Link>
          </div>
        ) : null}
      </div>

      {/* Bottom Action Grid (2 columns x 3 rows) */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        {ACTION_TILES.map((tile) => (
          <Link
            key={tile.label}
            href={tile.href}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-[#1f2d42] bg-[#131d2d] px-3 py-2.5 text-xs font-medium text-[#d7e2f0] transition hover:border-[#f59e0b]/50 hover:bg-[#19263a] hover:text-white sm:text-sm"
          >
            <ActionTileIcon kind={tile.icon} />
            <span className="truncate">{tile.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
