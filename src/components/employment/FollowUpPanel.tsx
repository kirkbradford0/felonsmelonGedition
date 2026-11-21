"use client";

import type { FMFollowUpSequenceItem } from "../../types/fm-employment-types";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type FollowUpPanelProps = {
  followUps: FMFollowUpSequenceItem[] | null;
  unlocked: boolean;
  onCopy: (message: string) => void;
};

export default function FollowUpPanel({ followUps, unlocked, onCopy }: FollowUpPanelProps) {
  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Follow-Up"
        title="Keep the application moving."
        description="Pro unlocks follow-up messages after the application goes out."
        right={<FMMetaPill tone={unlocked ? "green" : "melon"}>{unlocked ? "Pro" : "Pro locked"}</FMMetaPill>}
      />
      {unlocked && followUps?.length ? (
        <div className="grid gap-3 p-4 xl:grid-cols-3">
          {followUps.map((followUp) => (
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={followUp.timing}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black text-white">{followUp.label}</p>
                <FMMetaPill tone="neutral">{followUp.tone}</FMMetaPill>
              </div>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-sm leading-6 text-slate-300">
                {followUp.message}
              </pre>
              <button
                className="mt-4 rounded-md border border-[var(--fm-border)] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                onClick={() => onCopy(followUp.message)}
                type="button"
              >
                Copy
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-4">
          <div className="rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-5">
            <FMMetaPill tone="melon">Pro</FMMetaPill>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Follow-ups stay locked until Pro is active.
            </p>
          </div>
        </div>
      )}
    </FMPanel>
  );
}
