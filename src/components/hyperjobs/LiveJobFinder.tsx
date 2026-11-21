"use client";

import { useEffect, useMemo, useState } from "react";
import { getHyperJobsAuthHeaders } from "../../lib/hyperjobs/browser-auth";
import type { LiveJob, LiveJobAction, LiveJobsResponse } from "../../lib/hyperjobs/live-jobs-types";
import { FMMetaPill } from "../fm/FMProductPrimitives";

type LiveJobFinderProps = {
  disabled?: boolean;
  onUseJob: (payload: {
    jobTitle: string;
    company: string;
    jobUrl: string;
    jobDescription: string;
  }) => void;
};

function getTrustTone(score: number) {
  if (score >= 80) {
    return "green";
  }
  if (score >= 65) {
    return "blue";
  }
  if (score >= 50) {
    return "yellow";
  }
  return "red";
}

export default function LiveJobFinder({
  disabled = false,
  onUseJob,
}: LiveJobFinderProps) {
  const [query, setQuery] = useState("warehouse");
  const [country, setCountry] = useState("US");
  const [limit, setLimit] = useState(12);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [attribution, setAttribution] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const hasJobs = jobs.length > 0;

  const summary = useMemo(() => {
    if (!jobs.length) {
      return { highTrust: 0, recordSignals: 0, riskSignals: 0 };
    }

    return {
      highTrust: jobs.filter((job) => job.trustScore >= 70).length,
      recordSignals: jobs.reduce((sum, job) => sum + job.recordSignals.length, 0),
      riskSignals: jobs.reduce((sum, job) => sum + job.riskSignals.length, 0),
    };
  }, [jobs]);

  const search = async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const headers = await getHyperJobsAuthHeaders();
      const response = await fetch(
        `/api/hyperjobs/live-jobs?q=${encodeURIComponent(query)}&country=${encodeURIComponent(country)}&limit=${limit}&page=1`,
        {
          cache: "no-store",
          headers,
        },
      );
      const data = (await response.json()) as LiveJobsResponse | { error?: string };

      if (!response.ok || !("jobs" in data) || !Array.isArray(data.jobs)) {
        throw new Error("error" in data ? data.error : "Could not load live jobs.");
      }

      setJobs(data.jobs);
      setAttribution(data.providerAttribution ?? []);
      setNotice(`Loaded ${data.jobs.length} live jobs.`);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not load live jobs.");
    } finally {
      setLoading(false);
    }
  };

  const trackAction = async (action: LiveJobAction, job: LiveJob) => {
    try {
      const headers = await getHyperJobsAuthHeaders();
      await fetch("/api/hyperjobs/live-jobs", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action,
          job: {
            id: job.id,
            source: job.source,
            title: job.title,
            company: job.company,
            applyUrl: job.applyUrl,
            trustScore: job.trustScore,
            recordSignals: job.recordSignals,
            riskSignals: job.riskSignals,
          },
        }),
      });
    } catch {
      // Logging failures should not block job workflow.
    }
  };

  useEffect(() => {
    void search();
    // Run once on first render to show active jobs immediately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-[1.3fr_10rem_8rem_auto]">
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Search real hiring roles
          </span>
          <input
            className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="warehouse, forklift, support, driver, kitchen"
            value={query}
          />
        </label>
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Country
          </span>
          <input
            className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            maxLength={2}
            onChange={(event) => setCountry(event.currentTarget.value.toUpperCase())}
            placeholder="US"
            value={country}
          />
        </label>
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Limit
          </span>
          <input
            className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            max={20}
            min={5}
            onChange={(event) => setLimit(Math.max(5, Math.min(20, Number.parseInt(event.currentTarget.value || "12", 10) || 12)))}
            type="number"
            value={limit}
          />
        </label>
        <div className="grid content-end">
          <button
            className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            disabled={loading || disabled}
            onClick={() => {
              void search();
            }}
            type="button"
          >
            {loading ? "Loading..." : "Find live jobs"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FMMetaPill tone="blue">{summary.highTrust} strong-fit leads</FMMetaPill>
        <FMMetaPill tone="violet">{summary.recordSignals} record-context signals</FMMetaPill>
        <FMMetaPill tone={summary.riskSignals > 0 ? "red" : "green"}>
          {summary.riskSignals} risk flags
        </FMMetaPill>
      </div>

      {notice ? (
        <div className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-md border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      {hasJobs ? (
        <div className="grid gap-3">
          {jobs.map((job) => (
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={job.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-base font-black text-white">{job.title}</p>
                  <p className="mt-1 text-sm text-slate-400">
                    {job.company} · {job.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FMMetaPill tone={getTrustTone(job.trustScore)}>
                    trust {job.trustScore}
                  </FMMetaPill>
                  {job.salaryText ? (
                    <FMMetaPill tone="green">{job.salaryText}</FMMetaPill>
                  ) : (
                    <FMMetaPill tone="neutral">salary not listed</FMMetaPill>
                  )}
                  {job.ageDays !== null ? (
                    <FMMetaPill tone={job.ageDays <= 14 ? "green" : "yellow"}>
                      {job.ageDays}d old
                    </FMMetaPill>
                  ) : null}
                </div>
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-300">
                {job.excerpt || "No excerpt supplied by source."}
              </p>

              {job.recordSignals.length ? (
                <p className="mt-3 text-xs text-emerald-300">
                  Record-context signals: {job.recordSignals.join(", ")}
                </p>
              ) : null}
              {job.riskSignals.length ? (
                <p className="mt-2 text-xs text-red-300">
                  Risk check: {job.riskSignals.join(", ")}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="rounded-md bg-[var(--fm-melon)] px-3 py-2 text-sm font-black text-black transition hover:brightness-110 disabled:opacity-45"
                  disabled={disabled}
                  onClick={() => {
                    onUseJob({
                      jobTitle: job.title,
                      company: job.company,
                      jobUrl: job.applyUrl,
                      jobDescription: job.description || job.excerpt,
                    });
                    setNotice(`Loaded "${job.title}" into tailor input.`);
                    void trackAction("use_for_tailor", job);
                  }}
                  type="button"
                >
                  Use for tailor
                </button>
                <a
                  className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
                  href={job.applyUrl}
                  onClick={() => {
                    void trackAction("open", job);
                  }}
                  rel="noreferrer"
                  target="_blank"
                >
                  Open posting
                </a>
                <button
                  className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
                  onClick={() => {
                    void trackAction("save", job);
                    setNotice(`Saved "${job.title}" as a lead.`);
                  }}
                  type="button"
                >
                  Save lead
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : loading ? (
        <div className="grid min-h-48 place-items-center rounded-lg border border-[var(--fm-border)] bg-black/20">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--fm-border)] bg-black/20 p-6 text-center text-sm text-slate-400">
          No live jobs yet. Run a search to pull active listings.
        </div>
      )}

      {attribution.length ? (
        <p className="text-xs leading-6 text-slate-500">
          {attribution.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
