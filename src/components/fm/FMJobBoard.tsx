"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FMMetaPill } from "./FMProductPrimitives";

type JobFilterType = "all" | "fit-score" | "risk-level" | "job-type" | "status";

interface FMJob {
  id: string;
  title: string;
  company: string;
  location: string;
  jobType: "full_time" | "part_time" | "contract" | "gig";
  source: "indeed" | "linkedin" | "direct" | "manual";
  payMin?: number;
  payMax?: number;
  fitScore?: number;
  riskLevel?: "LOW" | "MEDIUM" | "HIGH";
  recommendedAction?: "APPLY" | "APPLY_WITH_NOTE" | "REVIEW" | "SKIP";
  status: "SAVED" | "KIT_READY" | "APPLIED" | "FOLLOW_UP_DUE" | "INTERVIEW" | "OFFER" | "PASS";
  redFlags: string[];
  appliedAt?: string;
  coachRecommendation?: {
    coachSlug: string;
    reason: string;
  };
}

interface FMJobBoardProps {
  jobs?: FMJob[];
  onJobSelect?: (job: FMJob) => void;
}

export default function FMJobBoard({ jobs = [], onJobSelect }: FMJobBoardProps) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<JobFilterType>("all");
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  const fitScoreColor = (score?: number) => {
    if (!score) return "neutral";
    if (score >= 8) return "green";
    if (score >= 6) return "yellow";
    if (score >= 4) return "blue";
    return "neutral";
  };

  const riskColor = (risk?: string) => {
    if (risk === "LOW") return "green";
    if (risk === "MEDIUM") return "yellow";
    if (risk === "HIGH") return "red";
    return "neutral";
  };

  const statusColor = (status: string) => {
    if (status === "APPLIED") return "blue";
    if (status === "INTERVIEW") return "yellow";
    if (status === "OFFER") return "green";
    if (status === "PASS") return "neutral";
    return "neutral";
  };

  const filteredJobs = useMemo(() => {
    if (filterType === "fit-score" && selectedFilter) {
      const minScore = parseInt(selectedFilter);
      return jobs.filter((j) => (j.fitScore || 0) >= minScore);
    }
    if (filterType === "risk-level" && selectedFilter) {
      return jobs.filter((j) => j.riskLevel === selectedFilter);
    }
    if (filterType === "job-type" && selectedFilter) {
      return jobs.filter((j) => j.jobType === selectedFilter);
    }
    if (filterType === "status" && selectedFilter) {
      return jobs.filter((j) => j.status === selectedFilter);
    }
    return jobs;
  }, [filterType, selectedFilter, jobs]);

  const jobTypeLabel = (type: string) => {
    return type
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  };

  const formatPay = (min?: number, max?: number) => {
    if (!min && !max) return "Not specified";
    if (min && max) return `$${min}k - $${max}k`;
    if (min) return `$${min}k+`;
    if (max) return `Up to $${max}k`;
    return "Not specified";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-white">Job Board</h1>
        <p className="mt-2 text-base leading-7 text-slate-400">
          Browse opportunities matched to your profile. Each job is scored for fit, tracked for
          risk factors, and guided by coach recommendations.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Saved</p>
          <p className="mt-2 text-2xl font-black text-white">{jobs.length}</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Applied</p>
          <p className="mt-2 text-2xl font-black text-white">
            {jobs.filter((j) => j.status === "APPLIED" || j.status === "INTERVIEW").length}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">High Fit</p>
          <p className="mt-2 text-2xl font-black text-white">
            {jobs.filter((j) => (j.fitScore || 0) >= 7).length}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Low Risk</p>
          <p className="mt-2 text-2xl font-black text-white">
            {jobs.filter((j) => j.riskLevel === "LOW").length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setFilterType("all");
              setSelectedFilter(null);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filterType === "all"
                ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
            }`}
          >
            All Jobs
          </button>
          <button
            onClick={() => {
              setFilterType("fit-score");
              setSelectedFilter("7");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filterType === "fit-score"
                ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
            }`}
          >
            High Fit (7+)
          </button>
          <button
            onClick={() => {
              setFilterType("risk-level");
              setSelectedFilter("LOW");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filterType === "risk-level"
                ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
            }`}
          >
            Low Risk
          </button>
          <button
            onClick={() => {
              setFilterType("status");
              setSelectedFilter("APPLIED");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filterType === "status"
                ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
            }`}
          >
            Applied
          </button>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        {/* Job List */}
        <div className="space-y-4 xl:col-span-2">
          {filteredJobs.length === 0 ? (
            <div className="rounded-lg border border-[var(--fm-border-strong)] bg-[var(--fm-surface-soft)] p-8 text-center">
              <p className="text-sm text-slate-400">No jobs match your filters. Add jobs to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredJobs.map((job) => (
                <button
                  key={job.id}
                  onClick={() => {
                    setSelectedJobId(job.id);
                    onJobSelect?.(job);
                  }}
                  className={`w-full rounded-lg border p-4 text-left transition ${
                    selectedJobId === job.id
                      ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                      : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)] hover:bg-[var(--fm-surface-raised)]"
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <h3 className="font-black text-white">{job.title}</h3>
                      <p className="text-sm text-slate-400">{job.company}</p>
                    </div>
                    {job.fitScore && (
                      <div className="text-right">
                        <FMMetaPill tone={fitScoreColor(job.fitScore)}>
                          Fit {job.fitScore}/10
                        </FMMetaPill>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <FMMetaPill tone="neutral">{jobTypeLabel(job.jobType)}</FMMetaPill>
                    {job.location && <FMMetaPill tone="neutral">{job.location}</FMMetaPill>}
                    <FMMetaPill tone={statusColor(job.status)}>{job.status}</FMMetaPill>
                    {job.riskLevel && <FMMetaPill tone={riskColor(job.riskLevel)}>{job.riskLevel} Risk</FMMetaPill>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Job Detail Panel */}
        {selectedJob ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
              <h2 className="text-xl font-black text-white">{selectedJob.title}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-400">{selectedJob.company}</p>
              {selectedJob.location && (
                <p className="mt-1 text-sm text-slate-500">{selectedJob.location}</p>
              )}

              <div className="mt-4 space-y-3 border-t border-[var(--fm-border)] pt-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Pay Range</p>
                  <p className="mt-1 text-sm font-semibold text-white">{formatPay(selectedJob.payMin, selectedJob.payMax)}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Job Type</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {jobTypeLabel(selectedJob.jobType)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Source</p>
                  <p className="mt-1 text-sm font-semibold text-white capitalize">{selectedJob.source}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {selectedJob.fitScore && (
                  <FMMetaPill tone={fitScoreColor(selectedJob.fitScore)}>
                    Fit: {selectedJob.fitScore}/10
                  </FMMetaPill>
                )}
                {selectedJob.riskLevel && (
                  <FMMetaPill tone={riskColor(selectedJob.riskLevel)}>
                    {selectedJob.riskLevel} Risk
                  </FMMetaPill>
                )}
                <FMMetaPill tone={statusColor(selectedJob.status)}>{selectedJob.status}</FMMetaPill>
              </div>
            </div>

            {selectedJob.redFlags.length > 0 && (
              <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-5">
                <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-red-400">
                  ⚠ Red Flags
                </h3>
                <ul className="space-y-2 text-sm text-slate-400">
                  {selectedJob.redFlags.map((flag, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-red-400">•</span>
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedJob.recommendedAction && (
              <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
                <h3 className="mb-2 text-sm font-black uppercase text-slate-400">Recommendation</h3>
                <p className="text-sm font-semibold text-white">{selectedJob.recommendedAction}</p>
              </div>
            )}

            <Link
              href={`/job-board/${selectedJob.id}`}
              className="inline-flex w-full justify-center rounded-lg border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]"
            >
              View full details & apply
            </Link>
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--fm-border-strong)] bg-[var(--fm-surface-soft)] p-5 text-center">
            <p className="text-sm text-slate-400">Select a job to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
