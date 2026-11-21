"use client";

import {
  getDebtPermissionSummary,
  getDebtSummaryRows,
} from "../../lib/fm-debt-summary";
import type { FMDebtSituationRecord } from "../../types/fm-financial";

type FMDebtSituationSummaryProps = {
  onEdit: () => void;
  record: FMDebtSituationRecord;
};

export default function FMDebtSituationSummary({
  onEdit,
  record,
}: FMDebtSituationSummaryProps) {
  return (
    <section
      aria-labelledby="fm-debt-summary-title"
      className="rounded-lg border border-[#00ff41]/25 bg-[#111318] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
            Saved debt context
          </p>
          <h3 className="mt-2 text-lg font-black text-white" id="fm-debt-summary-title">
            Debt situation added
          </h3>
          <p className="mt-2 text-sm leading-6 text-white/70">
            You can update this any time.
          </p>
        </div>
        <button
          className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:border-[#00ff41] focus:outline-none focus:ring-2 focus:ring-[#e8c96d]"
          onClick={onEdit}
          type="button"
        >
          Edit
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {getDebtSummaryRows(record).map((row) => (
          <div className="rounded-md border border-white/10 bg-black/35 p-3" key={row.label}>
            <p className="text-xs uppercase tracking-[0.18em] text-white/45">{row.label}</p>
            <p className="mt-2 text-sm font-semibold text-white">{row.value}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 rounded-md border border-white/10 bg-black/35 px-3 py-2 text-xs leading-5 text-white/55">
        Usage: {getDebtPermissionSummary(record)}
      </p>
    </section>
  );
}
