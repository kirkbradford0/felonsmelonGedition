"use client";

import { useState } from "react";
import { FMPanel, FMPanelHeader, FMMetaPill } from "../fm/FMProductPrimitives";
import type { ScoreResult, TailorResult } from "../../lib/hyperjobs/types";

type OutputPanelProps = {
  company: string;
  jobTitle: string;
  score: ScoreResult;
  tailor: TailorResult;
};

type TabId = "resume" | "cover" | "keywords";

function buildFileName(prefix: string, jobTitle: string, company: string) {
  const slug = `${company}-${jobTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${prefix}-${slug || "hyperjobs-output"}.txt`;
}

export default function OutputPanel({
  company,
  jobTitle,
  score,
  tailor,
}: OutputPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("resume");
  const [copied, setCopied] = useState(false);

  const activeText =
    activeTab === "resume"
      ? tailor.tailored_resume
      : activeTab === "cover"
        ? tailor.cover_letter
        : tailor.ats_keywords.join("\n");

  const activeFileName =
    activeTab === "resume"
      ? buildFileName("resume", jobTitle, company)
      : activeTab === "cover"
        ? buildFileName("cover-letter", jobTitle, company)
        : buildFileName("ats-keywords", jobTitle, company);

  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="Output"
        title="Tailored application kit"
        description="Resume, cover letter, and ATS keywords generated from the score-approved job."
        right={
          <div className="flex flex-wrap gap-2">
            <FMMetaPill tone={score.recommendation === "auto-apply" ? "green" : "yellow"}>
              {score.recommendation}
            </FMMetaPill>
            {tailor.record_statement_used ? (
              <FMMetaPill tone="violet">Record statement used</FMMetaPill>
            ) : null}
          </div>
        }
      />
      <div className="border-b border-[var(--fm-border)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "resume" as const, label: "Tailored resume" },
            { id: "cover" as const, label: "Cover letter" },
            {
              id: "keywords" as const,
              label: `ATS keywords (${tailor.ats_keywords.length})`,
            },
          ].map((tab) => (
            <button
              className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-white"
                  : "border-[var(--fm-border)] bg-black/20 text-slate-400 hover:text-white"
              }`}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              {tab.label}
            </button>
          ))}
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-white"
              onClick={async () => {
                await navigator.clipboard.writeText(activeText);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }}
              type="button"
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              className="rounded-md bg-[var(--fm-melon)] px-3 py-2 text-sm font-black text-black"
              onClick={() => {
                const blob = new Blob([activeText], {
                  type: "text/plain;charset=utf-8",
                });
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = activeFileName;
                anchor.click();
                URL.revokeObjectURL(url);
              }}
              type="button"
            >
              Download
            </button>
          </div>
        </div>
      </div>
      {activeTab === "keywords" ? (
        <div className="flex flex-wrap gap-2 p-4">
          {tailor.ats_keywords.map((keyword) => (
            <span
              className="rounded-full border border-[var(--fm-border)] bg-black/25 px-3 py-1.5 text-sm text-white"
              key={keyword}
            >
              {keyword}
            </span>
          ))}
        </div>
      ) : (
        <pre className="max-h-[42rem] overflow-auto p-4 text-sm leading-7 text-slate-100 whitespace-pre-wrap">
          {activeText}
        </pre>
      )}
    </FMPanel>
  );
}
