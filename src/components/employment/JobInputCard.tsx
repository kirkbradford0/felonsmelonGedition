"use client";

import type { FMJobInput } from "../../types/fm-employment-types";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type JobInputCardProps = {
  value: FMJobInput;
  onChange: (value: FMJobInput) => void;
  onAnalyze: () => void;
  isAnalyzing?: boolean;
};

export default function JobInputCard({
  value,
  onChange,
  onAnalyze,
  isAnalyzing = false,
}: JobInputCardProps) {
  const canAnalyze = Boolean(value.title.trim() || value.description?.trim());

  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Job Input"
        title="Start with the real role."
        description="Paste the job, add the company if you know it, and keep the target honest."
        right={<FMMetaPill tone={value.source === "link" ? "blue" : "teal"}>{value.source ?? "manual"}</FMMetaPill>}
      />
      <div className="grid gap-4 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Job title
            </span>
            <input
              className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
              onChange={(event) => onChange({ ...value, title: event.currentTarget.value })}
              placeholder="Warehouse lead, driver, line cook..."
              value={value.title}
            />
          </label>

          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Company
            </span>
            <input
              className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
              onChange={(event) => onChange({ ...value, company: event.currentTarget.value })}
              placeholder="Optional"
              value={value.company ?? ""}
            />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_14rem]">
          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Pay range
            </span>
            <input
              className="min-h-11 rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
              onChange={(event) => onChange({ ...value, payRange: event.currentTarget.value })}
              placeholder="$20-$24/hr, salary, unknown"
              value={value.payRange ?? ""}
            />
          </label>

          <fieldset className="grid gap-2">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Source
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {(["manual", "link"] as const).map((source) => (
                <button
                  className={`min-h-11 rounded-md border px-3 py-2 text-sm font-semibold transition ${
                    (value.source ?? "manual") === source
                      ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-white"
                      : "border-[var(--fm-border)] bg-black/20 text-slate-400 hover:text-white"
                  }`}
                  key={source}
                  onClick={() => onChange({ ...value, source })}
                  type="button"
                >
                  {source === "manual" ? "Manual" : "Link"}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Job description or link
          </span>
          <textarea
            className="min-h-56 resize-y rounded-md border border-[var(--fm-border)] bg-black/25 px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[var(--fm-border-accent)]"
            onChange={(event) => onChange({ ...value, description: event.currentTarget.value })}
            placeholder="Paste the post, requirements, duties, schedule, or link."
            value={value.description ?? ""}
          />
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-slate-400">
            Real proof only. No fake credentials, jobs, references, or claims.
          </p>
          <button
            className="rounded-md bg-[var(--fm-melon)] px-5 py-3 text-sm font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            disabled={!canAnalyze || isAnalyzing}
            onClick={onAnalyze}
            type="button"
          >
            {isAnalyzing ? "Analyzing..." : "Analyze Job"}
          </button>
        </div>
      </div>
    </FMPanel>
  );
}
