"use client";

import type { FMInterviewPrep } from "../../types/fm-employment-types";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type InterviewPrepPanelProps = {
  prep: FMInterviewPrep | null;
  unlocked: boolean;
};

export default function InterviewPrepPanel({ prep, unlocked }: InterviewPrepPanelProps) {
  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Interview Prep"
        title="Answer clean. Stay grounded."
        description="Pro unlocks likely questions, answer frames, and what not to say."
        right={<FMMetaPill tone={unlocked ? "green" : "melon"}>{unlocked ? "Pro" : "Pro locked"}</FMMetaPill>}
      />
      {unlocked && prep ? (
        <div className="grid gap-4 p-4 xl:grid-cols-[1fr_1fr_0.85fr]">
          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <p className="text-sm font-black text-white">Likely Questions</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
              {prep.likelyQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <p className="text-sm font-black text-white">Recommended Answers</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
              {prep.recommendedAnswers.map((answer) => (
                <li key={answer}>{answer}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <p className="text-sm font-black text-white">What Not To Say</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
              {prep.redFlags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <div className="rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-5">
            <FMMetaPill tone="melon">Pro</FMMetaPill>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Interview prep stays locked until Pro is active.
            </p>
          </div>
        </div>
      )}
    </FMPanel>
  );
}
