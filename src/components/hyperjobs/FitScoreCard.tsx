"use client";

import { FMPanel, FMPanelHeader, FMMetaPill } from "../fm/FMProductPrimitives";
import type { ScoreResult } from "../../lib/hyperjobs/types";

type FitScoreCardProps = {
  score: ScoreResult;
};

function getScoreTone(score: number) {
  if (score >= 80) {
    return "green";
  }

  if (score >= 50) {
    return "yellow";
  }

  return "red";
}

function getRecommendationLabel(recommendation: ScoreResult["recommendation"]) {
  if (recommendation === "auto-apply") {
    return "Auto-Apply";
  }

  if (recommendation === "review") {
    return "Review First";
  }

  return "Skip";
}

export default function FitScoreCard({ score }: FitScoreCardProps) {
  const tone = getScoreTone(score.score);

  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Fit Score"
        title="How this role lines up"
        description="Claude weighs the posting against the uploaded resume, flags background-friendliness, and decides whether the role is worth tailoring."
        right={<FMMetaPill tone={tone}>{getRecommendationLabel(score.recommendation)}</FMMetaPill>}
      />
      <div className="grid gap-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[8rem_1fr] lg:items-center">
          <div className="grid h-28 w-28 place-items-center rounded-full border border-[var(--fm-border)] bg-black/30 text-4xl font-black text-white">
            {score.score}
          </div>
          <div>
            <div className="h-3 overflow-hidden rounded-full bg-black/30">
              <div
                className={`h-full rounded-full ${
                  tone === "green"
                    ? "bg-emerald-400"
                    : tone === "yellow"
                      ? "bg-amber-300"
                      : "bg-red-300"
                }`}
                style={{ width: `${score.score}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {score.record_friendly ? (
                <FMMetaPill tone="violet">Record-friendly</FMMetaPill>
              ) : null}
              {score.remote_confirmed ? (
                <FMMetaPill tone="blue">Remote confirmed</FMMetaPill>
              ) : null}
              {score.salary_detected ? (
                <FMMetaPill tone="green">
                  ${score.salary_detected.toLocaleString()}+
                </FMMetaPill>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4">
            <p className="text-sm font-black text-emerald-100">Why it matches</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-emerald-50">
              {score.match_reasons.length ? (
                score.match_reasons.map((reason) => <li key={reason}>+ {reason}</li>)
              ) : (
                <li>+ No strong matches were extracted from the current posting.</li>
              )}
            </ul>
          </div>
          <div className="rounded-lg border border-amber-400/20 bg-amber-400/10 p-4">
            <p className="text-sm font-black text-amber-100">What still needs judgment</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-amber-50">
              {score.gap_reasons.length ? (
                score.gap_reasons.map((reason) => <li key={reason}>- {reason}</li>)
              ) : (
                <li>- No obvious gaps were extracted from the current posting.</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </FMPanel>
  );
}
