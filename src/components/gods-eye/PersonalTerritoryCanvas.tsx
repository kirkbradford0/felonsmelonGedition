"use client";

import Link from "next/link";
import { useState } from "react";
import type {
  TerritoryLayerId,
  TerritoryNode,
} from "@/lib/gods-eye/resource-provider";

interface PersonalTerritoryCanvasProps {
  regionLabel: string;
  missionLabel: string;
  nodes: TerritoryNode[];
  activeLayers: TerritoryLayerId[];
  pinnedNodeIds: string[];
  onToggleLayer: (layer: TerritoryLayerId) => void;
  onSelectNode: (node: TerritoryNode) => void;
  onTogglePinNode: (nodeId: string) => void;
}

const LAYER_META: Record<
  TerritoryLayerId,
  { label: string; colorHex: string; dotClass: string }
> = {
  self_goals: {
    label: "Your Mission",
    colorHex: "#f97316",
    dotClass: "bg-[#f97316] ring-[#f97316]/30",
  },
  recovery_meetings: {
    label: "Recovery Meetings",
    colorHex: "#4ade80",
    dotClass: "bg-[#4ade80] ring-[#4ade80]/30",
  },
  appointments: {
    label: "Appointments",
    colorHex: "#facc15",
    dotClass: "bg-[#facc15] ring-[#facc15]/30",
  },
  job_opportunities: {
    label: "Job Opportunities",
    colorHex: "#60a5fa",
    dotClass: "bg-[#60a5fa] ring-[#60a5fa]/30",
  },
  housing_options: {
    label: "Housing",
    colorHex: "#fbbf24",
    dotClass: "bg-[#fbbf24] ring-[#fbbf24]/30",
  },
  support_network: {
    label: "Safe Support",
    colorHex: "#34d399",
    dotClass: "bg-[#34d399] ring-[#34d399]/30",
  },
  life_tools: {
    label: "Life Tools",
    colorHex: "#c084fc",
    dotClass: "bg-[#c084fc] ring-[#c084fc]/30",
  },
};

export default function PersonalTerritoryCanvas({
  regionLabel,
  missionLabel,
  nodes,
  activeLayers,
  pinnedNodeIds,
  onToggleLayer,
  onSelectNode,
  onTogglePinNode,
}: PersonalTerritoryCanvasProps) {
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const visibleNodes = nodes.filter((n) => activeLayers.includes(n.layer));
  const selectedNode =
    visibleNodes.find((n) => n.id === selectedNodeId) ?? visibleNodes[0] ?? null;

  function handleNodeClick(node: TerritoryNode) {
    setSelectedNodeId(node.id);
    onSelectNode(node);
  }

  return (
    <div className="space-y-4">
      {/* Layer Toggles & Geographic/List Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Territory map layers">
          {(Object.keys(LAYER_META) as TerritoryLayerId[]).map((layerId) => {
            const meta = LAYER_META[layerId];
            const active = activeLayers.includes(layerId);
            return (
              <button
                key={layerId}
                type="button"
                onClick={() => onToggleLayer(layerId)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                  active
                    ? "border-slate-600 bg-[#142030] text-white"
                    : "border-slate-800 bg-[#0b111a] text-slate-500 hover:text-slate-300"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? meta.colorHex : "#475569" }}
                />
                {meta.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-lg border border-slate-700 bg-[#0b111a] p-0.5 font-mono text-[10px]">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`rounded-md px-2.5 py-1 font-bold ${
              viewMode === "map" ? "bg-[#f97316] text-slate-950" : "text-slate-400"
            }`}
          >
            Territory Radar
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-md px-2.5 py-1 font-bold ${
              viewMode === "list" ? "bg-[#f97316] text-slate-950" : "text-slate-400"
            }`}
          >
            Accessible List ({visibleNodes.length})
          </button>
        </div>
      </div>

      {/* Main Territory Radar Canvas OR Accessible List View */}
      {viewMode === "map" ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#090f18]">
          <svg
            viewBox="0 0 800 440"
            className="block h-[330px] w-full sm:h-[380px]"
            role="img"
            aria-label={`Personal territory radar for ${regionLabel}`}
          >
            <defs>
              <radialGradient id="godsEyeGlow" cx="50%" cy="48%" r="45%">
                <stop offset="0%" stopColor="rgba(30, 82, 92, 0.42)" />
                <stop offset="65%" stopColor="rgba(16, 36, 52, 0.22)" />
                <stop offset="100%" stopColor="rgba(9, 15, 24, 0)" />
              </radialGradient>
            </defs>

            <rect width="800" height="440" fill="#090f18" />
            <rect width="800" height="440" fill="url(#godsEyeGlow)" />

            {/* City block grid mimicking mockup aesthetic */}
            {[80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
              <line
                key={`vx-${x}`}
                x1={x}
                y1={0}
                x2={x + (x > 400 ? -18 : 14)}
                y2={440}
                stroke="#162233"
                strokeWidth="3"
              />
            ))}
            {[65, 130, 200, 275, 345, 405].map((y) => (
              <line
                key={`hy-${y}`}
                x1={0}
                y1={y}
                x2={800}
                y2={y + 18}
                stroke="#162233"
                strokeWidth="3"
              />
            ))}

            {/* Corridor river curve matching visual language of reference design */}
            <path
              d="M -10 385 Q 150 320 265 340 T 520 285 T 815 170"
              fill="none"
              stroke="#1b4b63"
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.72"
            />

            {/* Concentric Situational-Awareness Radar Rings */}
            {[72, 132, 198].map((r) => (
              <circle
                key={`ring-${r}`}
                cx={400}
                cy={212}
                r={r}
                fill="none"
                stroke="#35536d"
                strokeWidth="1.25"
                strokeDasharray="4 6"
                opacity="0.75"
              />
            ))}

            {/* Dashed mission connector lines from center to visible nodes */}
            {visibleNodes.map((node) => {
              const nx = (node.mapX / 100) * 800;
              const ny = (node.mapY / 100) * 440;
              return (
                <line
                  key={`ray-${node.id}`}
                  x1={400}
                  y1={212}
                  x2={nx}
                  y2={ny}
                  stroke="#3b6e8c"
                  strokeWidth="1.2"
                  strokeDasharray="5 5"
                  opacity={selectedNode?.id === node.id ? "0.95" : "0.45"}
                />
              );
            })}

            {/* Center Mission Beacon */}
            <g>
              <circle cx={400} cy={212} r={26} fill="rgba(249, 115, 22, 0.16)" />
              <circle
                cx={400}
                cy={212}
                r={14}
                fill="#f97316"
                stroke="#fdba74"
                strokeWidth="3"
              />
              <text
                x={400}
                y={248}
                textAnchor="middle"
                fill="#fb923c"
                fontSize="14"
                fontWeight="800"
                letterSpacing="1.2"
                fontFamily="system-ui, sans-serif"
              >
                YOUR MISSION
              </text>
              <text
                x={400}
                y={264}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
              >
                {missionLabel.slice(0, 42)}
              </text>
            </g>

            {/* Interactive Territory Nodes */}
            {visibleNodes.map((node) => {
              const meta = LAYER_META[node.layer];
              const cx = (node.mapX / 100) * 800;
              const cy = (node.mapY / 100) * 440;
              const isSelected = selectedNode?.id === node.id;
              const isPinned = pinnedNodeIds.includes(node.id);
              const shortTitle =
                node.title.length > 24 ? `${node.title.slice(0, 22)}…` : node.title;

              return (
                <g
                  key={node.id}
                  onClick={() => handleNodeClick(node)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.title} (${meta.label})`}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 22 : 16}
                    fill={meta.colorHex}
                    opacity={isSelected ? "0.28" : "0.18"}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 9 : 7}
                    fill={meta.colorHex}
                    stroke={isSelected || isPinned ? "#ffffff" : "#0b111a"}
                    strokeWidth={isSelected ? "2.5" : "1.5"}
                  />
                  <text
                    x={cx}
                    y={cy - 14}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="system-ui, sans-serif"
                  >
                    {shortTitle}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0b111a]/95 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <span>PERSONAL TERRITORY // {regionLabel.toUpperCase()}</span>
            <span>CLICK ANY NODE TO INSPECT VERIFIED RESOURCE OR TOOL</span>
          </div>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {visibleNodes.map((node) => {
            const meta = LAYER_META[node.layer];
            const isSelected = selectedNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => handleNodeClick(node)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-[#f97316] bg-[#131d2b]"
                    : "border-slate-800 bg-[#0d1520] hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {node.verificationBadge}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">{node.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{node.scheduleSummary}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Resource Action Drawer */}
      {selectedNode && (
        <div className="rounded-2xl border border-slate-700 bg-[#101824] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                <span className="rounded bg-[#172536] px-2 py-0.5 font-bold text-[#f97316]">
                  {LAYER_META[selectedNode.layer].label}
                </span>
                <span className="rounded bg-slate-900 px-2 py-0.5 text-emerald-300">
                  Source: {selectedNode.verificationBadge}
                </span>
                <span className="text-slate-400">{selectedNode.cityRegion}</span>
              </div>
              <h4 className="text-base font-bold text-white">{selectedNode.title}</h4>
              <p className="text-xs text-slate-300">{selectedNode.organization}</p>
              <p className="text-xs text-slate-400">
                Schedule / Notes: {selectedNode.scheduleSummary}
              </p>
              <p className="text-[11px] text-slate-400">
                Eligibility &amp; Boundary: {selectedNode.eligibilityNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => onTogglePinNode(selectedNode.id)}
                className={`rounded-lg border px-3 py-1.5 font-bold ${
                  pinnedNodeIds.includes(selectedNode.id)
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-600 bg-slate-900 text-slate-200 hover:border-slate-400"
                }`}
              >
                {pinnedNodeIds.includes(selectedNode.id) ? "★ Pinned" : "☆ Pin to Plan"}
              </button>
              <Link
                href={selectedNode.actionRoute}
                className="rounded-lg bg-[#f97316] px-3.5 py-1.5 font-bold text-slate-950 hover:brightness-110"
              >
                {selectedNode.actionLabel} →
              </Link>
              {selectedNode.externalUrl && (
                <a
                  href={selectedNode.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-slate-200 hover:border-slate-400"
                >
                  Official Portal ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
