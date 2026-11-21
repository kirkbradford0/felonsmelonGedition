"use client";

import type { NormalizedJob } from "../../lib/job-engine/types";
import RedFlagBadge from "./RedFlagBadge";

function formatPay(min?: number | null, max?: number | null) {
  if (!min && !max) {
    return "Pay not listed";
  }

  const format = (value: number) => `$${Math.round(value / 100)}/hr`;

  if (min && max) {
    return `${format(min)}-${format(max)}`;
  }

  return format(min ?? max ?? 0);
}

function getActionLabel(action?: string) {
  switch (action) {
    case "APPLY":
      return "Apply";
    case "APPLY_WITH_NOTE":
      return "Apply with note";
    case "REVIEW":
      return "Review first";
    case "SKIP":
      return "Skip";
    default:
      return "Review";
  }
}

export default function JobCard({
  job,
  onOpen,
  onMarkApplied,
  onSetFollowUp,
  onSkip,
}: {
  job: NormalizedJob;
  onOpen: (job: NormalizedJob) => void;
  onMarkApplied: (job: NormalizedJob) => void;
  onSetFollowUp: (job: NormalizedJob) => void;
  onSkip: (job: NormalizedJob) => void;
}) {
  return (
    <article className="rounded-[1.45rem] border border-white/10 bg-black/40 p-5 shadow-xl shadow-black/20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#00FF41]/25 bg-[#00FF41]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-[#8dffad]">
              {job.fit_score ?? 1}/10 fit
            </span>
            <RedFlagBadge flags={job.red_flags} risk={job.risk_level ?? "MEDIUM"} />
          </div>
          <h2 className="mt-4 text-xl font-black text-white">{job.title}</h2>
          <p className="mt-1 text-sm text-white/65">
            {job.company} | {job.location}
          </p>
        </div>

        <div className="sm:text-right">
          <p className="text-sm font-semibold text-white">{formatPay(job.pay_min, job.pay_max)}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">
            {job.job_type.replace("_", " ")} | {job.source}
          </p>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-white/62">
        {job.raw_description}
      </p>

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 uppercase tracking-[0.16em] text-white/50">
          {job.resume_profile_used?.replace("_", " ") ?? "profile pending"}
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 uppercase tracking-[0.16em] text-white/50">
          {getActionLabel(job.recommended_action)}
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 uppercase tracking-[0.16em] text-white/50">
          {job.status ?? "SAVED"}
        </span>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-4">
        <button
          className="rounded-xl bg-[#00FF41] px-4 py-3 text-sm font-black text-black transition hover:bg-[#8dffad]"
          onClick={() => onOpen(job)}
          type="button"
        >
          View Kit
        </button>
        <button
          className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/30"
          onClick={() => onMarkApplied(job)}
          type="button"
        >
          Mark Applied
        </button>
        <button
          className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/30"
          onClick={() => onSetFollowUp(job)}
          type="button"
        >
          Set Follow-Up
        </button>
        <button
          className="rounded-xl border border-red-400/20 px-4 py-3 text-sm font-semibold text-red-100 transition hover:border-red-300/40"
          onClick={() => onSkip(job)}
          type="button"
        >
          Skip
        </button>
      </div>
    </article>
  );
}
