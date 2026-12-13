"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadLivingInterviewContext } from "@/lib/fm-living-interview-context";
import {
  loadClearanceLedgerState,
  logClearanceEntry,
  saveClearanceLedgerState,
} from "@/lib/recovery-vault/clearance-ledger";
import {
  COLLECTIVE_AWARENESS_FACTORS,
  FM_FOUNDATIONAL_DOCTRINE,
  GUIDING_PRINCIPLE_STARTERS,
  HONEST_DISCOMFORT_EMOTIONS,
  MISSION_PSYCHOLOGY_SPINE,
  NARRATIVE_ENGINE_STAGES,
  buildSafeChoiceReceiptFromChain,
  createInitialDoubleBarrelState,
  createSampleDoubleBarrelDraft,
  deleteDoubleBarrelChain,
  loadDoubleBarrelState,
  saveDoubleBarrelChain,
  saveDoubleBarrelState,
  type DoubleBarrelLedgerState,
  type DoubleBarrelPathway,
} from "@/lib/recovery-vault/double-barrel-chain";

const EMPTY_PATHWAY: DoubleBarrelPathway = {
  thought: "",
  feeling: "",
  action: "",
  outcome: "",
};

export default function DoubleBarrelBehaviorChain() {
  const [ledger, setLedger] = useState<DoubleBarrelLedgerState>(() =>
    createInitialDoubleBarrelState(),
  );
  const [missionAnchor, setMissionAnchor] = useState("");
  const [guidingPrinciple, setGuidingPrinciple] = useState<string>(GUIDING_PRINCIPLE_STARTERS[0]);
  const [awareness, setAwareness] = useState<string[]>([
    COLLECTIVE_AWARENESS_FACTORS[1],
    COLLECTIVE_AWARENESS_FACTORS[2],
  ]);
  const [situation, setSituation] = useState("");
  const [automaticBarrel, setAutomaticBarrel] = useState<DoubleBarrelPathway>(EMPTY_PATHWAY);
  const [alternativeBarrel, setAlternativeBarrel] = useState<DoubleBarrelPathway>(EMPTY_PATHWAY);
  const [chosenBarrel, setChosenBarrel] = useState<"alternative_mission" | "automatic_observed">(
    "alternative_mission",
  );
  const [bankSafeReceipt, setBankSafeReceipt] = useState(true);
  const [notice, setNotice] = useState<{ tone: "emerald" | "amber"; text: string } | null>(null);

  useEffect(() => {
    setLedger(loadDoubleBarrelState());
    const living = loadLivingInterviewContext();
    if (living?.missionStatement?.trim()) {
      setMissionAnchor(living.missionStatement.trim());
    }
  }, []);

  function toggleAwareness(factor: string) {
    setAwareness((prev) =>
      prev.includes(factor) ? prev.filter((item) => item !== factor) : [...prev, factor],
    );
  }

  function appendDiscomfortEmotion(emotion: string) {
    setAlternativeBarrel((prev) => {
      const existing = prev.feeling.trim();
      if (existing.toLowerCase().includes(emotion.toLowerCase())) return prev;
      return {
        ...prev,
        feeling: existing ? `${existing}, ${emotion.toLowerCase()}` : emotion,
      };
    });
  }

  function handleLoadSample() {
    const sample = createSampleDoubleBarrelDraft(missionAnchor);
    setMissionAnchor(sample.missionAnchor);
    setGuidingPrinciple(sample.guidingPrinciple);
    setAwareness(sample.collectiveAwareness);
    setSituation(sample.situation);
    setAutomaticBarrel(sample.automaticBarrel);
    setAlternativeBarrel(sample.alternativeBarrel);
    setChosenBarrel("alternative_mission");
    setNotice(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const res = saveDoubleBarrelChain(ledger, {
      missionAnchor,
      guidingPrinciple,
      collectiveAwareness: awareness,
      situation,
      automaticBarrel,
      alternativeBarrel,
      chosenBarrel,
    });

    if (res.openCaseFlushed || !res.entry) {
      setSituation("");
      setAutomaticBarrel(EMPTY_PATHWAY);
      setAlternativeBarrel(EMPTY_PATHWAY);
      setNotice({
        tone: "amber",
        text:
          res.openCaseNotice ??
          "Open-case wording detected and flushed before saving. Speak with licensed counsel first.",
      });
      return;
    }

    setLedger(res.state);
    saveDoubleBarrelState(res.state);

    let extraReceiptMsg = "";
    if (bankSafeReceipt) {
      const safeInput = buildSafeChoiceReceiptFromChain(res.entry);
      const clr = loadClearanceLedgerState();
      const banked = logClearanceEntry(clr, safeInput);
      if (!banked.openCaseFlushed) {
        saveClearanceLedgerState(banked.state);
        extraReceiptMsg = " + Scrubbed Choice Receipt banked in your Clearance Ledger.";
      }
    }

    setNotice({
      tone: "emerald",
      text: `Saved Double-Barrel Chain behind recovery_core_private (${res.entry.chainHash.slice(0, 12)}…)${extraReceiptMsg}`,
    });
  }

  return (
    <section
      aria-label="Double-Barrel Behavior Chain and Mission Psychology Studio"
      className="overflow-hidden rounded-2xl border border-[#1f2d42] bg-[#0c121d] p-4 text-slate-100 sm:p-6"
    >
      {/* Foundational Doctrine Header */}
      <div className="border-b border-[#1f2d42] pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f59e0b]">
              FELONS MELON // CORE PSYCHOLOGY ENGINE
            </p>
            <h2 className="mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">
              Double-Barrel Behavior Chain &amp; Mission Choice Studio
            </h2>
            <p className="mt-1.5 max-w-3xl text-xs italic leading-relaxed text-[#f59e0b] sm:text-sm">
              &ldquo;{FM_FOUNDATIONAL_DOCTRINE}&rdquo;
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg border border-[#2d405e] bg-[#131d2d] px-3 py-1.5 font-mono text-xs font-semibold text-white hover:border-[#f59e0b]"
            >
              Load Support Example
            </button>
            <Link
              href="/recovery-vault"
              className="rounded-lg bg-[#f59e0b] px-3 py-1.5 font-mono text-xs font-bold text-slate-950 hover:brightness-110"
            >
              Open Proof Ledger →
            </Link>
          </div>
        </div>

        {/* 7-Step Narrative-Producing Engine Strip */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
          {NARRATIVE_ENGINE_STAGES.map((stage) => (
            <div
              key={stage.id}
              className={`rounded-lg border p-2 ${
                stage.id === "double_barrel"
                  ? "border-[#f59e0b] bg-[#1b160d]"
                  : "border-[#1f2d42] bg-[#101826]"
              }`}
            >
              <p className="font-mono text-[9px] font-bold uppercase text-[#f59e0b]">
                0{stage.order} · {stage.title}
              </p>
              <p className="mt-1 text-[10px] leading-snug text-[#9fb0c8]">{stage.questionOrRole}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Independently Authored 6-Stage Curriculum Spine */}
      <div className="mt-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8b9bb4]">
          6-Stage Mission Psychology Spine (Independently Authored)
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          {MISSION_PSYCHOLOGY_SPINE.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-2.5 text-xs ${
                item.id === "double_barrel"
                  ? "border-[#4ade80]/60 bg-[#0d1c16]"
                  : "border-[#1f2d42] bg-[#131d2d]"
              }`}
            >
              <span className="font-mono text-[10px] font-bold text-[#f59e0b]">
                {item.stepNum}
              </span>
              <p className="mt-0.5 font-bold text-white">{item.fmTitle}</p>
              <p className="mt-1 text-[10px] leading-snug text-[#9fb0c8]">{item.clinicalRole}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Interactive Double-Barrel Builder */}
      <form onSubmit={handleSave} className="mt-5 space-y-4">
        {/* Shared Origin: Mission, Principles, Collective Awareness, Situation */}
        <div className="rounded-xl border border-[#263854] bg-[#101826] p-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-[#9fb0c8]">
              1. My Mission (Direction)
              <input
                type="text"
                value={missionAnchor}
                onChange={(e) => setMissionAnchor(e.currentTarget.value)}
                placeholder="Who am I becoming? (auto-loads from /interview if set)"
                className="mt-1 w-full rounded-lg border border-[#25364f] bg-[#0a1019] px-3 py-2 text-xs text-white placeholder:text-[#5b6d88]"
              />
            </label>
            <label className="block text-xs text-[#9fb0c8]">
              2. My Guiding Principle
              <input
                type="text"
                value={guidingPrinciple}
                onChange={(e) => setGuidingPrinciple(e.currentTarget.value)}
                placeholder="What guides my choice right here?"
                className="mt-1 w-full rounded-lg border border-[#25364f] bg-[#0a1019] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GUIDING_PRINCIPLE_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => setGuidingPrinciple(starter)}
                className="rounded-full border border-[#25364f] bg-[#131d2d] px-2.5 py-1 text-[10px] text-[#cbd5e1] hover:border-[#f59e0b]"
              >
                {starter}
              </button>
            ))}
          </div>

          <div>
            <p className="text-xs text-[#9fb0c8]">
              3. My Collective Awareness (Influences Active Right Now)
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COLLECTIVE_AWARENESS_FACTORS.map((factor) => {
                const active = awareness.includes(factor);
                return (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => toggleAwareness(factor)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                      active
                        ? "border-[#f59e0b] bg-[#f59e0b]/15 text-[#fbbf24]"
                        : "border-[#25364f] bg-[#0a1019] text-[#8b9bb4]"
                    }`}
                  >
                    {active ? "✓ " : ""}
                    {factor}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block text-xs text-[#9fb0c8]">
            4. Shared Moment / Situation (Origin Before Either Barrel Fires)
            <textarea
              rows={2}
              value={situation}
              onChange={(e) => setSituation(e.currentTarget.value)}
              placeholder="Describe the exact moment, pressure, or situation..."
              className="mt-1 w-full rounded-lg border border-[#25364f] bg-[#0a1019] px-3 py-2 text-xs text-white placeholder:text-[#5b6d88]"
            />
          </label>
        </div>

        {/* Dual Pathways with Explicit Horizontal Stage Dividers */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* BARREL A: Automatic / Old Pattern */}
          <div className="rounded-xl border border-rose-500/40 bg-[#170f15] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-rose-500/25 pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-300">
                Barrel A · Automatic Pattern
              </span>
              <span className="font-mono text-[10px] text-rose-200/75">Old Autopilot</span>
            </div>

            <div className="border-b border-rose-500/20 pb-3">
              <label className="block text-[11px] font-semibold text-rose-200">
                Thought / Interpretation (Band 1)
                <textarea
                  rows={2}
                  value={automaticBarrel.thought}
                  onChange={(e) =>
                    setAutomaticBarrel((p) => ({ ...p, thought: e.target.value }))
                  }
                  placeholder="Automatic thought that pulls toward old relief..."
                  className="mt-1 w-full rounded-lg border border-rose-500/25 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>

            <div className="border-b border-rose-500/20 pb-3">
              <label className="block text-[11px] font-semibold text-rose-200">
                Emotional Response (Band 2)
                <input
                  type="text"
                  value={automaticBarrel.feeling}
                  onChange={(e) =>
                    setAutomaticBarrel((p) => ({ ...p, feeling: e.target.value }))
                  }
                  placeholder="e.g., Short relief, numb, isolated..."
                  className="mt-1 w-full rounded-lg border border-rose-500/25 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>

            <div className="border-b border-rose-500/20 pb-3">
              <label className="block text-[11px] font-semibold text-rose-200">
                Behavioral Choice / Action (Band 3)
                <textarea
                  rows={2}
                  value={automaticBarrel.action}
                  onChange={(e) =>
                    setAutomaticBarrel((p) => ({ ...p, action: e.target.value }))
                  }
                  placeholder="What the old script makes you do..."
                  className="mt-1 w-full rounded-lg border border-rose-500/25 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-rose-200">
                Outcome vs. Mission (Band 4)
                <input
                  type="text"
                  value={automaticBarrel.outcome}
                  onChange={(e) =>
                    setAutomaticBarrel((p) => ({ ...p, outcome: e.target.value }))
                  }
                  placeholder="Where that barrel ends up 24 hours later..."
                  className="mt-1 w-full rounded-lg border border-rose-500/25 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>

          {/* BARREL B: Alternative Mission-Aligned Pathway */}
          <div className="rounded-xl border border-emerald-500/45 bg-[#0d1815] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-500/25 pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
                Barrel B · Mission-Aligned Alternative
              </span>
              <span className="font-mono text-[10px] text-amber-300">Agency Path</span>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-[#15120a] px-3 py-2 text-[11px] leading-snug text-amber-200">
              <strong>Key Psychology Truth:</strong> The healthier pathway does not have to feel
              better initially. Anxiety, nervousness, and stress can still lead toward seeking
              support and protecting your mission.
            </div>

            <div className="border-b border-emerald-500/20 pb-3">
              <label className="block text-[11px] font-semibold text-emerald-200">
                Alternative Interpretation (Band 1)
                <textarea
                  rows={2}
                  value={alternativeBarrel.thought}
                  onChange={(e) =>
                    setAlternativeBarrel((p) => ({ ...p, thought: e.target.value }))
                  }
                  placeholder="Reframed honest thought aligned with your mission..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/30 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>

            <div className="border-b border-emerald-500/20 pb-3 space-y-2">
              <label className="block text-[11px] font-semibold text-emerald-200">
                Emotional Response — Discomfort Allowed (Band 2)
                <input
                  type="text"
                  value={alternativeBarrel.feeling}
                  onChange={(e) =>
                    setAlternativeBarrel((p) => ({ ...p, feeling: e.target.value }))
                  }
                  placeholder="e.g., Anxiety, nervousness, stress, uncomfortable honesty"
                  className="mt-1 w-full rounded-lg border border-emerald-500/30 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
              <div className="flex flex-wrap gap-1">
                {HONEST_DISCOMFORT_EMOTIONS.map((emotion) => (
                  <button
                    key={emotion}
                    type="button"
                    onClick={() => appendDiscomfortEmotion(emotion)}
                    className="rounded border border-emerald-500/25 bg-[#0a1019] px-2 py-0.5 text-[10px] text-emerald-200 hover:border-amber-400"
                  >
                    + {emotion}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-b border-emerald-500/20 pb-3">
              <label className="block text-[11px] font-semibold text-emerald-200">
                Mission Action / Reaching Support (Band 3)
                <textarea
                  rows={2}
                  value={alternativeBarrel.action}
                  onChange={(e) =>
                    setAlternativeBarrel((p) => ({ ...p, action: e.target.value }))
                  }
                  placeholder="Concrete step (call support, tell doctor/sponsor, step out clean)..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/30 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-emerald-200">
                Outcome for Your Mission &amp; Narrative (Band 4)
                <input
                  type="text"
                  value={alternativeBarrel.outcome}
                  onChange={(e) =>
                    setAlternativeBarrel((p) => ({ ...p, outcome: e.target.value }))
                  }
                  placeholder="How this choice builds evidence for who you are becoming..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/30 bg-[#0a1019] px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>
        </div>

        {/* My Choice & Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#263854] bg-[#101826] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-bold uppercase text-white">My Choice:</span>
            <button
              type="button"
              onClick={() => setChosenBarrel("alternative_mission")}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                chosenBarrel === "alternative_mission"
                  ? "border-[#4ade80] bg-[#4ade80]/20 text-emerald-200"
                  : "border-[#25364f] bg-[#0a1019] text-[#8b9bb4]"
              }`}
            >
              Chose Barrel B (Mission Path)
            </button>
            <button
              type="button"
              onClick={() => setChosenBarrel("automatic_observed")}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                chosenBarrel === "automatic_observed"
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-[#25364f] bg-[#0a1019] text-[#8b9bb4]"
              }`}
            >
              Logged Pattern Awareness
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#cbd5e1]">
              <input
                type="checkbox"
                checked={bankSafeReceipt}
                onChange={(e) => setBankSafeReceipt(e.currentTarget.checked)}
                className="h-4 w-4 accent-[#4ade80]"
              />
              <span>Also bank scrubbed Choice Receipt (zero private text)</span>
            </label>
            <button
              type="submit"
              className="rounded-xl bg-[#4ade80] px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-slate-950 hover:brightness-110"
            >
              Save Private Chain →
            </button>
          </div>
        </div>
      </form>

      {notice ? (
        <div
          className={`mt-3 rounded-xl border px-4 py-2.5 text-xs ${
            notice.tone === "amber"
              ? "border-amber-400/50 bg-amber-950/30 text-amber-100"
              : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      {/* Saved Chains (Strictly recovery_core_private) */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[#8b9bb4]">
          <span className="font-mono font-bold uppercase tracking-wider">
            Saved Decision Chains ({ledger.entries.length})
          </span>
          <span className="font-mono text-[10px] text-emerald-300">
            Strictly recovery_core_private
          </span>
        </div>

        {ledger.entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1f2d42] bg-[#0a1019] p-4 text-xs text-[#7d8fa8]">
            No chains logged yet. Tap <strong>Load Support Example</strong> or map your own moment above.
          </div>
        ) : (
          <div className="space-y-2">
            {ledger.entries.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1f2d42] bg-[#131d2d] p-3 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        entry.chosenBarrel === "alternative_mission"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      {entry.chosenBarrel === "alternative_mission"
                        ? "MISSION CHOICE (BARREL B)"
                        : "AWARENESS LOGGED"}
                    </span>
                    <span className="text-[#8b9bb4]">{entry.createdAtIso.slice(0, 10)}</span>
                    <span className="text-[#64748b]">SHA-256: {entry.chainHash.slice(0, 12)}</span>
                    <span className="text-emerald-300">Private Core Only</span>
                  </div>
                  <p className="font-semibold text-white">{entry.situation}</p>
                  <p className="text-[11px] text-[#9fb0c8]">
                    Principle: {entry.guidingPrinciple} · Chosen path:{" "}
                    {entry.alternativeBarrel.action || entry.automaticBarrel.action || "Saved"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = deleteDoubleBarrelChain(ledger, entry.id);
                    setLedger(next);
                    saveDoubleBarrelState(next);
                  }}
                  className="shrink-0 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] text-rose-300 hover:bg-rose-500/20"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
