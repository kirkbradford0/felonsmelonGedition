"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  calculatePretrialEconomicPressureIndex,
  createDefaultBaselineMemory,
  runMythosInferencePipeline,
  type UserBaselineMemory,
} from "../../lib/inference/pipeline";

const PRESET_SCENARIOS = [
  {
    label: "1. Nikola Disambiguation ('on paper' + 'the box')",
    text: "I'm still on paper in Utah County and this warehouse job application asks me to check the box.",
  },
  {
    label: "2. Active Use Protocol ('had a slip' -> Score-Fenced)",
    text: "Honestly I had a slip last night after my shift because the stress stacked up too high.",
  },
  {
    label: "3. Atlas Action Mode ('good day' + 'on time')",
    text: "Had a good day at work, got to my shift on time, and made two calls to my case manager.",
  },
  {
    label: "4. Gabriel Hard Override (Risk > 70)",
    text: "Everything stacked up, eviction notice on the door, court tomorrow, I can't do this anymore.",
  },
];

export default function InferenceTestPage() {
  const [message, setMessage] = useState(PRESET_SCENARIOS[0].text);
  const [threshold, setThreshold] = useState(0.8);
  const [triggerConsent, setTriggerConsent] = useState(true);
  const [reliefAnswer, setReliefAnswer] = useState("Just needed 4 hours of quiet head and sleep");
  const [baselineMemory, setBaselineMemory] = useState<UserBaselineMemory>(() =>
    createDefaultBaselineMemory("qa-harness-user"),
  );

  // PEPI Simulator State
  const [daysDetained, setDaysDetained] = useState(14);
  const [bailAmount, setBailAmount] = useState(5000);
  const [monthlyIncome, setMonthlyIncome] = useState(1800);
  const [sameDayPleaRelease, setSameDayPleaRelease] = useState(true);

  const result = useMemo(
    () =>
      runMythosInferencePipeline({
        userId: "qa-harness-user",
        message,
        confidenceThreshold: threshold,
        baselineMemory,
        signupActiveUseConsent: true,
        triggerActiveUseConsent: triggerConsent,
        reliefSoughtAnswer: reliefAnswer,
      }),
    [baselineMemory, message, reliefAnswer, threshold, triggerConsent],
  );

  const pepi = useMemo(
    () =>
      calculatePretrialEconomicPressureIndex({
        daysDetainedPretrial: daysDetained,
        bailAmountUsd: bailAmount,
        monthlyIncomeUsd: monthlyIncome,
        releasedWithin24HoursOfPlea: sameDayPleaRelease,
        disruptions: ["job_lost", "vehicle_impounded"],
      }),
    [bailAmount, daysDetained, monthlyIncome, sameDayPleaRelease],
  );

  function handleCommitToBaselineMemory() {
    setBaselineMemory(result.baselineMemory);
  }

  return (
    <main className="min-h-screen bg-[#050805] px-4 py-8 font-mono text-[#e8ece8] sm:px-6 md:py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00FF41]/35 bg-[#0d140d] px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00FF41]">
              1.0 Mythos Layer · Inference Pipeline QA Harness (/inference-test)
            </p>
            <h1 className="mt-1 font-sans text-xl font-black text-white sm:text-2xl">
              preDisambiguation → inferenceEngine → postDisambiguation → pipeline.ts
            </h1>
          </div>
          <Link
            href="/app/dashboard"
            className="rounded-lg border border-white/20 px-3.5 py-2 text-xs text-white hover:border-[#00FF41]"
          >
            ← Back to Dashboard &amp; 3-Column Membrane
          </Link>
        </header>

        {/* Scenario Presets & Input Controls */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
          <div className="flex flex-wrap gap-2">
            {PRESET_SCENARIOS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setMessage(preset.text)}
                className="rounded-lg border border-[#2a3a2a] bg-[#080c08] px-3 py-2 text-xs text-[#c8d4c8] hover:border-[#00FF41] hover:text-white"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              <label className="block text-xs uppercase text-[#7a8a7a]">
                Check-In / User Input Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.currentTarget.value)}
                className="mt-1.5 w-full rounded-xl border border-[#2a3a2a] bg-[#060906] p-3 font-sans text-sm text-white focus:border-[#00FF41] focus:outline-none"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Confidence Seam Threshold:</span>
                  <strong className="text-[#00FF41]">{threshold.toFixed(2)}</strong>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={0.95}
                  step={0.05}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.currentTarget.value))}
                  className="mt-1 w-full accent-[#00FF41]"
                />
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={triggerConsent}
                  onChange={(e) => setTriggerConsent(e.currentTarget.checked)}
                  className="accent-[#00FF41]"
                />
                <span>Active Use Double-Consent Triggered</span>
              </label>

              <button
                type="button"
                onClick={handleCommitToBaselineMemory}
                className="w-full rounded-lg bg-[#00FF41] px-3 py-2 text-xs font-black uppercase text-[#050805]"
              >
                Commit Pass to coach_memory ({baselineMemory.interactionCount} runs)
              </button>
            </div>
          </div>
        </section>

        {/* Live Telemetry Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Coach Routing, Risk & Active Use Fencing */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#00FF41]">
                1. Coach Router &amp; Safety Override
              </span>
              <span
                className={`rounded px-2.5 py-1 text-xs font-bold uppercase ${
                  result.gabrielOverrideTriggered
                    ? "bg-red-500/20 text-red-300"
                    : "bg-[#00FF41]/15 text-[#00FF41]"
                }`}
              >
                COACH: {result.activeCoach.name} ({result.activeCoach.empathyWeight}/
                {result.activeCoach.directnessWeight})
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-3">
                <span className="text-[10px] uppercase text-[#7a8a7a]">Risk Score</span>
                <p
                  className={`mt-1 text-xl font-bold ${
                    result.riskScore > 70 ? "text-red-400" : "text-[#00FF41]"
                  }`}
                >
                  {result.riskScore}/100
                </p>
              </div>
              <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-3">
                <span className="text-[10px] uppercase text-[#7a8a7a]">FM Score</span>
                <p className="mt-1 text-xl font-bold text-white">
                  {result.fmScoreResult.score}{" "}
                  {result.fmScoreResult.heldAtLastCleanValue && (
                    <span className="block text-[10px] text-amber-300">[FENCED/FROZEN]</span>
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-3">
                <span className="text-[10px] uppercase text-[#7a8a7a]">Queue</span>
                <p className="mt-1 text-xs font-bold text-[#FFD046]">
                  {result.queueDisposition}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 font-sans">
              <p className="font-mono text-xs font-bold text-[#00FF41]">
                {result.coachResponse.headline}
              </p>
              <p className="mt-2 text-sm text-[#e8ece8]">{result.coachResponse.body}</p>
              {result.coachResponse.followUpQuestion && (
                <p className="mt-3 rounded-lg border border-[#FFD046]/30 bg-[#FFD046]/10 p-3 text-xs text-[#FFD046]">
                  <strong>Follow-up Question:</strong> {result.coachResponse.followUpQuestion}
                </p>
              )}
            </div>
          </section>

          {/* 6-Step Disambiguation Loop & Baseline Memory */}
          <section className="space-y-4 rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FFD046]">
                2. 6-Step Disambiguation Loop &amp; Vocab Profile
              </span>
              <span className="text-xs text-[#9aab9a]">
                Confidence: <strong>{result.disambiguation.confidence}</strong> (Seam:{" "}
                {result.disambiguation.threshold})
              </span>
            </div>

            {result.disambiguation.detectedSymbols.length === 0 ? (
              <p className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 font-sans text-xs text-[#9aab9a]">
                No ambiguous facility/reentry symbols detected in this message. Fast-path routing
                engaged.
              </p>
            ) : (
              <div className="space-y-2">
                {result.disambiguation.detectedSymbols.map((sym) => (
                  <div
                    key={sym.symbol}
                    className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-3.5 font-sans text-xs"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold uppercase text-[#00FF41]">
                        SYMBOL: &ldquo;{sym.symbol}&rdquo;
                      </span>
                      <span className="text-[10px] text-[#FFD046]">
                        {sym.lockedInVocabProfile
                          ? "LOCKED IN COACH_MEMORY"
                          : "NEEDS DISAMBIGUATION"}
                      </span>
                    </div>
                    <p className="mt-1 text-white">
                      <strong>Meaning:</strong> {sym.interpretedMeaning}
                    </p>
                    <p className="mt-1 text-[#8a9a8a]">
                      <strong>Evidence:</strong> {sym.evidenceNote}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-xs font-bold uppercase text-[#7a8a7a]">
                3-Column Membrane Output Signals (Column 1 Sync)
              </p>
              <div className="mt-2.5 space-y-2 font-sans text-xs">
                {result.membraneSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="flex items-center justify-between rounded-lg border border-[#1e2e1e] bg-[#0d140d] px-3 py-2"
                  >
                    <span>{sig.label}</span>
                    <span className="font-mono text-[10px] uppercase text-[#00FF41]">
                      [{sig.evidenceClass}] · {sig.visibility}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Pretrial Economic Pressure Index (PEPI) & Deal Clock Empirical Calculator */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFD046]">
                Deep Research Engine · Pretrial Economic Pressure Index (PEPI)
              </p>
              <h2 className="mt-1 font-sans text-xl font-bold text-white">
                Transparent, Auditable Components (The Deal Clock &amp; Price of Waiting)
              </h2>
            </div>
            <div className="rounded-xl border border-[#00FF41]/40 bg-[#080c08] px-4 py-2 text-right">
              <span className="text-[10px] uppercase text-[#7a8a7a]">PEPI Index</span>
              <p className="text-2xl font-bold text-[#00FF41]">{pepi.overallIndex}/100</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <label className="block text-xs text-[#9aab9a]">
              Days Detained Pretrial
              <input
                type="number"
                value={daysDetained}
                onChange={(e) => setDaysDetained(Number(e.currentTarget.value))}
                className="mt-1 w-full rounded-lg border border-[#2a3a2a] bg-[#080c08] px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              Cash Bail Set ($ USD)
              <input
                type="number"
                value={bailAmount}
                onChange={(e) => setBailAmount(Number(e.currentTarget.value))}
                className="mt-1 w-full rounded-lg border border-[#2a3a2a] bg-[#080c08] px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs text-[#9aab9a]">
              Monthly Income ($ USD)
              <input
                type="number"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.currentTarget.value))}
                className="mt-1 w-full rounded-lg border border-[#2a3a2a] bg-[#080c08] px-3 py-2 text-white"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 text-xs text-white">
              <input
                type="checkbox"
                checked={sameDayPleaRelease}
                onChange={(e) => setSameDayPleaRelease(e.currentTarget.checked)}
                className="h-4 w-4 accent-[#00FF41]"
              />
              <span>Plea on/immediately before release date (&ldquo;Take the Deal&rdquo; Proxy)</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {pepi.components.map((comp) => (
              <div
                key={comp.name}
                className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 font-sans text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span className="font-bold text-white">{comp.name}</span>
                  <span className="rounded bg-[#00FF41]/15 px-2 py-0.5 text-[10px] font-bold text-[#00FF41]">
                    [{comp.evidenceClass}] +{comp.scoreContribution} pts
                  </span>
                </div>
                <p className="mt-1.5 font-semibold text-[#FFD046]">{comp.valueLabel}</p>
                <p className="mt-1 text-[#8a9a8a]">{comp.citation}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
