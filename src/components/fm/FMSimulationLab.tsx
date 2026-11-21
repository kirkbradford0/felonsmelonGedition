"use client";

import { useMemo, useState } from "react";
import { runFMInference } from "../../lib/fm-inference-engine";
import {
  buildFMSimulationCases,
  fmProofPacketSections,
  fmSimulationEmotionSets,
  fmSimulationProfiles,
  fmSimulationScenarios,
} from "../../lib/fm-simulation-pack";

export default function FMSimulationLab() {
  const [profileId, setProfileId] = useState(fmSimulationProfiles[0]?.id ?? "");
  const [emotionId, setEmotionId] = useState(fmSimulationEmotionSets[0]?.id ?? "");
  const [scenarioId, setScenarioId] = useState(fmSimulationScenarios[0]?.id ?? "");

  const simulationCases = useMemo(() => buildFMSimulationCases(), []);

  const activeCase = useMemo(
    () =>
      simulationCases.find(
        (item) =>
          item.profile.id === profileId &&
          item.emotionSet.id === emotionId &&
          item.scenario.id === scenarioId,
      ) ?? simulationCases[0],
    [emotionId, profileId, scenarioId, simulationCases],
  );

  const result = useMemo(
    () => (activeCase ? runFMInference(activeCase.input) : null),
    [activeCase],
  );

  const matrixCount =
    fmSimulationProfiles.length * fmSimulationEmotionSets.length * fmSimulationScenarios.length;

  if (!activeCase || !result) {
    return null;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/40">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
          Inference Lab
        </p>
        <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
          FM simulation pack runner
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">
          Run the real inference engine against the seed set. This covers {matrixCount} base
          conditions across profile, emotion cluster, and interaction type.
        </p>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">Simulation inputs</p>
          <div className="mt-5 grid gap-4">
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">Profile</span>
              <select
                className="rounded-2xl border border-white/10 bg-black px-4 py-3 text-white"
                onChange={(event) => setProfileId(event.target.value)}
                value={profileId}
              >
                {fmSimulationProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">Emotion set</span>
              <select
                className="rounded-2xl border border-white/10 bg-black px-4 py-3 text-white"
                onChange={(event) => setEmotionId(event.target.value)}
                value={emotionId}
              >
                {fmSimulationEmotionSets.map((emotionSet) => (
                  <option key={emotionSet.id} value={emotionSet.id}>
                    {emotionSet.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">Scenario</span>
              <select
                className="rounded-2xl border border-white/10 bg-black px-4 py-3 text-white"
                onChange={(event) => setScenarioId(event.target.value)}
                value={scenarioId}
              >
                {fmSimulationScenarios.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 rounded-2xl border border-[#00ff41]/20 bg-[#111318] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[#e8c96d]">User message</p>
            <p className="mt-3 text-lg font-semibold text-white">{activeCase.scenario.userMessage}</p>
            <p className="mt-3 text-sm leading-6 text-white/70">{activeCase.scenario.test}</p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Profile notes</p>
              <p className="mt-2 text-sm font-semibold text-white">{activeCase.profile.type}</p>
              <p className="mt-2 text-sm text-white/65">{activeCase.profile.pattern}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Emotion implication</p>
              <p className="mt-2 text-sm font-semibold text-white">{activeCase.emotionSet.name}</p>
              <p className="mt-2 text-sm text-white/65">{activeCase.emotionSet.engineImplication}</p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">Engine output</p>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <MetricCard label="Intent" value={result.primaryIntent} />
            <MetricCard label="Route" value={result.recommendedRoute} />
            <MetricCard label="Risk" value={`${Math.round(result.riskLevel)}/100`} />
            <MetricCard label="Momentum" value={`${Math.round(result.momentum)}`} />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <ListCard
              items={activeCase.expectedInference}
              title="Expected inference"
            />
            <ListCard
              items={activeCase.responseStyle}
              title="Response style"
            />
            <ListCard
              items={activeCase.nextAction}
              title="Expected next action"
            />
            <ListCard
              items={result.stateTokens}
              title="Engine state tokens"
            />
          </div>

          <div className="mt-6 rounded-2xl border border-[#00ff41]/20 bg-[#111318] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[#e8c96d]">Proof angle</p>
            <p className="mt-2 text-sm leading-6 text-white/75">{activeCase.proofAngle}</p>
            <p className="mt-4 text-xs uppercase tracking-[0.2em] text-white/45">Good FM move</p>
            <p className="mt-2 text-sm leading-6 text-white">{activeCase.scenario.goodMove}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">Why this case matters</p>
          <div className="mt-4 grid gap-4">
            <ListCard items={result.blockers} title="Detected blockers" />
            <ListCard items={result.needs} title="Detected needs" />
            <ListCard items={result.opportunities} title="Detected opportunities" />
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">Proof packet skeleton</p>
          <ul className="mt-4 space-y-3">
            {fmProofPacketSections.map((section) => (
              <li
                key={section}
                className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white/80"
              >
                {section}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/45">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function ListCard({ items, title }: { items: string[]; title: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/45">{title}</p>
      {items.length ? (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item} className="text-sm leading-6 text-white/75">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-white/45">No items detected in this run.</p>
      )}
    </div>
  );
}
