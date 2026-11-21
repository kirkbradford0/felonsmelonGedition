"use client";

import Link from "next/link";
import type { FMApplicationOutput } from "../../types/fm-employment-types";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";

type ApplicationOutputProps = {
  output: FMApplicationOutput | null;
  unlocked: boolean;
  referralExportAvailable: boolean;
  onUseReferralExport: () => void;
  onCopyCoverLetter: () => void;
  onDownloadResume: () => void;
  onDownloadFullExport: () => void;
};

function OutputBlock({
  title,
  body,
  locked,
}: {
  title: string;
  body: string;
  locked: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
      <p className="text-sm font-black text-white">{title}</p>
      <pre
        className={`mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-sm leading-6 text-slate-300 ${
          locked ? "select-none blur-[3px]" : ""
        }`}
      >
        {body}
      </pre>
    </div>
  );
}

export default function ApplicationOutput({
  output,
  unlocked,
  referralExportAvailable,
  onUseReferralExport,
  onCopyCoverLetter,
  onDownloadResume,
  onDownloadFullExport,
}: ApplicationOutputProps) {
  const hasOutput = Boolean(output);
  const locked = hasOutput && !unlocked;

  return (
    <FMPanel className="relative overflow-hidden">
      <FMPanelHeader
        eyebrow="Application Output"
        title="Targeted application draft"
        description="Resume, cover letter, talking points, and risk flags built from current proof."
        right={
          output ? (
            <FMMetaPill tone={unlocked ? "green" : "melon"}>
              {unlocked ? "Export ready" : "Preview locked"}
            </FMMetaPill>
          ) : (
            <FMMetaPill tone="neutral">Waiting</FMMetaPill>
          )
        }
      />

      {output ? (
        <div className="grid gap-4 p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
              <FMMetaPill tone={output.confidenceScore >= 75 ? "green" : "yellow"}>
                Confidence
              </FMMetaPill>
              <p className="mt-3 text-4xl font-black text-white">{output.confidenceScore}</p>
              <p className="mt-2 text-sm text-slate-400">Targeting strength</p>
            </div>
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4 md:col-span-2">
              <FMMetaPill tone={output.riskFlags.length > 1 ? "yellow" : "green"}>
                Risk check
              </FMMetaPill>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
                {output.riskFlags.slice(0, 3).map((flag) => (
                  <li key={flag}>- {flag}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <OutputBlock body={output.resume} locked={locked} title="Resume" />
            <OutputBlock body={output.coverLetter} locked={locked} title="Cover Letter" />
          </div>

          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
            <p className="text-sm font-black text-white">Talking Points</p>
            <ul className={`mt-3 grid gap-2 text-sm leading-6 text-slate-300 ${locked ? "select-none blur-[3px]" : ""}`}>
              {output.keyTalkingPoints.map((point) => (
                <li key={point}>- {point}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 border-t border-[var(--fm-border)] pt-4 sm:flex-row sm:flex-wrap">
            <button
              className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!unlocked}
              onClick={onDownloadResume}
              type="button"
            >
              Download Resume
            </button>
            <button
              className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!unlocked}
              onClick={onCopyCoverLetter}
              type="button"
            >
              Copy Cover Letter
            </button>
            <button
              className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!unlocked}
              onClick={onDownloadFullExport}
              type="button"
            >
              Full Export
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-6 text-sm leading-6 text-slate-400">
            Add a role and analyze it. The first draft appears here.
          </div>
        </div>
      )}

      {locked ? (
        <div className="absolute inset-0 grid place-items-center bg-[#06080d]/70 p-4 backdrop-blur-sm">
          <div className="max-w-sm rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] p-5 text-center shadow-[0_18px_60px_rgba(0,0,0,0.35)]">
            <FMMetaPill tone="melon">Unlock to Apply</FMMetaPill>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Preview is visible. Copy, download, and export unlock with Pro or one referral export.
            </p>
            <div className="mt-4 grid gap-2">
              {referralExportAvailable ? (
                <button
                  className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                  onClick={onUseReferralExport}
                  type="button"
                >
                  Use Referral Export
                </button>
              ) : null}
              <Link
                className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
                href="/pricing"
              >
                Start FM+
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </FMPanel>
  );
}
