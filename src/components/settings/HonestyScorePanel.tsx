"use client";

import { useEffect, useState } from "react";
import type {
  HonestyDimensions,
  HonestyPatternMode,
  HonestyScoreBreakdown,
  HonestyEmploymentSignal,
} from "../../lib/fm-honesty-score";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type ScorePayload = {
  ok?: boolean;
  score?: number;
  honesty?: {
    score: number;
    breakdown: HonestyScoreBreakdown;
    dimensions: HonestyDimensions;
    employmentSignal: HonestyEmploymentSignal;
    label: string;
    privateOnly: boolean;
  };
  error?: string;
};

function signalTone(signal: HonestyEmploymentSignal) {
  if (signal === "strong") return "green";
  if (signal === "building") return "yellow";
  return "red";
}

function signalCopy(signal: HonestyEmploymentSignal) {
  if (signal === "strong") {
    return "Your answers, proof, and disclosure line up. Employment tools can lean into direct honesty.";
  }
  if (signal === "building") {
    return "Truthfulness is forming. Keep intake, proof, and disclosure aligned — employment angles get stronger as this rises.";
  }
  return "Some answers may be out of sync. Tighten consistency before leaning hard on employer-facing claims.";
}

function modeLabel(mode: HonestyPatternMode) {
  if (mode === "self_drift") return "Self narrative drift";
  if (mode === "presentation_gap") return "Presentation gap";
  if (mode === "mixed") return "Mixed pattern";
  if (mode === "aligned") return "Aligned";
  return "Not enough data";
}

function modeCopy(mode: HonestyPatternMode) {
  if (mode === "self_drift") {
    return "Cross-field answers contradict in ways that look unexamined — the story to others may match a story to self.";
  }
  if (mode === "presentation_gap") {
    return "Disclosure, audience, and urgency read as tactically split — aware mismatch for this problem.";
  }
  if (mode === "mixed") {
    return "Both drift and presentation-gap signals are present. Same data, two reads — not a moral score.";
  }
  if (mode === "aligned") {
    return "No strong drift or presentation-gap signal in current intake data.";
  }
  return "Complete more intake before pattern reads stabilize.";
}

const BREAKDOWN_LABELS: Array<[keyof HonestyScoreBreakdown, string]> = [
  ["session_integrity", "Session integrity"],
  ["proof_truth_ratio", "Proof truth ratio"],
  ["intake_consistency", "Intake consistency"],
  ["disclosure_alignment", "Disclosure alignment"],
];

export default function HonestyScorePanel() {
  const [payload, setPayload] = useState<ScorePayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const response = await fetch("/api/fm/score", { cache: "no-store" });
      const data = (await response.json().catch(() => null)) as ScorePayload | null;

      if (!active) {
        return;
      }

      setPayload(data);
      setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  const honesty = payload?.honesty;

  return (
    <FMPanel>
      <FMPanelHeader
        description="Only you can see this. Truthfulness is 25% of your FM Score and shapes employment angles behind the scenes."
        eyebrow="Private"
        right={
          honesty ? (
            <FMMetaPill tone={signalTone(honesty.employmentSignal)}>
              Truth {honesty.score}
            </FMMetaPill>
          ) : null
        }
        title="Truthfulness score"
      />

      {loading ? (
        <div className="grid min-h-28 place-items-center p-4">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00FF41]" />
        </div>
      ) : null}

      {!loading && (!payload?.ok || !honesty) ? (
        <p className="p-4 text-sm text-slate-400">
          {payload?.error ?? "Could not load your private truthfulness score yet."}
        </p>
      ) : null}

      {!loading && honesty ? (
        <div className="grid gap-4 p-4">
          <div className="flex items-end gap-4">
            <p className="text-5xl font-black text-[#00FF41]">{honesty.score}</p>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Private to you</p>
              <p className="mt-1 text-sm text-slate-300">25% of FM Score · not shown on your dashboard</p>
            </div>
          </div>

          <p className="text-sm leading-6 text-slate-400">{signalCopy(honesty.employmentSignal)}</p>

          <div className="rounded-lg border border-[var(--fm-border)] bg-black/20 px-3 py-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Pattern read</p>
            <p className="mt-1 text-sm font-semibold text-white">{modeLabel(honesty.dimensions.mode)}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">{modeCopy(honesty.dimensions.mode)}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <span>Self narrative drift</span>
                  <span>{honesty.dimensions.self_narrative_drift}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-slate-400"
                    style={{ width: `${honesty.dimensions.self_narrative_drift}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <span>Presentation gap</span>
                  <span>{honesty.dimensions.presentation_gap}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-amber-400/90"
                    style={{ width: `${honesty.dimensions.presentation_gap}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {BREAKDOWN_LABELS.map(([key, label]) => (
              <div
                className="rounded-lg border border-[var(--fm-border)] bg-black/25 px-3 py-3"
                key={key}
              >
                <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">{label}</p>
                <p className="mt-1 text-lg font-bold text-white">{honesty.breakdown[key]}</p>
              </div>
            ))}
          </div>

          {typeof payload?.score === "number" ? (
            <p className="text-xs text-slate-500">
              Combined FM Score: {payload.score} (public progress score — truthfulness blended in, not displayed
              separately)
            </p>
          ) : null}
        </div>
      ) : null}
    </FMPanel>
  );
}