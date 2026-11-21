"use client";

import { useMemo, useState } from "react";
import {
  DEFAULT_SCENARIO_CONTROLS,
  FM_SCENARIO_DEFINITIONS,
  buildScenarioNarrativeOutputs,
  getScenarioDefinition,
  type FMConvictionMention,
  type FMScenarioDirectness,
  type FMScenarioId,
  type FMScenarioLength,
  type FMScenarioNarrativeControls,
  type FMScenarioTone,
} from "../../lib/fm-scenario-narrative";
import { buildFMProofEngineResult } from "../../lib/fm-proof-engine";
import { loadRecordContextData } from "../../lib/record-context-storage";
import { loadSupportPacketData } from "../../lib/support-packet-storage";
import { FMLockedAction, FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

const TONE_OPTIONS: FMScenarioTone[] = [
  "professional",
  "professional-warm",
  "formal",
  "plainspoken",
  "housing-safe",
  "employer-safe",
  "accountability-forward",
  "growth-forward",
];

const LENGTH_OPTIONS: FMScenarioLength[] = ["short", "medium", "long"];
const DIRECTNESS_OPTIONS: FMScenarioDirectness[] = ["soft", "balanced", "direct"];
const CONVICTION_OPTIONS: FMConvictionMention[] = [
  "do-not-mention",
  "mention-if-needed",
  "mention-directly",
];

function labelize(value: string) {
  return value
    .split("-")
    .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
    .join(" ");
}

function saveScenarioVersion(payload: {
  scenarioId: FMScenarioId;
  label: string;
  body: string;
}) {
  const key = "fm_scenario_narrative_versions_v1";
  const existing = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown[];
  const next = [
    {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...payload,
    },
    ...existing,
  ].slice(0, 12);

  window.localStorage.setItem(key, JSON.stringify(next));
}

export default function ScenarioNarrativeEngine({
  premiumUnlocked,
}: {
  premiumUnlocked: boolean;
}) {
  const [scenarioId, setScenarioId] = useState<FMScenarioId>("employer");
  const [controls, setControls] = useState<FMScenarioNarrativeControls>({
    ...DEFAULT_SCENARIO_CONTROLS,
    targetAudience: getScenarioDefinition("employer").audience,
  });
  const [sourceText, setSourceText] = useState("");
  const [activeOutputId, setActiveOutputId] = useState("formal");
  const [status, setStatus] = useState("");
  const scenario = getScenarioDefinition(scenarioId);
  const recordContext = useMemo(() => loadRecordContextData(), []);
  const supportPacket = useMemo(() => loadSupportPacketData(), []);
  const proof = useMemo(() => buildFMProofEngineResult(), []);
  const scenarioContext = useMemo(
    () => ({
      accountabilityStatement: recordContext.accountabilityStatement,
      whatChanged: recordContext.whatChanged,
      currentStability: recordContext.currentStability,
      supportSystem: recordContext.supportSystem,
      workReadiness: [
        supportPacket.currentRole && supportPacket.currentEmployer
          ? `${supportPacket.currentRole} at ${supportPacket.currentEmployer}`
          : "",
        supportPacket.timeInRole ? `Time in role: ${supportPacket.timeInRole}` : "",
        supportPacket.targetJob ? `Target role: ${supportPacket.targetJob}` : "",
      ]
        .filter(Boolean)
        .join(". "),
      housingReadiness: [
        supportPacket.cityState,
        recordContext.currentStability,
        supportPacket.successSupport,
      ]
        .filter(Boolean)
        .join(". "),
      proofHighlights: proof.items
        .slice(0, 4)
        .map((item) => `${item.chronologyLabel}: ${item.title}`),
    }),
    [proof.items, recordContext, supportPacket],
  );
  const outputs = useMemo(
    () =>
      buildScenarioNarrativeOutputs({
        scenarioId,
        sourceText,
        controls,
        context: scenarioContext,
      }),
    [controls, scenarioContext, scenarioId, sourceText],
  );
  const activeOutput = outputs.find((output) => output.id === activeOutputId) ?? outputs[0];

  const handleScenarioChange = (nextScenarioId: FMScenarioId) => {
    const nextScenario = getScenarioDefinition(nextScenarioId);
    setScenarioId(nextScenarioId);
    setControls((current) => ({
      ...current,
      tone: nextScenario.defaultTone,
      length: nextScenario.defaultLength,
      targetAudience: nextScenario.audience,
      emphasizeWorkReadiness: nextScenarioId === "employer" || nextScenarioId === "job-interview-framing",
      emphasizeHousingReadiness:
        nextScenarioId === "landlord" || nextScenarioId === "housing-application",
    }));
  };

  const updateControl = <T extends keyof FMScenarioNarrativeControls>(
    key: T,
    value: FMScenarioNarrativeControls[T],
  ) => {
    setControls((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleCopy = async () => {
    if (!premiumUnlocked || !activeOutput) {
      setStatus("Output actions unlock with Pro or 5 referrals.");
      return;
    }

    await navigator.clipboard.writeText(activeOutput.body);
    setStatus("Copied.");
  };

  const handleSave = () => {
    if (!premiumUnlocked || !activeOutput) {
      setStatus("Saving unlocks with Pro or 5 referrals.");
      return;
    }

    saveScenarioVersion({
      scenarioId,
      label: activeOutput.label,
      body: activeOutput.body,
    });
    setStatus("Saved.");
  };

  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Scenario-Based Narrative Engine"
        right={<FMMetaPill tone={premiumUnlocked ? "green" : "melon"}>{premiumUnlocked ? "Unlocked" : "Preview only"}</FMMetaPill>}
        title="Transform rough facts into situation-ready language"
        description="This is background-aware framing, not a generic rewrite box. It stays grounded in user input, profile context, and proof already on record."
      />

      <div className="grid gap-4 p-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Scenario
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {FM_SCENARIO_DEFINITIONS.map((item) => (
                <button
                  className={`rounded-md border p-3 text-left transition ${
                    item.id === scenarioId
                      ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-white"
                      : "border-[var(--fm-border)] bg-black/25 text-slate-300"
                  }`}
                  key={item.id}
                  onClick={() => handleScenarioChange(item.id)}
                  type="button"
                >
                  <p className="text-sm font-black">{item.label}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{item.safeUse}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Target audience
              </span>
              <input
                className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black/30 px-3 py-3 text-sm text-white outline-none"
                onChange={(event) => updateControl("targetAudience", event.currentTarget.value)}
                value={controls.targetAudience}
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Tone</span>
              <select
                className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                onChange={(event) => updateControl("tone", event.currentTarget.value as FMScenarioTone)}
                value={controls.tone}
              >
                {TONE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {labelize(option)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Length</span>
              <select
                className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                onChange={(event) => updateControl("length", event.currentTarget.value as FMScenarioLength)}
                value={controls.length}
              >
                {LENGTH_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {labelize(option)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Directness
              </span>
              <select
                className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                onChange={(event) =>
                  updateControl("directness", event.currentTarget.value as FMScenarioDirectness)
                }
                value={controls.directness}
              >
                {DIRECTNESS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {labelize(option)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Conviction history
            </span>
            <select
              className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
              onChange={(event) =>
                updateControl("convictionMention", event.currentTarget.value as FMConvictionMention)
              }
              value={controls.convictionMention}
            >
              {CONVICTION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {labelize(option)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["emphasizeAccountability", "Accountability"],
              ["emphasizeGrowth", "Growth"],
              ["emphasizeWorkReadiness", "Work-readiness"],
              ["emphasizeHousingReadiness", "Housing-readiness"],
              ["emphasizeStability", "Stability"],
            ].map(([key, label]) => (
              <label
                className="flex items-center gap-3 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-3 text-sm text-slate-300"
                key={key}
              >
                <input
                  checked={Boolean(controls[key as keyof FMScenarioNarrativeControls])}
                  className="h-4 w-4 accent-[var(--fm-melon)]"
                  onChange={(event) =>
                    updateControl(
                      key as keyof FMScenarioNarrativeControls,
                      event.currentTarget.checked as never,
                    )
                  }
                  type="checkbox"
                />
                {label}
              </label>
            ))}
          </div>

          <label className="block">
            <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Rough message, facts, notes, or messy draft
            </span>
            <textarea
              className="mt-2 min-h-60 w-full resize-y rounded-md border border-[var(--fm-border)] bg-black/30 px-3 py-3 text-sm leading-6 text-white outline-none"
              onChange={(event) => setSourceText(event.currentTarget.value)}
              placeholder="Paste the rough version here. Bullets are fine. Messy is fine. The engine should clean it up without adding facts."
              value={sourceText}
            />
          </label>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fm-melon)]">
                  Output preview
                </p>
                <h3 className="mt-2 text-xl font-black text-white">{scenario.label}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{scenario.audience}</p>
              </div>
              <FMMetaPill tone="blue">No invented facts</FMMetaPill>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {outputs.map((output) => (
                <button
                  className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                    activeOutputId === output.id
                      ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-white"
                      : "border-[var(--fm-border)] text-slate-400"
                  }`}
                  key={output.id}
                  onClick={() => setActiveOutputId(output.id)}
                  type="button"
                >
                  {output.label}
                </button>
              ))}
            </div>

            <FMLockedAction className="mt-4" unlocked={premiumUnlocked}>
              <div className="min-h-96 whitespace-pre-wrap rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface-raised)] p-4 text-sm leading-7 text-slate-200">
                {activeOutput?.body}
              </div>
            </FMLockedAction>
          </div>

          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <p className="text-sm font-black text-white">Actions</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!premiumUnlocked}
                onClick={() => setStatus(premiumUnlocked ? "Regenerated from current controls." : "Generation unlocks with Pro or 5 referrals.")}
                type="button"
              >
                Regenerate
              </button>
              <button
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!premiumUnlocked}
                onClick={handleCopy}
                type="button"
              >
                Copy
              </button>
              <button
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!premiumUnlocked}
                onClick={handleSave}
                type="button"
              >
                Save
              </button>
              <button
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!premiumUnlocked}
                onClick={() => setStatus("Packet handoff queued for future builder integration.")}
                type="button"
              >
                Use in packet
              </button>
            </div>
            {status ? <p className="mt-3 text-sm text-[#e8c96d]">{status}</p> : null}
            {!premiumUnlocked ? (
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Free users can preview the surface. Full rewriting, copy, save, and packet output unlock with Pro or 5 referrals.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </FMPanel>
  );
}
