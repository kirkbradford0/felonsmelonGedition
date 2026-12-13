"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ThreeColumnMembraneDashboard from "@/components/dashboard/ThreeColumnMembraneDashboard";
import TreatmentScheduleJuggler from "@/components/dashboard/TreatmentScheduleJuggler";
import LifeMapCard from "@/components/dashboard/life-map/LifeMapCard";
import RecoveryClearanceBoard from "@/components/recovery-vault/RecoveryClearanceBoard";
import ContextReviewGate from "@/components/gods-eye/ContextReviewGate";
import GodsEyeInitSequence from "@/components/gods-eye/GodsEyeInitSequence";
import LifeBalanceRadar from "@/components/gods-eye/LifeBalanceRadar";
import PersonalTerritoryCanvas from "@/components/gods-eye/PersonalTerritoryCanvas";
import { buildFMDashboardLifeMapZones } from "@/lib/fm-life-map-derivation";
import {
  buildApprovedEvidenceLinesFromClearance,
  formatContextSheetDownloadText,
  loadLivingInterviewContext,
  type LivingInterviewContextState,
} from "@/lib/fm-living-interview-context";
import { loadClearanceLedgerState } from "@/lib/recovery-vault/clearance-ledger";
import {
  loadClientSessionContext,
  saveClientSessionContextPatch,
} from "@/lib/fm-master-flow";
import {
  GODS_EYE_CONTEXT_STORAGE_KEY,
  applyFactReviewDecision,
  extractContextFromLivingInterview,
  type FactReviewDecision,
  type GodsEyeConsentScope,
  type GodsEyeContextSnapshot,
  type GodsEyeLifeRadarScores,
} from "@/lib/gods-eye/context-types";
import type { GodsEyeEventName } from "@/lib/gods-eye/event-contracts";
import { buildSparkyMissionBriefing } from "@/lib/gods-eye/mission-briefing";
import {
  GODS_EYE_MODES,
  ORDERED_GODS_EYE_MODES,
  type GodsEyeModeId,
} from "@/lib/gods-eye/modes";
import {
  defaultResourceProvider,
  type TerritoryLayerId,
  type TerritoryNode,
  type UtahReentryResourceRow,
} from "@/lib/gods-eye/resource-provider";

type CommandPanelTab = "overview" | "review" | "balance" | "schedule" | "narrative";

const ALL_LAYERS: TerritoryLayerId[] = [
  "self_goals",
  "recovery_meetings",
  "appointments",
  "job_opportunities",
  "housing_options",
  "support_network",
  "life_tools",
];

function downloadContextText(filename: string, text: string) {
  if (typeof window === "undefined") return;
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function GodsEyeCommandCenter() {
  const [living, setLiving] = useState<LivingInterviewContextState | null>(null);
  const [snapshot, setSnapshot] = useState<GodsEyeContextSnapshot>(() =>
    extractContextFromLivingInterview(null, loadClientSessionContext()),
  );
  const [dbRows, setDbRows] = useState<UtahReentryResourceRow[]>([]);
  const [approvedEvidenceLines, setApprovedEvidenceLines] = useState<string[]>([]);
  const [showInit, setShowInit] = useState(false);
  const [activeTab, setActiveTab] = useState<CommandPanelTab>("overview");
  const [activeLayers, setActiveLayers] = useState<TerritoryLayerId[]>(ALL_LAYERS);
  const [pinnedNodeIds, setPinnedNodeIds] = useState<string[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  function emitTelemetry(eventType: GodsEyeEventName, metadata?: Record<string, unknown>) {
    fetch("/api/gods-eye/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType, metadata }),
    }).catch(() => {
      // Non-blocking audit telemetry
    });
  }

  function persistLocalSnapshot(next: GodsEyeContextSnapshot) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(GODS_EYE_CONTEXT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("init") === "1") {
      setShowInit(true);
      emitTelemetry("gods_eye_initialized", { via: "interview_handoff" });
    }

    const livingCtx = loadLivingInterviewContext();
    const masterCtx = loadClientSessionContext();
    setLiving(livingCtx);
    setApprovedEvidenceLines(
      buildApprovedEvidenceLinesFromClearance(loadClearanceLedgerState().entries),
    );

    let hydrated = extractContextFromLivingInterview(livingCtx, masterCtx);
    try {
      const savedRaw = window.localStorage.getItem(GODS_EYE_CONTEXT_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as Partial<GodsEyeContextSnapshot>;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.facts)) {
          hydrated = {
            ...hydrated,
            ...parsed,
            // Preserve open-case flush protection if newly detected
            openCaseFlushed: Boolean(hydrated.openCaseFlushed || parsed.openCaseFlushed),
            openCaseNotice: hydrated.openCaseNotice || parsed.openCaseNotice || null,
          };
        }
      }
    } catch {
      // Ignore malformed local snapshot
    }

    setSnapshot(hydrated);
    const modeCfg = GODS_EYE_MODES[hydrated.operatingMode] ?? GODS_EYE_MODES.full_time_work_push;
    setActiveLayers(modeCfg.defaultLayers);

    fetch(`/api/gods-eye/context?city=${encodeURIComponent(hydrated.regionLabel)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return;
        const payload = (await res.json()) as {
          ok?: boolean;
          storageMode?: "supabase_rls" | "local_pilot_fallback";
          dbResources?: UtahReentryResourceRow[];
          facts?: GodsEyeContextSnapshot["facts"];
          consents?: GodsEyeContextSnapshot["consents"] | null;
        };
        if (Array.isArray(payload.dbResources)) {
          setDbRows(payload.dbResources);
        }
        setSnapshot((prev) => {
          const next: GodsEyeContextSnapshot = {
            ...prev,
            storageMode: payload.storageMode ?? prev.storageMode,
            consents: payload.consents ?? prev.consents,
            facts:
              Array.isArray(payload.facts) && payload.facts.length > 0
                ? payload.facts
                : prev.facts,
          };
          persistLocalSnapshot(next);
          return next;
        });
      })
      .catch(() => {
        // Offline / local pilot mode continues uninterrupted
      });
  }, []);

  const territoryNodes = useMemo(
    () =>
      defaultResourceProvider.discover({
        regionLabel: snapshot.regionLabel,
        goals: snapshot.goals,
        obstacles: snapshot.obstacles,
        dbRows,
      }),
    [dbRows, snapshot.obstacles, snapshot.goals, snapshot.regionLabel],
  );

  const briefing = useMemo(
    () => buildSparkyMissionBriefing(snapshot, territoryNodes),
    [snapshot, territoryNodes],
  );

  const lifeMapZones = useMemo(
    () =>
      buildFMDashboardLifeMapZones(
        {
          focus: snapshot.goals[0] || "Stabilize recovery & steady income",
          plan: snapshot.goals.length > 0 ? snapshot.goals : ["Confirm today's plan", "Review resources"],
          completed: snapshot.goals.map(() => false),
          coherence: Math.round(
            (snapshot.radar.employment +
              snapshot.radar.recovery +
              snapshot.radar.housing +
              snapshot.radar.supportNetwork) /
              4,
          ),
          risk: Math.round(snapshot.supportNeedLevel * 10),
          state: briefing.modeConfig.statusBadge,
          intent: briefing.modeConfig.label,
        },
        null,
      ),
    [briefing.modeConfig.label, briefing.modeConfig.statusBadge, snapshot.goals, snapshot.radar, snapshot.supportNeedLevel],
  );

  function handleModeSwitch(modeId: GodsEyeModeId) {
    const modeCfg = GODS_EYE_MODES[modeId];
    setSnapshot((prev) => {
      const next: GodsEyeContextSnapshot = {
        ...prev,
        operatingMode: modeId,
        isCrisis: modeId === "grounding_crisis" ? true : false,
        isBadDay: modeId === "grounding_crisis" ? true : false,
        supportNeedLevel:
          modeId === "grounding_crisis" ? Math.max(8, prev.supportNeedLevel) : Math.min(6, prev.supportNeedLevel),
        updatedAtIso: new Date().toISOString(),
      };
      persistLocalSnapshot(next);
      return next;
    });
    setActiveLayers(modeCfg.defaultLayers);
    if (modeId !== "grounding_crisis") {
      saveClientSessionContextPatch({ userMode: modeId, isCrisis: false, isBadDay: false });
    } else {
      saveClientSessionContextPatch({ isCrisis: true, isBadDay: true });
      emitTelemetry("gods_eye_grounding_escalated", { mode: modeId });
    }
    emitTelemetry("gods_eye_mode_switched", { mode: modeId });
  }

  function handleSupportDialChange(level: number) {
    const highSupport = level >= 8;
    setSnapshot((prev) => {
      const next: GodsEyeContextSnapshot = {
        ...prev,
        supportNeedLevel: level,
        isCrisis: highSupport,
        operatingMode: highSupport ? "grounding_crisis" : prev.operatingMode === "grounding_crisis" ? "full_time_work_push" : prev.operatingMode,
        updatedAtIso: new Date().toISOString(),
      };
      persistLocalSnapshot(next);
      return next;
    });
    if (highSupport) {
      setActiveLayers(GODS_EYE_MODES.grounding_crisis.defaultLayers);
      emitTelemetry("gods_eye_grounding_escalated", { supportNeedLevel: level });
    }
  }

  function handleFactDecision(decision: FactReviewDecision) {
    setSnapshot((prev) => {
      const next = applyFactReviewDecision(prev, decision);
      persistLocalSnapshot(next);
      return next;
    });

    fetch("/api/gods-eye/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "review_fact", decision }),
    }).catch(() => {});

    const actionVerb =
      decision.action === "confirm"
        ? "Confirmed"
        : decision.action === "correct"
          ? "Updated"
          : decision.action === "decline"
            ? "Declined"
            : "Deleted";
    setStatusBanner(`${actionVerb} context item safely.`);
  }

  function handleConsentToggle(scope: GodsEyeConsentScope, granted: boolean) {
    setSnapshot((prev) => {
      const next: GodsEyeContextSnapshot = {
        ...prev,
        consents: { ...prev.consents, [scope]: granted },
        consentGranted: scope === "sensitive_collection" ? granted : prev.consentGranted,
        updatedAtIso: new Date().toISOString(),
      };
      persistLocalSnapshot(next);
      return next;
    });

    fetch("/api/gods-eye/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "set_consent", scope, granted }),
    }).catch(() => {});
  }

  function handleToggleLayer(layer: TerritoryLayerId) {
    setActiveLayers((prev) =>
      prev.includes(layer) ? prev.filter((x) => x !== layer) : [...prev, layer],
    );
    emitTelemetry("gods_eye_layer_toggled", { layerId: layer });
  }

  function handleSelectNode(node: TerritoryNode) {
    emitTelemetry("gods_eye_resource_action_opened", {
      layerId: node.layer,
      resourceId: node.id,
    });
  }

  function handleTogglePinNode(nodeId: string) {
    setPinnedNodeIds((prev) =>
      prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId],
    );
    emitTelemetry("gods_eye_resource_saved", { resourceId: nodeId });
  }

  function handleRadarChange(key: keyof GodsEyeLifeRadarScores, value: number) {
    setSnapshot((prev) => {
      const next: GodsEyeContextSnapshot = {
        ...prev,
        radar: { ...prev.radar, [key]: value },
        updatedAtIso: new Date().toISOString(),
      };
      persistLocalSnapshot(next);
      return next;
    });
    emitTelemetry("gods_eye_radar_calibrated", { axis: key, score: value });
  }

  function handleExportContextSheet() {
    const freshEvidence = buildApprovedEvidenceLinesFromClearance(
      loadClearanceLedgerState().entries,
    );
    setApprovedEvidenceLines(freshEvidence);

    if (living) {
      const text = formatContextSheetDownloadText(living, freshEvidence);
      downloadContextText("felons-melon-gods-eye-context.txt", text);
    } else {
      const summary = [
        "FELONS MELON — GOD'S EYE MISSION CONTEXT EXPORT",
        `Member: ${snapshot.subjectDisplayName}`,
        `Region: ${snapshot.regionLabel}`,
        `Mission: ${snapshot.missionStatement || "(Not set yet)"}`,
        `Mode: ${briefing.modeConfig.label}`,
        `Milestones: ${snapshot.goals.join(" | ") || "None saved"}`,
        `Obstacles: ${snapshot.obstacles.join(" | ") || "None saved"}`,
        ...(freshEvidence.length > 0
          ? ["", "Documented Mission Evidence:", ...freshEvidence.map((l) => `  - ${l}`)]
          : []),
      ].join("\n");
      downloadContextText("felons-melon-gods-eye-context.txt", summary);
    }
    emitTelemetry("gods_eye_export_triggered", { format: "txt" });
    setStatusBanner("Downloaded mission context & proof sheet to your device.");
  }

  const missionSummaryLine =
    snapshot.missionStatement?.trim() ||
    snapshot.goals[0] ||
    `${snapshot.subjectDisplayName} · ${snapshot.regionLabel}`;

  return (
    <main className="min-h-screen bg-[#070b12] px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Command Header matching visual mockup */}
        <header className="rounded-2xl border border-slate-800 bg-[#0b111a] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#f97316]">
                FELONS MELON // GOD&apos;S EYE
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                Your world. Reimagined.
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Personal recovery command center · {snapshot.regionLabel} · Storage:{" "}
                <span className="font-mono text-slate-300">{snapshot.storageMode}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                {briefing.statusLabel}
              </span>
              <Link
                href="/app/dashboard"
                className="rounded-lg border border-slate-700 bg-[#111927] px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-slate-500"
              >
                Classic Dashboard
              </Link>
              <button
                type="button"
                onClick={handleExportContextSheet}
                className="rounded-lg bg-[#f97316] px-3.5 py-1.5 font-mono text-xs font-bold text-slate-950 hover:brightness-110"
              >
                Export Context Sheet ↓
              </button>
            </div>
          </div>

          {/* 6 Adaptive Modes + Self-Reported Support Dial */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap gap-1.5">
              {ORDERED_GODS_EYE_MODES.map((m) => {
                const active = briefing.modeConfig.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeSwitch(m.id)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      active
                        ? "border-[#f97316] bg-[#f97316]/15 text-[#fb923c]"
                        : "border-slate-800 bg-[#0d141f] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {m.shortTag}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0d141f] px-3 py-1.5 font-mono text-[11px]">
              <span className="text-slate-300">
                Support Dial (Self-Check):{" "}
                <strong className="text-[#f97316]">{snapshot.supportNeedLevel}/10</strong>
              </span>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={Math.round(snapshot.supportNeedLevel)}
                onChange={(e) => handleSupportDialChange(Number(e.currentTarget.value))}
                className="w-24 accent-[#f97316]"
              />
            </label>
          </div>

          {/* Sub-navigation Tabs */}
          <nav className="mt-4 flex flex-wrap gap-2 border-t border-slate-800/80 pt-3 font-mono text-xs">
            {(
              [
                { id: "overview", label: "01 · Mission Control" },
                {
                  id: "review",
                  label: `02 · Mission Review (${briefing.counts.pendingReviewFacts} pending)`,
                },
                { id: "balance", label: "03 · Mission Balance & Life Map" },
                { id: "schedule", label: "04 · Mission Plan & Evidence" },
                { id: "narrative", label: "05 · Mission Story & Membrane" },
              ] as Array<{ id: CommandPanelTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setApprovedEvidenceLines(
                    buildApprovedEvidenceLinesFromClearance(loadClearanceLedgerState().entries),
                  );
                }}
                className={`rounded-lg px-3 py-1.5 font-bold transition ${
                  activeTab === tab.id
                    ? "bg-white text-slate-950"
                    : "border border-slate-800 bg-[#0d141f] text-slate-300 hover:border-slate-600"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {statusBanner && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="font-mono text-[11px] text-emerald-300 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {showInit && (
          <GodsEyeInitSequence
            subjectDisplayName={snapshot.subjectDisplayName}
            regionLabel={snapshot.regionLabel}
            goalsCount={snapshot.goals.length}
            resourcesCount={territoryNodes.length}
            onComplete={() => setShowInit(false)}
          />
        )}

        {/* PANEL OVERVIEW: Matches Mockup Layout */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            {briefing.modeConfig.simplifiedGroundingOnly && (
              <div className="rounded-2xl border border-[#f97316]/50 bg-[#1a1310] p-5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#fb923c]">
                  Grounding / Bad Day Mode Active
                </p>
                <p className="mt-1.5 text-sm text-slate-200">{briefing.modeConfig.headline}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href="/app/safety-gate"
                    className="rounded-lg bg-[#f97316] px-3.5 py-2 font-mono text-xs font-bold text-slate-950"
                  >
                    Open 90-Second Grounding Reset →
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("full_time_work_push")}
                    className="rounded-lg border border-slate-600 px-3.5 py-2 font-mono text-xs text-slate-200"
                  >
                    Return to Full Mission View
                  </button>
                </div>
              </div>
            )}

            <PersonalTerritoryCanvas
              regionLabel={snapshot.regionLabel}
              missionLabel={missionSummaryLine}
              nodes={territoryNodes}
              activeLayers={activeLayers}
              pinnedNodeIds={pinnedNodeIds}
              onToggleLayer={handleToggleLayer}
              onSelectNode={handleSelectNode}
              onTogglePinNode={handleTogglePinNode}
            />

            {/* 3 KPI Cards matching mockup */}
            <section className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-[#101824] p-4">
                <p className="text-2xl font-black text-[#f97316]">
                  {briefing.counts.opportunities}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-300">Opportunities</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-[#101824] p-4">
                <p className="text-2xl font-black text-[#f97316]">
                  {briefing.counts.appointments}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-300">Appointments</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-[#101824] p-4">
                <p className="text-2xl font-black text-[#f97316]">
                  {briefing.counts.supportResources}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-300">Support resources</p>
              </div>
            </section>

            {/* Sparky // Mission briefing card */}
            <section className="rounded-2xl border border-slate-800 bg-[#101824] p-5">
              <p className="font-mono text-xs font-bold text-white">
                <span className="text-[#f97316]">((•))</span> Sparky // Mission briefing
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {briefing.briefingParagraph}
              </p>
              {briefing.nextMoves.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3">
                  {briefing.nextMoves.map((move) => (
                    <div
                      key={move.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b111a] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">{move.label}</p>
                        <p className="text-slate-400">{move.reason}</p>
                      </div>
                      {move.route.startsWith("#") ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab("review")}
                          className="rounded-lg bg-[#f97316]/15 px-3 py-1 font-mono font-bold text-[#fb923c]"
                        >
                          {move.ctaText} →
                        </button>
                      ) : (
                        <Link
                          href={move.route}
                          className="rounded-lg bg-[#f97316]/15 px-3 py-1 font-mono font-bold text-[#fb923c]"
                        >
                          {move.ctaText} →
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 6 Quick-Jump Command Buttons matching mockup */}
            <section className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setActiveTab("schedule")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>◈ Recovery tools &amp; schedule</span>
                <span className="font-mono text-xs text-slate-400">Open →</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("balance")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>◎ Stability center</span>
                <span className="font-mono text-xs text-slate-400">Radar →</span>
              </button>
              <Link
                href="/app/dashboard"
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>◫ Find work</span>
                <span className="font-mono text-xs text-slate-400">Dashboard →</span>
              </Link>
              <button
                type="button"
                onClick={() => setActiveTab("narrative")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>▤ My narrative</span>
                <span className="font-mono text-xs text-slate-400">Membrane →</span>
              </button>
              <Link
                href="/trusted-contact"
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>⊕ Support network</span>
                <span className="font-mono text-xs text-slate-400">Circle →</span>
              </Link>
              <button
                type="button"
                onClick={() => setActiveTab("review")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101824] px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-[#f97316]/60"
              >
                <span>◉ Next best move &amp; fact check</span>
                <span className="font-mono text-xs text-slate-400">Review →</span>
              </button>
            </section>
          </div>
        )}

        {activeTab === "review" && (
          <ContextReviewGate
            facts={snapshot.facts}
            consents={snapshot.consents}
            openCaseFlushed={snapshot.openCaseFlushed}
            openCaseNotice={snapshot.openCaseNotice}
            onFactDecision={handleFactDecision}
            onConsentToggle={handleConsentToggle}
          />
        )}

        {activeTab === "balance" && (
          <div className="space-y-6">
            <LifeBalanceRadar scores={snapshot.radar} onChangeScore={handleRadarChange} />
            <LifeMapCard
              zones={lifeMapZones}
              onPrimaryCta={() => setActiveTab("overview")}
            />
          </div>
        )}

        {activeTab === "schedule" && (
          <div className="space-y-6">
            <RecoveryClearanceBoard compact />
            <div className="rounded-2xl border border-slate-800 bg-[#101824] p-4 sm:p-6">
              <TreatmentScheduleJuggler
                onModeOrAttendanceChange={(patch) => {
                  if (patch.userMode) {
                    handleModeSwitch(patch.userMode);
                  }
                  emitTelemetry("gods_eye_schedule_updated", {
                    attendanceLogged: Boolean(patch.attendanceLogged),
                  });
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "narrative" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#101824] p-4">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#f97316]">
                  Narrative Studio &amp; 3-Column Privacy Membrane
                </p>
                <p className="text-xs text-slate-300">
                  Private recovery notes stay separate from employer and court documents.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/app/dossier"
                  className="rounded-lg border border-slate-600 px-3 py-1.5 font-mono text-xs text-white hover:border-[#f97316]"
                >
                  Open Editorial Dossier →
                </Link>
                <Link
                  href="/kit"
                  className="rounded-lg bg-[#f97316] px-3 py-1.5 font-mono text-xs font-bold text-slate-950"
                >
                  $79 Narrative Kit Direct →
                </Link>
              </div>
            </div>
            {approvedEvidenceLines.length > 0 && (
              <div className="rounded-2xl border border-emerald-500/35 bg-[#0b1518] p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Approved Mission Evidence Auto-Attached ({approvedEvidenceLines.length})
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Export-eligible entries from your Proof &amp; Clearance Ledger feed straight into your Mission Story (private recovery_core entries stay excluded).
                </p>
                <ul className="mt-2.5 space-y-1.5 font-mono text-[11px] text-slate-200">
                  {approvedEvidenceLines.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
              </div>
            )}
            <ThreeColumnMembraneDashboard />
          </div>
        )}
      </div>
    </main>
  );
}
