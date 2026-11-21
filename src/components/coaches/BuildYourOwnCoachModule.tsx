"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import FMProductShell from "../fm/FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";
import { useFMShellState } from "../fm/useFMShellState";

const coachLanes = [
  "Employment / applications",
  "Recovery / stabilization",
  "Court / compliance",
  "Housing / resources",
  "Proof packet / narrative",
] as const;

const coachTones = ["Direct", "Warm", "Tactical", "Calm", "High-accountability"] as const;
const safetyBoundaries = [
  "No shame language",
  "No legal advice claims",
  "Crisis and substance-risk escalation stays active",
  "User controls what gets saved or exported",
  "Coach asks before using sensitive story details",
] as const;

function normalize(value: string) {
  return value.trim() || "Not set yet";
}

export default function BuildYourOwnCoachModule() {
  const shell = useFMShellState();
  const [coachName, setCoachName] = useState("Blackbird");
  const [lane, setLane] = useState<(typeof coachLanes)[number]>(coachLanes[0]);
  const [tone, setTone] = useState<(typeof coachTones)[number]>(coachTones[2]);
  const [mission, setMission] = useState(
    "Keep me moving when I freeze, and turn pressure into the next clean action.",
  );
  const [hardLine, setHardLine] = useState(
    "Do not hype me up without giving me one concrete step.",
  );

  const coachCard = useMemo(
    () => ({
      name: normalize(coachName),
      lane,
      tone,
      mission: normalize(mission),
      hardLine: normalize(hardLine),
    }),
    [coachName, hardLine, lane, mission, tone],
  );

  const promptPreview = `You are ${coachCard.name}, a Felons Melon coach for ${coachCard.lane.toLowerCase()}. Tone: ${coachCard.tone}. Mission: ${coachCard.mission} Boundary: ${coachCard.hardLine} Protect the user first: no shame, no invented facts, no fake legal/medical certainty, and always return one next controllable step.`;

  return (
    <FMProductShell
      backHref="/coaches"
      backLabel="Coach inbox"
      description="Design the coach shape before the model touches it. Full Hermes mode means personality, boundaries, routing, and safety rails travel together."
      eyebrow="FM Coach Module"
      rightSlot={
        <Link
          className="inline-flex rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
          href="/interview"
        >
          Run first interview
        </Link>
      }
      title="Build your own FM Coach"
      {...shell}
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-4">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Coach Assembly"
              right={<FMMetaPill tone="melon">Hermes-ready</FMMetaPill>}
              title="Make the coach useful before making it clever."
              description="This module captures the user's mission, tone, and hard boundaries locally first. Launch-safe version: preview only, then we can wire persistence and provider prompts after the funnel is stable."
            />
            <div className="grid gap-4 p-4">
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-white">Coach callsign</span>
                <input
                  className="rounded border border-[var(--fm-border)] bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-[var(--fm-border-accent)]"
                  onChange={(event) => setCoachName(event.currentTarget.value)}
                  value={coachName}
                />
              </label>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-white">Primary lane</span>
                  <select
                    className="rounded border border-[var(--fm-border)] bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-[var(--fm-border-accent)]"
                    onChange={(event) => setLane(event.currentTarget.value as (typeof coachLanes)[number])}
                    value={lane}
                  >
                    {coachLanes.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-white">Tone</span>
                  <select
                    className="rounded border border-[var(--fm-border)] bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-[var(--fm-border-accent)]"
                    onChange={(event) => setTone(event.currentTarget.value as (typeof coachTones)[number])}
                    value={tone}
                  >
                    {coachTones.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-white">What this coach is for</span>
                <textarea
                  className="min-h-[120px] rounded border border-[var(--fm-border)] bg-black/30 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-[var(--fm-border-accent)]"
                  onChange={(event) => setMission(event.currentTarget.value)}
                  value={mission}
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-white">Hard boundary</span>
                <textarea
                  className="min-h-[90px] rounded border border-[var(--fm-border)] bg-black/30 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-[var(--fm-border-accent)]"
                  onChange={(event) => setHardLine(event.currentTarget.value)}
                  value={hardLine}
                />
              </label>
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="User Protection"
              right={<FMMetaPill tone="green">Always on</FMMetaPill>}
              title="Safety rails ship with the coach."
              description="Custom coaches cannot bypass crisis routing, substance-risk safeguards, consent boundaries, or the user's control over exported story details."
            />
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {safetyBoundaries.map((boundary) => (
                <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4 text-sm font-semibold leading-6 text-slate-300" key={boundary}>
                  {boundary}
                </div>
              ))}
            </div>
          </FMPanel>
        </div>

        <aside className="grid content-start gap-4">
          <FMPanel>
            <FMPanelHeader eyebrow="Preview" title={`${coachCard.name} / ${coachCard.tone}`} />
            <div className="grid gap-3 p-4">
              <div className="rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fm-melon)]">Coach packet</p>
                <p className="mt-3 text-sm leading-6 text-slate-200">{coachCard.mission}</p>
                <p className="mt-3 rounded border border-black/30 bg-black/25 p-3 text-xs leading-5 text-slate-300">
                  Boundary: {coachCard.hardLine}
                </p>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg border border-[var(--fm-border)] bg-black/40 p-4 text-xs leading-5 text-slate-400">
                {promptPreview}
              </pre>
              <Link
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-center text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                href="/coaches/sparky"
              >
                Test through Sparky first
              </Link>
            </div>
          </FMPanel>
        </aside>
      </div>
    </FMProductShell>
  );
}
