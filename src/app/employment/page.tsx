"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ApplicationOutput from "../../components/employment/ApplicationOutput";
import FollowUpPanel from "../../components/employment/FollowUpPanel";
import InterviewPrepPanel from "../../components/employment/InterviewPrepPanel";
import JobInputCard from "../../components/employment/JobInputCard";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../../components/fm/FMProductPrimitives";
import FMProductShell from "../../components/fm/FMProductShell";
import { useFMShellState } from "../../components/fm/useFMShellState";
import { FM_REFERRAL_UNLOCK_COUNT } from "../../lib/fm-access";
import { clearClawPrefill, readClawPrefill } from "../../lib/fm/claw/storage";
import { buildFMEmploymentEngineResult } from "../../lib/employment/fm-employment-engine";
import type {
  FMEmploymentEngineResult,
  FMJobInput,
} from "../../types/fm-employment-types";

const REFERRAL_EXPORTS_USED_KEY = "fm_employment_referral_exports_used_v1";

type CopyLabel = "cover-letter" | "follow-up";

function readReferralExportsUsed() {
  if (typeof window === "undefined") {
    return 0;
  }

  const value = Number.parseInt(window.localStorage.getItem(REFERRAL_EXPORTS_USED_KEY) ?? "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function saveReferralExportsUsed(value: number) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(REFERRAL_EXPORTS_USED_KEY, String(value));
}

function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function buildFullExport(result: FMEmploymentEngineResult) {
  return [
    "Employment Application Export",
    `Generated: ${new Date(result.generatedAt).toLocaleString()}`,
    `Role: ${result.job.normalizedTitle}`,
    result.job.company ? `Company: ${result.job.company}` : "",
    "",
    "Resume",
    result.application.resume,
    "",
    "Cover Letter",
    result.application.coverLetter,
    "",
    "Talking Points",
    result.application.keyTalkingPoints.map((point) => `- ${point}`).join("\n"),
    "",
    "Risk Flags",
    result.application.riskFlags.map((flag) => `- ${flag}`).join("\n"),
    "",
    "Guardrails",
    result.guardrails.map((guardrail) => `- ${guardrail}`).join("\n"),
  ].join("\n");
}

function buildSafeFileName(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "employment-application";
}

export default function EmploymentPage() {
  const shell = useFMShellState();
  const [jobInput, setJobInput] = useState<FMJobInput>({
    title: "",
    company: "",
    description: "",
    payRange: "",
    source: "manual",
  });
  const [result, setResult] = useState<FMEmploymentEngineResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAction, setLastAction] = useState("");
  const [referralExportsUsed, setReferralExportsUsed] = useState(0);
  const [referralExportActive, setReferralExportActive] = useState(false);

  useEffect(() => {
    setReferralExportsUsed(readReferralExportsUsed());
  }, []);

  useEffect(() => {
    const prefill = readClawPrefill();
    if (!prefill) {
      return;
    }

    setJobInput({
      title: prefill.jobTitle,
      company: prefill.company,
      description: prefill.jobDescription,
      payRange: "",
      source: "link",
    });
    setLastAction(`Loaded from Open Claw — ${prefill.skill} → ${prefill.company}. Hit analyze when ready.`);
    clearClawPrefill();
  }, []);

  const proUnlocked = shell.planStatus === "pro";
  const referralExportAvailable =
    !proUnlocked &&
    shell.referralsCount >= FM_REFERRAL_UNLOCK_COUNT &&
    referralExportsUsed < 1;
  const applicationUnlocked = proUnlocked || referralExportActive;
  const proToolsUnlocked = proUnlocked;

  const completion = useMemo(() => {
    if (!result) {
      return {
        proofCount: 0,
        riskCount: 0,
        fallbackUsed: false,
      };
    }

    return {
      proofCount: result.context.proofHighlights.length,
      riskCount: result.application.riskFlags.length,
      fallbackUsed: result.fallbackUsed,
    };
  }, [result]);

  function handleAnalyze() {
    setIsAnalyzing(true);
    setLastAction("");
    setReferralExportActive(false);
    setResult(buildFMEmploymentEngineResult(jobInput));
    setIsAnalyzing(false);
  }

  function handleUseReferralExport() {
    if (!referralExportAvailable) {
      return;
    }

    const nextUsed = referralExportsUsed + 1;
    setReferralExportsUsed(nextUsed);
    saveReferralExportsUsed(nextUsed);
    setReferralExportActive(true);
    setLastAction("Referral export unlocked for this application.");
  }

  async function copyText(text: string, label: CopyLabel) {
    if (!applicationUnlocked && label !== "follow-up") {
      return;
    }

    await navigator.clipboard.writeText(text);
    setLastAction("Copied.");
  }

  function handleDownloadResume() {
    if (!result || !applicationUnlocked) {
      return;
    }

    downloadTextFile(`${buildSafeFileName(result.job.normalizedTitle)}-resume.txt`, result.application.resume);
    setLastAction("Resume downloaded.");
  }

  function handleDownloadFullExport() {
    if (!result || !applicationUnlocked) {
      return;
    }

    downloadTextFile(`${buildSafeFileName(result.job.normalizedTitle)}-application.txt`, buildFullExport(result));
    setLastAction("Full export downloaded.");
  }

  return (
    <FMProductShell
      description="Turn intake, proof, and narrative into job-facing materials that stay honest and usable."
      eyebrow="Employment"
      rightSlot={
        <div className="grid gap-2">
          <FMMetaPill tone="green">Application ready</FMMetaPill>
          <FMMetaPill tone="green">Tools active</FMMetaPill>
        </div>
      }
      title="Employment Engine"
      {...shell}
    >
      <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#00ff41]/25 bg-[#08110a] p-4">
        <div>
          <p className="text-sm font-black text-white">Looking for work, not a packet yet?</p>
          <p className="mt-1 text-xs leading-5 text-white/60">
            Register employment interest. It is not an application, and it does not promise a
            placement.
          </p>
        </div>
        <Link
          className="rounded-lg border border-[#00ff41]/40 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-[#00ff41]"
          href="/employment/interest"
        >
          Register interest
        </Link>
      </section>

      <section className="mb-4 grid gap-3 md:grid-cols-3">
        {[
          ["Background hit", result ? "Checked" : "Waiting", "The engine flags risk language before the packet leaves."],
          ["Narrative packet", result ? "Drafted" : "Not yet", "Employer-safe words sit beside the application, not three screens away."],
          ["Next sortie", applicationUnlocked ? "Export ready" : "Preview", "The user sees what is ready and what still needs proof."],
        ].map(([label, value, body]) => (
          <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={label}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fm-muted)]">{label}</p>
            <p className="mt-2 text-2xl font-black text-white">{value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="grid content-start gap-4">
          <JobInputCard
            isAnalyzing={isAnalyzing}
            onAnalyze={handleAnalyze}
            onChange={setJobInput}
            value={jobInput}
          />

          <FMPanel>
            <FMPanelHeader
              eyebrow="Context Merge"
              title="Proof plus narrative, aimed at employment."
              description="The draft uses intake, obstacles, proof records, and employer-safe narrative framing."
              right={<FMMetaPill tone={completion.fallbackUsed ? "yellow" : "green"}>{completion.fallbackUsed ? "Fallback" : "Ready"}</FMMetaPill>}
            />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-3xl font-black text-white">{completion.proofCount}</p>
                <p className="mt-2 text-sm text-slate-400">Proof signals</p>
              </div>
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-3xl font-black text-white">{completion.riskCount}</p>
                <p className="mt-2 text-sm text-slate-400">Risk checks</p>
              </div>
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-3xl font-black text-white">
                  {referralExportAvailable ? "1" : "0"}
                </p>
                <p className="mt-2 text-sm text-slate-400">Referral exports</p>
              </div>
            </div>
            {lastAction ? (
              <p className="border-t border-[var(--fm-border)] p-4 text-sm font-semibold text-emerald-200">
                {lastAction}
              </p>
            ) : null}
          </FMPanel>
        </div>

        <ApplicationOutput
          onCopyCoverLetter={() => {
            if (result) {
              void copyText(result.application.coverLetter, "cover-letter");
            }
          }}
          onDownloadFullExport={handleDownloadFullExport}
          onDownloadResume={handleDownloadResume}
          onUseReferralExport={handleUseReferralExport}
          output={result?.application ?? null}
          referralExportAvailable={referralExportAvailable}
          unlocked={applicationUnlocked}
        />
      </div>

      <div className="mt-4 grid gap-4">
        <FollowUpPanel
          followUps={result?.followUps ?? null}
          onCopy={(message) => {
            if (proToolsUnlocked) {
              void copyText(message, "follow-up");
            }
          }}
          unlocked={proToolsUnlocked}
        />
        <InterviewPrepPanel prep={result?.interviewPrep ?? null} unlocked={proToolsUnlocked} />
      </div>
    </FMProductShell>
  );
}
