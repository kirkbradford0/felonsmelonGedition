"use client";

import { useState } from "react";
import {
  FM_FINANCIAL_CARD_INTRO,
  FM_FINANCIAL_LEARNING_MODULES,
} from "../../lib/fm-financial-content";
import type { FMDebtSituationRecord } from "../../types/fm-financial";
import FMDebtInfoWhyModal from "./FMDebtInfoWhyModal";
import FMDebtSituationButton from "./FMDebtSituationButton";
import FMDebtSituationFlow from "./FMDebtSituationFlow";
import FMDebtSituationSummary from "./FMDebtSituationSummary";
import FMFinancialLearnModule from "./FMFinancialLearnModule";

type FMFinancialLearnCardProps = {
  authUserId: string | null;
  debtError?: string | null;
  debtLoading?: boolean;
  debtProfile: FMDebtSituationRecord | null;
  onDebtProfileChange: (record: FMDebtSituationRecord) => void;
};

export default function FMFinancialLearnCard({
  authUserId,
  debtError,
  debtLoading = false,
  debtProfile,
  onDebtProfileChange,
}: FMFinancialLearnCardProps) {
  const [showWhy, setShowWhy] = useState(false);
  const [showFlow, setShowFlow] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(
    FM_FINANCIAL_LEARNING_MODULES[0]?.id ?? null,
  );

  return (
    <section
      aria-labelledby="fm-financial-title"
      className="rounded-lg border border-white/10 bg-[#111111] p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
            Money pressure
          </p>
          <h2 className="mt-2 text-2xl font-black text-white" id="fm-financial-title">
            Money, Debt, and Options
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70">
            {FM_FINANCIAL_CARD_INTRO}
          </p>
        </div>
        {debtProfile ? (
          <span className="rounded-md border border-[#22c55e]/25 bg-[#052e16]/40 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#bbf7d0]">
            Context saved
          </span>
        ) : (
          <span className="rounded-md border border-white/10 bg-black/35 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
            Optional
          </span>
        )}
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {FM_FINANCIAL_LEARNING_MODULES.map((module) => {
          const expanded = expandedModuleId === module.id;

          return (
            <div className="rounded-lg border border-white/10 bg-black/25 p-3" key={module.id}>
              <button
                aria-expanded={expanded}
                className="flex w-full items-start justify-between gap-3 rounded-md px-1 py-1 text-left focus:outline-none focus:ring-2 focus:ring-[#e8c96d]"
                onClick={() => setExpandedModuleId(expanded ? null : module.id)}
                type="button"
              >
                <span>
                  <span className="block text-sm font-black text-white">{module.title}</span>
                  <span className="mt-1 block text-sm leading-6 text-white/60">{module.summary}</span>
                </span>
                <span className="text-sm font-semibold text-[#e8c96d]">
                  {expanded ? "Close" : "Open"}
                </span>
              </button>
              {expanded ? (
                <div className="mt-3">
                  <FMFinancialLearnModule module={module} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-lg border border-white/10 bg-black/35 p-4">
        <div className="flex flex-wrap gap-3">
          <FMDebtSituationButton
            disabled={debtLoading}
            onClick={() => {
              setSkipped(false);
              setShowFlow(true);
            }}
          />
          <button
            className="rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-[#00ff41] focus:outline-none focus:ring-2 focus:ring-[#e8c96d]"
            onClick={() => setShowWhy(true)}
            type="button"
          >
            Why are we asking this?
          </button>
          <button
            className="rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white/60 transition hover:border-white/25 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#e8c96d]"
            onClick={() => {
              setSkipped(true);
              setShowFlow(false);
            }}
            type="button"
          >
            Skip for now
          </button>
        </div>

        {!authUserId && showFlow ? (
          <p className="mt-4 rounded-md border border-[#00ff41]/25 bg-[#111318] px-3 py-2 text-sm leading-6 text-[#e8c96d]">
            Sign in first to save debt context to your private FM profile.
          </p>
        ) : null}
        {skipped ? (
          <p className="mt-4 text-sm leading-6 text-white/55">
            Skipped for now. You can add this later when it feels useful.
          </p>
        ) : null}
        {debtLoading ? (
          <p className="mt-4 text-sm leading-6 text-white/55">Loading debt context...</p>
        ) : null}
        {debtError ? (
          <p className="mt-4 rounded-md border border-red-400/25 bg-red-950/35 px-3 py-2 text-sm text-red-200">
            {debtError}
          </p>
        ) : null}
      </div>

      {debtProfile && !showFlow ? (
        <div className="mt-5">
          <FMDebtSituationSummary
            onEdit={() => {
              setSkipped(false);
              setShowFlow(true);
            }}
            record={debtProfile}
          />
        </div>
      ) : null}

      {authUserId && showFlow ? (
        <div className="mt-5">
          <FMDebtSituationFlow
            initialRecord={debtProfile}
            onCancel={() => setShowFlow(false)}
            onSaved={(record) => {
              onDebtProfileChange(record);
              setShowFlow(false);
            }}
          />
        </div>
      ) : null}

      {showWhy ? <FMDebtInfoWhyModal onClose={() => setShowWhy(false)} /> : null}
    </section>
  );
}
