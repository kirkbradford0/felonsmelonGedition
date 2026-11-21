import type {
  FMIdentityDomainStatus,
  FMIdentitySnapshot,
  FMIdentityTrend,
} from "../../../types/fm-identity";
import { formatProofDomain } from "../../../lib/fm-proof/fm-proof-utils";

type FMIdentitySnapshotCardProps = {
  snapshot: FMIdentitySnapshot;
};

const STATUS_STYLES: Record<FMIdentityDomainStatus, string> = {
  fragile: "border-[#ef4444]/45 bg-[#450a0a]/45 text-[#fecaca]",
  developing: "border-[#eab308]/40 bg-[#422006]/45 text-[#fde68a]",
  active: "border-[#00ff41]/35 bg-[#181c22] text-[#e8c96d]",
  stable: "border-[#22c55e]/35 bg-[#052e16]/50 text-[#bbf7d0]",
  unclear: "border-white/15 bg-white/5 text-white/55",
};

const TREND_COPY: Record<FMIdentityTrend, string> = {
  down: "down",
  flat: "flat",
  up: "up",
};

export default function FMIdentitySnapshotCard({
  snapshot,
}: FMIdentitySnapshotCardProps) {
  return (
    <section
      aria-labelledby="fm-identity-snapshot-title"
      className="rounded-lg border border-white/10 bg-[#111111] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#86efac]">
            Identity Snapshot
          </p>
          <h2
            className="mt-2 text-2xl font-black text-white"
            id="fm-identity-snapshot-title"
          >
            Pattern emerging over time
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">
            {snapshot.overallSummary}
          </p>
        </div>
        <div className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
          <p className="text-xs text-white/50">created</p>
          <p className="text-sm font-semibold text-white">
            {snapshot.createdAt.slice(0, 10)}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-[#00ff41]/25 bg-[#111318] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#e8c96d]">
          Next priority
        </p>
        <p className="mt-2 text-sm font-semibold leading-6 text-white">
          {snapshot.nextPriority}
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/40 p-4">
          <p className="text-sm font-semibold text-white">Top strengths</p>
          <ul className="mt-3 space-y-2 text-sm leading-5 text-white/70">
            {snapshot.majorStrengths.map((strength) => (
              <li className="flex gap-2" key={strength}>
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22c55e]" />
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-white/10 bg-black/40 p-4">
          <p className="text-sm font-semibold text-white">Active risks</p>
          <ul className="mt-3 space-y-2 text-sm leading-5 text-white/70">
            {snapshot.activeRisks.map((risk) => (
              <li className="flex gap-2" key={risk}>
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ef4444]" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {snapshot.domains.map((domain) => (
          <article
            className="rounded-lg border border-white/10 bg-black/40 p-3"
            key={domain.domain}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {formatProofDomain(domain.domain)}
              </p>
              <span
                className={`rounded-md border px-2 py-1 text-xs font-semibold ${STATUS_STYLES[domain.status]}`}
              >
                {domain.status}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-white/55">
              {domain.summary}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-white/45">
              <span>{domain.proofCount30d} proof</span>
              <span>trend {TREND_COPY[domain.trend]}</span>
              {domain.recoverySignal ? <span>restart signal</span> : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
