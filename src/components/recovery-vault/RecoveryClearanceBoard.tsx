"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CLEARANCE_TOOLS,
  LEGAL_HEAT_RADAR_LEVELS,
  computeClearanceSummary,
  createInitialClearanceLedgerState,
  deleteClearanceEntry,
  formatClearanceProofExport,
  getClearanceTool,
  loadClearanceLedgerState,
  logClearanceEntry,
  saveClearanceLedgerState,
  setSupervisionRunwayMonths,
  toggleEntryPrivacyScope,
  type ClearanceLedgerState,
  type ClearanceToolId,
  type LegalHeatLevelId,
} from "@/lib/recovery-vault/clearance-ledger";

function downloadProofText(filename: string, content: string) {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RecoveryClearanceBoard({ compact = false }: { compact?: boolean }) {
  const [ledger, setLedger] = useState<ClearanceLedgerState>(() =>
    createInitialClearanceLedgerState(),
  );
  // Strictly ephemeral UI state: never written to localStorage, API, or exports.
  const [heatLevel, setHeatLevel] = useState<LegalHeatLevelId>("clear");
  const [activeToolId, setActiveToolId] = useState<ClearanceToolId>("clean_pass");
  const [noteInput, setNoteInput] = useState("");
  const [receiptRefInput, setReceiptRefInput] = useState("");
  const [hoursInput, setHoursInput] = useState(3);
  const [pressureInput, setPressureInput] = useState(3);
  const [banner, setBanner] = useState<{ tone: "emerald" | "amber"; text: string } | null>(null);

  useEffect(() => {
    setLedger(loadClearanceLedgerState());
  }, []);

  const summary = useMemo(() => computeClearanceSummary(ledger), [ledger]);
  const activeTool = useMemo(() => getClearanceTool(activeToolId), [activeToolId]);
  const activeHeat = useMemo(
    () => LEGAL_HEAT_RADAR_LEVELS.find((lvl) => lvl.id === heatLevel) ?? LEGAL_HEAT_RADAR_LEVELS[0],
    [heatLevel],
  );

  const runwayPct = Math.min(
    100,
    Math.round((summary.supervisionMonthsCleared / summary.supervisionTotalMonths) * 100),
  );

  function persist(next: ClearanceLedgerState) {
    setLedger(next);
    saveClearanceLedgerState(next);
  }

  function handleSelectTool(toolId: ClearanceToolId) {
    const def = getClearanceTool(toolId);
    setActiveToolId(toolId);
    if (typeof def.defaultHours === "number") setHoursInput(def.defaultHours);
    if (typeof def.defaultPressureLevel === "number") setPressureInput(def.defaultPressureLevel);
    setBanner(null);
  }

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = logClearanceEntry(ledger, {
      toolId: activeToolId,
      note: noteInput,
      receiptRef: receiptRefInput,
      hoursLogged: activeToolId === "treatment_session" ? hoursInput : undefined,
      pressureLevel: activeToolId === "pressure_check" ? pressureInput : undefined,
    });

    if (res.openCaseFlushed) {
      setNoteInput("");
      setReceiptRefInput("");
      setBanner({
        tone: "amber",
        text:
          res.openCaseNotice ??
          "Open-case wording detected and flushed without storing. Speak with licensed counsel first.",
      });
      return;
    }

    persist(res.state);
    setNoteInput("");
    setReceiptRefInput("");
    setBanner({
      tone: "emerald",
      text: `${activeTool.reframedTitle} banked on record (${res.entry?.receiptHash.slice(0, 12)}…).`,
    });
  }

  return (
    <section
      aria-label="Mission Proof and Clearance Ledger"
      className={`overflow-hidden rounded-2xl border border-[#1f2d42] bg-[#0c121d] text-slate-100 ${
        compact ? "p-4" : "p-4 sm:p-6"
      }`}
    >
      {/* Header + Export */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f2d42] pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f59e0b]">
            FELONS MELON // RECOVERY PROOF TOOLS
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-2xl">
            Mission Proof &amp; Clearance Ledger
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9fb0c8] sm:text-sm">
            Every clean pass, parole check-in, and job application you complete banks proof in your corner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/recovery-vault/modules"
            className="shrink-0 rounded-xl border border-[#2a3b55] bg-[#131d2d] px-3 py-2 font-mono text-xs font-bold text-white hover:border-[#f59e0b]"
          >
            Double-Barrel Chain →
          </Link>
          <button
            type="button"
            onClick={() => {
              downloadProofText(
                "felons-melon-clearance-proof.txt",
                formatClearanceProofExport(ledger),
              );
              setBanner({
                tone: "emerald",
                text: "Exported user-controlled proof ledger (recovery_core_private excluded).",
              });
            }}
            className="shrink-0 rounded-xl bg-[#f59e0b] px-3.5 py-2 font-mono text-xs font-bold text-slate-950 hover:brightness-110"
          >
            Export Proof Ledger ↓
          </button>
        </div>
      </div>

      {/* Ephemeral "How Hot Are You?" Legal Heat Radar */}
      <div
        className={`mt-4 rounded-xl border p-3.5 transition-colors sm:p-4 ${
          activeHeat.id === "hot_red"
            ? "border-[#ef4444]/70 bg-[#210d12]"
            : activeHeat.id === "warm"
              ? "border-[#f59e0b]/60 bg-[#1c160c]"
              : "border-[#1f2d42] bg-[#101826]"
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {/* Glowing Concentric Mini-Radar Dial */}
          <div className="flex shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 96 96"
              className="h-24 w-24"
              role="img"
              aria-label={`Legal Heat Radar: ${activeHeat.label}`}
            >
              <circle cx="48" cy="48" r="44" fill="#090e17" stroke="#1f2d42" strokeWidth="1.5" />
              <circle
                cx="48"
                cy="48"
                r="34"
                fill="none"
                stroke={activeHeat.colorHex}
                strokeWidth="1"
                strokeDasharray="3 4"
                opacity="0.45"
              />
              <circle
                cx="48"
                cy="48"
                r="22"
                fill="none"
                stroke={activeHeat.colorHex}
                strokeWidth="1"
                strokeDasharray="2 3"
                opacity="0.65"
              />
              <line x1="48" y1="6" x2="48" y2="90" stroke="#1f2d42" strokeWidth="1" />
              <line x1="6" y1="48" x2="90" y2="48" stroke="#1f2d42" strokeWidth="1" />
              <circle cx="48" cy="48" r="15" fill={activeHeat.ringColor} />
              <circle
                cx="48"
                cy="48"
                r="8"
                fill={activeHeat.colorHex}
                stroke="#090e17"
                strokeWidth="2"
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  How Hot Are You? · Legal Heat Radar
                </span>
                <span
                  className="rounded px-2 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: activeHeat.ringColor,
                    color: activeHeat.colorHex,
                  }}
                >
                  {activeHeat.shortBadge}
                </span>
              </div>
              <span className="rounded border border-slate-700 bg-[#090e17] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                EPHEMERAL · ZERO STORAGE
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select legal heat level">
              {LEGAL_HEAT_RADAR_LEVELS.map((lvl) => {
                const selected = heatLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setHeatLevel(lvl.id)}
                    aria-pressed={selected}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                      selected
                        ? "bg-[#090e17] text-white"
                        : "border-[#25364f] bg-[#131d2d] text-[#9fb0c8] hover:text-white"
                    }`}
                    style={
                      selected
                        ? { borderColor: lvl.colorHex, boxShadow: `0 0 12px ${lvl.ringColor}` }
                        : undefined
                    }
                  >
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: lvl.colorHex }}
                    />
                    {lvl.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs leading-relaxed text-slate-200">
              <strong style={{ color: activeHeat.colorHex }}>{activeHeat.headline}:</strong>{" "}
              {activeHeat.immediateMove}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {activeHeat.ctaHref.startsWith("#") ? (
                <a
                  href={activeHeat.ctaHref}
                  onClick={() => handleSelectTool("target_acquired")}
                  className="rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold text-slate-950 hover:brightness-110"
                  style={{ backgroundColor: activeHeat.colorHex }}
                >
                  {activeHeat.ctaLabel} →
                </a>
              ) : (
                <Link
                  href={activeHeat.ctaHref}
                  className="rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold text-slate-950 hover:brightness-110"
                  style={{ backgroundColor: activeHeat.colorHex }}
                >
                  {activeHeat.ctaLabel} →
                </Link>
              )}
              {activeHeat.id === "hot_red" ? (
                <button
                  type="button"
                  onClick={() => setHeatLevel("clear")}
                  className="rounded-lg border border-white/20 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-white/40"
                >
                  Clear Screen Now
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Live Ownership KPIs */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3">
          <p className="text-xl font-black text-[#4ade80]">{summary.cleanPassesBanked}</p>
          <p className="mt-1 text-[11px] font-medium text-[#9fb0c8]">Clean Passes Banked</p>
        </div>
        <div className="rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3">
          <p className="text-xl font-black text-[#f59e0b]">
            {summary.supervisionMonthsCleared} / {summary.supervisionTotalMonths}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#9fb0c8]">Months Cleared</p>
        </div>
        <div className="rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3">
          <p className="text-xl font-black text-[#60a5fa]">{summary.targetsAcquired}</p>
          <p className="mt-1 text-[11px] font-medium text-[#9fb0c8]">Targets Acquired</p>
        </div>
        <div className="rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3">
          <p className="text-xl font-black text-[#c084fc]">{summary.treatmentHoursBanked}h</p>
          <p className="mt-1 text-[11px] font-medium text-[#9fb0c8]">Structure Hours Banked</p>
        </div>
      </div>

      {/* Supervision Runway Bar */}
      <div className="mt-3 rounded-xl border border-[#1f2d42] bg-[#111927] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-white">
            Supervision Runway: {summary.supervisionMonthsCleared} cleared ·{" "}
            <span className="text-[#f59e0b]">
              {summary.supervisionRemainingMonths} month(s) remaining
            </span>
          </span>
          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9fb0c8]">
            <span>Total Months:</span>
            <input
              type="number"
              min={1}
              max={120}
              value={ledger.supervisionTotalMonths}
              onChange={(e) =>
                persist(setSupervisionRunwayMonths(ledger, Number(e.currentTarget.value)))
              }
              className="w-16 rounded-md border border-[#2a3b55] bg-[#0a1019] px-2 py-1 text-center text-white"
            />
          </label>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0a1019]">
          <div
            className="h-full rounded-full bg-[#f59e0b] transition-all"
            style={{ width: `${runwayPct}%` }}
          />
        </div>
      </div>

      {/* 7 Reframed Tools Grid */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {CLEARANCE_TOOLS.map((tool) => {
          const isSelected = activeToolId === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSelectTool(tool.id)}
              className={`min-w-0 rounded-xl border p-3 text-left transition ${
                isSelected
                  ? "border-[#f59e0b] bg-[#182438]"
                  : "border-[#1f2d42] bg-[#131d2d] hover:border-[#35516a]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: tool.accentHex }}
                />
                <span className="truncate font-mono text-[10px] text-[#8b9bb4]">
                  {tool.replacesLabel}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-white">{tool.reframedTitle}</p>
              <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#9fb0c8]">
                {tool.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Tool Quick-Log Form */}
      <form
        id="clearance-quick-log"
        onSubmit={handleLogSubmit}
        className="mt-4 rounded-xl border border-[#263854] bg-[#101826] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#f59e0b]">
              {activeTool.badgeEyebrow}
            </p>
            <h3 className="mt-0.5 text-base font-bold text-white">{activeTool.reframedTitle}</h3>
          </div>
          <span className="rounded-md border border-[#2a3b55] bg-[#0a1019] px-2.5 py-1 font-mono text-[10px] text-[#9fb0c8]">
            Default: {activeTool.defaultPrivacyScope === "recovery_core_private" ? "Private Core" : "Proof Eligible"}
          </span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-[#9fb0c8]">
            Milestone Note (Optional)
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.currentTarget.value)}
              placeholder={activeTool.placeholderNote}
              className="mt-1 w-full rounded-lg border border-[#25364f] bg-[#0a1019] px-3 py-2 text-xs text-white placeholder:text-[#5b6d88]"
            />
          </label>
          <label className="block text-xs text-[#9fb0c8]">
            Receipt / Confirmation / Role Ref (Optional)
            <input
              type="text"
              value={receiptRefInput}
              onChange={(e) => setReceiptRefInput(e.currentTarget.value)}
              placeholder="e.g., PO portal # / Employer name / Lab slip ID"
              className="mt-1 w-full rounded-lg border border-[#25364f] bg-[#0a1019] px-3 py-2 text-xs text-white placeholder:text-[#5b6d88]"
            />
          </label>
        </div>

        {activeToolId === "treatment_session" ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#9fb0c8]">
            <span>Block Hours:</span>
            {[1, 2, 3, 6].map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setHoursInput(hrs)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold ${
                  hoursInput === hrs
                    ? "border-[#c084fc] bg-[#c084fc]/20 text-white"
                    : "border-[#25364f] bg-[#0a1019] text-[#9fb0c8]"
                }`}
              >
                {hrs} hr{hrs > 1 ? "s" : ""}
              </button>
            ))}
          </div>
        ) : null}

        {activeToolId === "pressure_check" ? (
          <div className="mt-3 space-y-2 rounded-lg border border-[#25364f] bg-[#0a1019] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9fb0c8]">
                Self-Reported Pressure / Support Need:{" "}
                <strong className="font-mono text-[#fb923c]">{pressureInput}/10</strong>
              </span>
              {pressureInput >= 8 ? (
                <Link
                  href="/app/safety-gate"
                  className="font-mono text-[11px] font-bold text-[#fb923c] underline"
                >
                  Open 90-Second Grounding Reset →
                </Link>
              ) : null}
            </div>
            <input
              type="range"
              min={0}
              max={10}
              value={pressureInput}
              onChange={(e) => setPressureInput(Number(e.currentTarget.value))}
              className="w-full accent-[#f59e0b]"
            />
          </div>
        ) : null}

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#7d8fa8]">
            Saved locally on your device with SHA-256 timestamp digest.
          </span>
          <button
            type="submit"
            className="rounded-xl bg-[#4ade80] px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-slate-950 hover:brightness-110"
          >
            {activeTool.actionLabel} →
          </button>
        </div>
      </form>

      {banner ? (
        <div
          className={`mt-3 rounded-xl border px-4 py-2.5 text-xs ${
            banner.tone === "amber"
              ? "border-amber-400/50 bg-amber-950/30 text-amber-100"
              : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
          }`}
        >
          {banner.text}
        </div>
      ) : null}

      {/* Banked Proof Feed */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[#8b9bb4]">
          <span className="font-mono font-bold uppercase tracking-wider">
            Recent Proof Banked ({ledger.entries.length})
          </span>
          <span>Toggle privacy scope anytime</span>
        </div>

        {ledger.entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1f2d42] bg-[#0a1019] p-4 text-xs text-[#7d8fa8]">
            Nothing logged yet. Tap <strong>Bank Clean Pass</strong>, <strong>Clear This Month</strong>, or{" "}
            <strong>Log Target Acquired</strong> above to bank your first stamped milestone.
          </div>
        ) : (
          <div className="space-y-2">
            {ledger.entries.slice(0, compact ? 4 : 10).map((entry) => {
              const tool = getClearanceTool(entry.toolId);
              const isPrivate = entry.privacyScope === "recovery_core_private";
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span
                        className="rounded px-2 py-0.5 font-bold text-slate-950"
                        style={{ backgroundColor: tool.accentHex }}
                      >
                        {entry.badgeTitle}
                      </span>
                      <span className="text-[#8b9bb4]">
                        {entry.loggedAtIso.slice(0, 10)}
                      </span>
                      <span className="text-[#64748b]">
                        SHA-256: {entry.receiptHash.slice(0, 12)}
                      </span>
                      {entry.hoursLogged !== null ? (
                        <span className="text-[#c084fc]">{entry.hoursLogged} hrs</span>
                      ) : null}
                      {entry.pressureLevel !== null ? (
                        <span className="text-[#fb923c]">Check: {entry.pressureLevel}/10</span>
                      ) : null}
                    </div>
                    <p className="text-slate-100">{entry.note}</p>
                    {entry.receiptRef ? (
                      <p className="font-mono text-[10px] text-[#9fb0c8]">
                        Ref: {entry.receiptRef}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => persist(toggleEntryPrivacyScope(ledger, entry.id))}
                      className={`rounded-md border px-2 py-1 font-semibold ${
                        isPrivate
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-sky-500/40 bg-sky-500/15 text-sky-300"
                      }`}
                    >
                      {isPrivate ? "Private Core" : "Exportable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => persist(deleteClearanceEntry(ledger, entry.id))}
                      className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-rose-300 hover:bg-rose-500/20"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
