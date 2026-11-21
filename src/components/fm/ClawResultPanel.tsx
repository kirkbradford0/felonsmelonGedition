"use client";

import { saveClawPrefill } from "../../lib/fm/claw/storage";
import type { ClawJobHit, ClawSearchResponse } from "../../lib/fm/claw/types";

type ClawStatus = "idle" | "searching" | "result" | "empty" | "error";

type ClawResultPanelProps = {
  status: ClawStatus;
  data: ClawSearchResponse | null;
  error: string | null;
  skill: string;
};

function ClawIcon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-base transition ${
        active
          ? "animate-pulse border-[#00FF41]/50 bg-[#00FF41]/10"
          : "border-[#222222] bg-[#111111]"
      }`}
    >
      🦞
    </span>
  );
}

function TrustTone(score: number) {
  if (score >= 80) return "text-[#00FF41]";
  if (score >= 65) return "text-[#00BFFF]";
  if (score >= 50) return "text-[#F5A623]";
  return "text-[#FF3B3B]";
}

function JobActions({ job, skill }: { job: ClawJobHit; skill: string }) {
  function handlePrepInterview() {
    saveClawPrefill(skill, job);
    window.location.assign("/employment?from=claw");
  }

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <a
        className="rounded-xl bg-[#00FF41] px-4 py-2.5 text-xs font-black uppercase tracking-[0.1em] text-[#0a0a0a] transition hover:brightness-110"
        href={job.applyUrl}
        rel="noreferrer"
        target="_blank"
      >
        Apply now
      </a>
      <button
        className="rounded-xl border border-[#00FF41]/40 px-4 py-2.5 text-xs font-semibold text-[#00FF41] transition hover:bg-[#00FF41]/10"
        onClick={handlePrepInterview}
        type="button"
      >
        Prep interview
      </button>
      <button
        className="rounded-xl border border-[#222222] px-4 py-2.5 text-xs font-semibold text-[#888888] transition hover:border-[#00BFFF]/40 hover:text-[#00BFFF]"
        onClick={() => {
          saveClawPrefill(skill, job);
          window.location.assign("/hyperjobs?from=claw");
        }}
        type="button"
      >
        Score &amp; tailor
      </button>
    </div>
  );
}

export default function ClawResultPanel({ status, data, error, skill }: ClawResultPanelProps) {
  if (status === "idle") {
    return null;
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#222222] bg-[#0f0f0f] p-4">
      <div className="flex items-start gap-3">
        <ClawIcon active={status === "searching"} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00FF41]">
            Open Claw · Sparky
          </p>

          {status === "searching" ? (
            <p className="mt-2 text-sm leading-6 text-[#888888]">
              Give me ten seconds — sending a little claw out to see who&apos;s hiring for{" "}
              <span className="text-[#F5F5F5]">{skill.trim()}</span>…
            </p>
          ) : null}

          {status === "error" ? (
            <p className="mt-2 text-sm text-[#FF3B3B]">{error ?? "Claw hit a snag. Keep going — we'll retry later."}</p>
          ) : null}

          {(status === "result" || status === "empty") && data?.sparkyNarration ? (
            <p className="mt-2 text-sm leading-7 text-[#F5F5F5]">{data.sparkyNarration}</p>
          ) : null}

          {status === "result" && data?.topJob ? (
            <div className="mt-3 rounded-xl border border-[#222222] bg-[#161616] p-3">
              <p className="text-sm font-semibold text-[#F5F5F5]">{data.topJob.title}</p>
              <p className="mt-1 text-xs text-[#888888]">
                {data.topJob.company}
                {data.topJob.location ? ` · ${data.topJob.location}` : ""}
                {data.topJob.salaryText ? ` · ${data.topJob.salaryText}` : ""}
              </p>
              <p className={`mt-1 text-xs font-semibold ${TrustTone(data.topJob.trustScore)}`}>
                Trust score {data.topJob.trustScore}
                {data.topJob.recordSignals.length
                  ? ` · ${data.topJob.recordSignals.slice(0, 2).join(", ")}`
                  : ""}
              </p>
              <JobActions job={data.topJob} skill={skill} />
            </div>
          ) : null}

          {status === "empty" && data ? (
            <p className="mt-2 text-xs text-[#888888]">
              No strong lead yet — finish intake and FM keeps the claw out on your dashboard.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}