"use client";

import type { FMCardState, FMNarrativeProofState } from "../../types/fm-dashboard";

type FMNarrativeProofCardProps = {
  onNavigate: (href: string) => void;
  state: FMNarrativeProofState;
};

const STATE_LABELS: Record<FMCardState, string> = {
  empty: "Not started",
  in_progress: "In progress",
  ready: "Stronger now",
  warning: "Needs more detail",
  coming_soon: "Coming soon",
};

function StatusPill({ state }: { state: FMCardState }) {
  return (
    <span className="rounded-md border border-white/10 bg-black/35 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
      {STATE_LABELS[state]}
    </span>
  );
}

export default function FMNarrativeProofCard({
  onNavigate,
  state,
}: FMNarrativeProofCardProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
            Story + proof
          </p>
          <h2 className="mt-2 text-2xl font-black text-white">Your Story and Proof</h2>
          <p className="mt-3 text-sm leading-7 text-white/65">
            Narrative helps explain your situation. Proof helps show your
            follow-through and progress over time.
          </p>
        </div>
        <StatusPill state={state.sharingReadiness} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-white/10 bg-black/35 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Narrative</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {STATE_LABELS[state.narrativeStatus]}
          </p>
        </div>
        <div className="rounded-md border border-white/10 bg-black/35 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Proof</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {STATE_LABELS[state.proofStatus]}
          </p>
        </div>
        <div className="rounded-md border border-white/10 bg-black/35 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Sharing</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {STATE_LABELS[state.sharingReadiness]}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 text-sm leading-6 text-white/65">
        <p>{state.hasCoreContext ? "Core life context is started." : "Core life context is not started yet."}</p>
        <p>{state.hasFinancialContext ? "Financial context exists." : "No financial context added yet."}</p>
        <p>{state.hasProofSignals ? "Proof-related activity is visible." : "Proof is still building."}</p>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          className="rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white"
          onClick={() => onNavigate("/narrative")}
          type="button"
        >
          View my story
        </button>
        <button
          className="rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black"
          onClick={() => onNavigate("/proof")}
          type="button"
        >
          Strengthen proof
        </button>
        <button
          className="rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white"
          onClick={() => onNavigate("/record-context")}
          type="button"
        >
          Add context
        </button>
      </div>
    </section>
  );
}
