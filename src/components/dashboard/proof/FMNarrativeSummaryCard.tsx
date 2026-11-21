import type { FMNarrativeConfidence, FMNarrativeRecord } from "../../../types/fm-narrative";

type FMNarrativeSummaryCardProps = {
  narrative: FMNarrativeRecord;
};

const CONFIDENCE_STYLES: Record<FMNarrativeConfidence, string> = {
  low: "border-white/15 bg-white/5 text-white/60",
  medium: "border-[#eab308]/35 bg-[#422006]/45 text-[#fde68a]",
  high: "border-[#22c55e]/35 bg-[#052e16]/50 text-[#bbf7d0]",
};

export default function FMNarrativeSummaryCard({
  narrative,
}: FMNarrativeSummaryCardProps) {
  return (
    <section
      aria-labelledby="fm-narrative-summary-title"
      className="rounded-lg border border-white/10 bg-[#111111] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#86efac]">Narrative</p>
          <h2
            className="mt-2 text-xl font-black text-white"
            id="fm-narrative-summary-title"
          >
            What the proof means
          </h2>
        </div>
        <span
          className={`rounded-md border px-2 py-1 text-xs font-semibold ${CONFIDENCE_STYLES[narrative.confidence]}`}
        >
          {narrative.confidence} confidence
        </span>
      </div>

      <p className="mt-4 text-sm leading-6 text-white/70">
        {narrative.summary}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/40 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
            Strengths
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-5 text-white/70">
            {narrative.strengths.slice(0, 3).map((strength) => (
              <li className="flex gap-2" key={strength}>
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22c55e]" />
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-white/10 bg-black/40 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
            Risks
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-5 text-white/70">
            {narrative.risks.slice(0, 3).map((risk) => (
              <li className="flex gap-2" key={risk}>
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00ff41]" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 text-xs text-white/45">
        Supporting proof IDs: {narrative.supportingProofIds.length}
      </p>
    </section>
  );
}
