import type { FMProofEvent, FMProofStrength } from "../../../types/fm-proof";
import {
  formatProofDomain,
  formatProofType,
  getRecentProofEvents,
} from "../../../lib/fm-proof/fm-proof-utils";

type FMProofTimelineProps = {
  events: FMProofEvent[];
  limit?: number;
};

const STRENGTH_STYLES: Record<FMProofStrength, string> = {
  low: "border-white/15 bg-white/5 text-white/60",
  medium: "border-[#eab308]/35 bg-[#422006]/45 text-[#fde68a]",
  high: "border-[#22c55e]/35 bg-[#052e16]/50 text-[#bbf7d0]",
};

function formatEventDate(createdAt: string) {
  return createdAt.slice(0, 10);
}

export default function FMProofTimeline({
  events,
  limit = 6,
}: FMProofTimelineProps) {
  const recentEvents = getRecentProofEvents(events, limit);

  return (
    <section
      aria-labelledby="fm-proof-timeline-title"
      className="rounded-lg border border-white/10 bg-[#111111] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#86efac]">Proof Timeline</p>
          <h2
            className="mt-2 text-2xl font-black text-white"
            id="fm-proof-timeline-title"
          >
            Observable work over time
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">
            Actions, setbacks, restarts, and context stay visible in one
            append-only record.
          </p>
        </div>
        <div className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
          <p className="text-sm font-semibold text-white">{events.length}</p>
          <p className="text-xs text-white/50">proof events</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {recentEvents.length ? (
          recentEvents.map((event) => (
            <article
              className="rounded-lg border border-white/10 bg-black/45 p-4"
              key={event.id}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[#00ff41]/25 bg-[#181c22] px-2 py-1 text-xs font-semibold text-[#e8c96d]">
                  {formatProofDomain(event.domain)}
                </span>
                <span
                  className={`rounded-md border px-2 py-1 text-xs font-semibold ${STRENGTH_STYLES[event.strength]}`}
                >
                  {event.strength}
                </span>
                {event.verified ? (
                  <span className="rounded-md border border-[#22c55e]/35 bg-[#052e16]/50 px-2 py-1 text-xs font-semibold text-[#bbf7d0]">
                    verified
                  </span>
                ) : null}
                <span className="text-xs text-white/40">
                  {formatEventDate(event.createdAt)}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-white">
                {event.title}
              </h3>
              {event.description ? (
                <p className="mt-2 text-sm leading-6 text-white/65">
                  {event.description}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-white/10 px-2 py-1 text-xs font-semibold text-white/45">
                  {formatProofType(event.type)}
                </span>
                {event.environmentTags.map((tag) => (
                  <span
                    className="rounded-md border border-white/10 px-2 py-1 text-xs font-semibold text-white/45"
                    key={`${event.id}-${tag}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-white/10 bg-black/30 p-4 text-sm leading-6 text-white/55">
            No proof events are loaded yet. The first completed action will
            start the timeline.
          </div>
        )}
      </div>
    </section>
  );
}
