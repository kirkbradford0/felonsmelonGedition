"use client";

import { useEffect, useState } from "react";
import { getHyperJobsAuthHeaders } from "../../lib/hyperjobs/browser-auth";
import type {
  HyperJobsApplication,
  HyperJobsStatus,
} from "../../lib/hyperjobs/types";
import { FMPanel, FMPanelHeader, FMMetaPill } from "../fm/FMProductPrimitives";

const STATUS_OPTIONS: HyperJobsStatus[] = [
  "queued",
  "applied",
  "viewed",
  "interview",
  "offer",
  "rejected",
];

function getStatusTone(status: HyperJobsStatus) {
  switch (status) {
    case "offer":
      return "green";
    case "interview":
      return "violet";
    case "viewed":
      return "yellow";
    case "applied":
      return "blue";
    case "rejected":
      return "red";
    default:
      return "neutral";
  }
}

export default function ApplicationTracker() {
  const [applications, setApplications] = useState<HyperJobsApplication[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadApplications = async () => {
    setLoading(true);
    setError("");

    try {
      const headers = await getHyperJobsAuthHeaders();
      const response = await fetch("/api/hyperjobs/track", {
        cache: "no-store",
        headers,
      });
      const data = (await response.json()) as
        | HyperJobsApplication[]
        | { error?: string };

      if (!response.ok || !Array.isArray(data)) {
        throw new Error(
          Array.isArray(data) ? "Could not load applications." : data.error,
        );
      }

      setApplications(data);
    } catch (issue) {
      setError(
        issue instanceof Error ? issue.message : "Could not load applications.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApplications();
  }, []);

  const stats = {
    total: applications.length,
    submitted: applications.filter((application) => application.status !== "queued").length,
    interviews: applications.filter((application) => application.status === "interview")
      .length,
    offers: applications.filter((application) => application.status === "offer").length,
  };

  const updateStatus = async (id: string, status: HyperJobsStatus) => {
    setBusyId(id);
    setError("");

    try {
      const headers = await getHyperJobsAuthHeaders();
      const response = await fetch("/api/hyperjobs/track", {
        body: JSON.stringify({ id, status }),
        headers,
        method: "PATCH",
      });
      const data = (await response.json()) as {
        application?: HyperJobsApplication;
        error?: string;
      };

      if (!response.ok || !data.application) {
        throw new Error(data.error || "Status update failed.");
      }

      setApplications((current) =>
        current.map((application) =>
          application.id === id ? data.application! : application,
        ),
      );
      setNotice("Status updated.");
    } catch (issue) {
      setError(
        issue instanceof Error ? issue.message : "Status update failed.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const copyFollowUp = async (id: string) => {
    setBusyId(id);
    setError("");

    try {
      const headers = await getHyperJobsAuthHeaders();
      const response = await fetch("/api/hyperjobs/track", {
        body: JSON.stringify({ action: "follow-up", id }),
        headers,
        method: "POST",
      });
      const data = (await response.json()) as { draft?: string; error?: string };

      if (!response.ok || !data.draft) {
        throw new Error(data.error || "Could not draft a follow-up.");
      }

      await navigator.clipboard.writeText(data.draft);
      setNotice("Follow-up copied to clipboard.");
    } catch (issue) {
      setError(
        issue instanceof Error ? issue.message : "Could not draft a follow-up.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total", value: stats.total },
          { label: "Submitted", value: stats.submitted },
          { label: "Interviews", value: stats.interviews },
          { label: "Offers", value: stats.offers },
        ].map((stat) => (
          <FMPanel className="p-4" key={stat.label}>
            <p className="text-3xl font-black text-white">{stat.value}</p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              {stat.label}
            </p>
          </FMPanel>
        ))}
      </div>

      <FMPanel>
        <FMPanelHeader
          eyebrow="Tracker"
          title="Tailored applications"
          description="Every HyperJobs run that cleared the score threshold lives here. Status changes stay scoped to the signed-in FM account."
          right={<FMMetaPill tone="blue">{applications.length} active rows</FMMetaPill>}
        />
        <div className="grid gap-3 p-4">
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
          {loading ? (
            <div className="grid min-h-56 place-items-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
            </div>
          ) : applications.length ? (
            applications.map((application) => (
              <div
                className="rounded-lg border border-[var(--fm-border)] bg-black/25"
                key={application.id}
              >
                <button
                  className="grid w-full gap-4 px-4 py-4 text-left transition hover:bg-white/[0.03] md:grid-cols-[1.3fr_8rem_10rem]"
                  onClick={() =>
                    setExpandedId((current) =>
                      current === application.id ? null : application.id,
                    )
                  }
                  type="button"
                >
                  <div>
                    <p className="text-base font-black text-white">
                      {application.job_title || "Untitled role"}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {application.company || "Unknown company"}
                    </p>
                  </div>
                  <div className="grid gap-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Fit score
                    </p>
                    <p className="text-2xl font-black text-white">
                      {application.fit_score}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-start justify-end gap-2">
                    <FMMetaPill tone={getStatusTone(application.status)}>
                      {application.status}
                    </FMMetaPill>
                    {application.record_friendly ? (
                      <FMMetaPill tone="violet">Record-friendly</FMMetaPill>
                    ) : null}
                    {application.remote ? (
                      <FMMetaPill tone="blue">Remote</FMMetaPill>
                    ) : null}
                  </div>
                </button>
                {expandedId === application.id ? (
                  <div className="grid gap-4 border-t border-[var(--fm-border)] px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-2 text-sm text-slate-300">
                        <span>Status</span>
                        <select
                          className="rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none"
                          disabled={busyId === application.id}
                          onChange={(event) => {
                            void updateStatus(
                              application.id,
                              event.currentTarget.value as HyperJobsStatus,
                            );
                          }}
                          value={application.status}
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
                        onClick={async () => {
                          if (application.cover_letter) {
                            await navigator.clipboard.writeText(
                              application.cover_letter,
                            );
                            setNotice("Cover letter copied.");
                          }
                        }}
                        type="button"
                      >
                        Copy cover letter
                      </button>
                      <button
                        className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
                        onClick={async () => {
                          if (application.tailored_resume) {
                            await navigator.clipboard.writeText(
                              application.tailored_resume,
                            );
                            setNotice("Resume copied.");
                          }
                        }}
                        type="button"
                      >
                        Copy resume
                      </button>
                      <button
                        className="rounded-md bg-[var(--fm-melon)] px-3 py-2 text-sm font-black text-black disabled:opacity-45"
                        disabled={busyId === application.id}
                        onClick={() => {
                          void copyFollowUp(application.id);
                        }}
                        type="button"
                      >
                        Draft follow-up
                      </button>
                      {application.job_url ? (
                        <a
                          className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
                          href={application.job_url}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Open posting
                        </a>
                      ) : null}
                    </div>
                    {application.ats_keywords.length ? (
                      <div className="flex flex-wrap gap-2">
                        {application.ats_keywords.map((keyword) => (
                          <span
                            className="rounded-full border border-[var(--fm-border)] bg-black/25 px-3 py-1.5 text-xs text-white"
                            key={keyword}
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                      Created{" "}
                      {new Date(application.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ) : null}
              </div>
            ))
          ) : (
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-6 text-center">
              <p className="text-lg font-black text-white">No HyperJobs applications yet.</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Tailor your first role from the HyperJobs workspace and it will show up here automatically.
              </p>
            </div>
          )}
        </div>
      </FMPanel>
    </div>
  );
}
