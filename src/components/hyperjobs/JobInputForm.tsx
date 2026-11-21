"use client";

import { useEffect, useState } from "react";

type JobInputFormProps = {
  disabled?: boolean;
  prefill?: {
    jobTitle: string;
    company: string;
    jobUrl: string;
    jobDescription: string;
    nonce: number;
  } | null;
  onSubmit: (payload: {
    jobTitle: string;
    company: string;
    jobUrl: string;
    jobDescription: string;
  }) => void;
};

export default function JobInputForm({
  disabled = false,
  prefill = null,
  onSubmit,
}: JobInputFormProps) {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  useEffect(() => {
    if (!prefill) {
      return;
    }

    setJobTitle(prefill.jobTitle);
    setCompany(prefill.company);
    setJobUrl(prefill.jobUrl);
    setJobDescription(prefill.jobDescription);
  }, [prefill]);

  const canSubmit = Boolean(jobDescription.trim()) && !disabled;

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();

        if (!jobDescription.trim()) {
          return;
        }

        onSubmit({
          jobTitle: jobTitle.trim(),
          company: company.trim(),
          jobUrl: jobUrl.trim(),
          jobDescription: jobDescription.trim(),
        });
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Job title
          </span>
          <input
            className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            onChange={(event) => setJobTitle(event.currentTarget.value)}
            placeholder="Operations lead, dispatcher, warehouse supervisor..."
            value={jobTitle}
          />
        </label>
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Company
          </span>
          <input
            className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            onChange={(event) => setCompany(event.currentTarget.value)}
            placeholder="Optional but helpful"
            value={company}
          />
        </label>
      </div>
      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Job URL
        </span>
        <input
          className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
          onChange={(event) => setJobUrl(event.currentTarget.value)}
          placeholder="https://example.com/job-posting"
          type="url"
          value={jobUrl}
        />
      </label>
      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Job description
        </span>
        <textarea
          className="min-h-64 resize-y rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
          onChange={(event) => setJobDescription(event.currentTarget.value)}
          placeholder="Paste the real posting here. Duties, requirements, schedule, location, pay, and benefits all help the score."
          value={jobDescription}
        />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          OpenClaw-compatible fields stay accepted. HyperJobs still scores first, then only tailors when the fit is worth the tokens.
        </p>
        <button
          className="rounded-md bg-[var(--fm-melon)] px-5 py-3 text-sm font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canSubmit}
          type="submit"
        >
          {disabled ? "Working..." : "Score and Tailor"}
        </button>
      </div>
    </form>
  );
}
