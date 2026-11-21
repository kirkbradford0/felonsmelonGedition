"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearClawPrefill, readClawPrefill } from "../../lib/fm/claw/storage";
import { getHyperJobsAuthHeaders, useHyperJobsAccessState } from "../../lib/hyperjobs/browser-auth";
import type { ScoreResult, TailorResult } from "../../lib/hyperjobs/types";
import { FMPanel, FMPanelHeader, FMMetaPill } from "../fm/FMProductPrimitives";
import FMProductShell from "../fm/FMProductShell";
import { useFMShellState } from "../fm/useFMShellState";
import AccessGate from "./AccessGate";
import FitScoreCard from "./FitScoreCard";
import JobInputForm from "./JobInputForm";
import LiveJobFinder from "./LiveJobFinder";
import OutputPanel from "./OutputPanel";
import ResumeUploader from "./ResumeUploader";

type WorkspaceState = "idle" | "processing" | "done" | "skipped" | "error";

export default function HyperJobsWorkspace() {
  const shell = useFMShellState();
  const access = useHyperJobsAccessState();
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [state, setState] = useState<WorkspaceState>("idle");
  const [score, setScore] = useState<ScoreResult | null>(null);
  const [tailor, setTailor] = useState<TailorResult | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobPrefill, setJobPrefill] = useState<{
    jobTitle: string;
    company: string;
    jobUrl: string;
    jobDescription: string;
    nonce: number;
  } | null>(null);
  const [error, setError] = useState("");

  const showGate = access.status === "signed_out" || access.status === "unavailable";

  useEffect(() => {
    const prefill = readClawPrefill();
    if (!prefill) {
      return;
    }

    setJobPrefill({
      jobTitle: prefill.jobTitle,
      company: prefill.company,
      jobUrl: prefill.jobUrl,
      jobDescription: prefill.jobDescription,
      nonce: Date.now(),
    });
    setJobTitle(prefill.jobTitle);
    setCompany(prefill.company);
    clearClawPrefill();
  }, []);

  return (
    <FMProductShell
      description="Drop a resume, paste a real job, and let HyperJobs score the fit before it burns tokens on tailoring."
      eyebrow="HyperJobs"
      rightSlot={
        <div className="grid gap-2">
          <Link
            className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-center text-sm font-black text-black"
            href="/hyperjobs/dashboard"
          >
            Open tracker
          </Link>
          <FMMetaPill tone={showGate ? "yellow" : "green"}>
            {showGate ? "Locked" : "Ready"}
          </FMMetaPill>
        </div>
      }
      title="AI-scored application tailoring."
      {...shell}
    >
      {access.status === "loading" ? (
        <FMPanel className="grid min-h-96 place-items-center">
          <div className="grid gap-4 text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
              Checking session
            </p>
          </div>
        </FMPanel>
      ) : showGate ? (
        <AccessGate mode={access.status === "unavailable" ? "unavailable" : "signed_out"} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="grid content-start gap-4">
            <FMPanel>
              <FMPanelHeader
                eyebrow="Step 1"
                title="Load the resume"
                description="HyperJobs extracts plain text on the server so the same resume parser works locally and in Vercel."
                right={resumeFileName ? <FMMetaPill tone="green">{resumeFileName}</FMMetaPill> : null}
              />
              <div className="p-4">
                <ResumeUploader
                  onResumeParsed={(text, fileName) => {
                    setResumeText(text);
                    setResumeFileName(fileName);
                    setState("idle");
                    setError("");
                    setScore(null);
                    setTailor(null);
                    setApplicationId(null);
                  }}
                />
              </div>
            </FMPanel>

            <FMPanel>
              <FMPanelHeader
                eyebrow="Step 2"
                title="Find live roles or paste the role"
                description="Pull active listings first, then run score and tailor. If fit is below 50, HyperJobs stops early to save tokens."
              />
              <div className="grid gap-4 p-4">
                <div className="rounded-lg border border-[var(--fm-border)] bg-black/20 p-4">
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Live hiring feed
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Pull active postings from real job feeds, flag risk patterns, and load the role into tailoring with one click.
                  </p>
                  <div className="mt-4">
                    <LiveJobFinder
                      disabled={state === "processing" || !resumeText}
                      onUseJob={(payload) => {
                        setJobPrefill({
                          ...payload,
                          nonce: Date.now(),
                        });
                        setState("idle");
                        setError("");
                        setScore(null);
                        setTailor(null);
                        setApplicationId(null);
                      }}
                    />
                  </div>
                </div>
                <JobInputForm
                  disabled={state === "processing" || !resumeText}
                  prefill={jobPrefill}
                  onSubmit={(payload) => {
                    void (async () => {
                      if (!resumeText.trim()) {
                        setError("Upload a resume before you score a job.");
                        setState("error");
                        return;
                      }

                      setState("processing");
                      setError("");
                      setScore(null);
                      setTailor(null);
                      setApplicationId(null);
                      setJobTitle(payload.jobTitle);
                      setCompany(payload.company);

                      try {
                        const headers = await getHyperJobsAuthHeaders();
                        const response = await fetch("/api/hyperjobs/tailor", {
                          body: JSON.stringify({
                            resumeText,
                            ...payload,
                          }),
                          headers,
                          method: "POST",
                        });
                        const data = (await response.json()) as {
                          skipped?: boolean;
                          score?: ScoreResult;
                          tailor?: TailorResult;
                          application_id?: string;
                          error?: string;
                        };

                        if (!response.ok || !data.score) {
                          throw new Error(data.error || "Tailoring failed.");
                        }

                        setScore(data.score);

                        if (data.skipped) {
                          setTailor(null);
                          setApplicationId(null);
                          setState("skipped");
                          return;
                        }

                        if (!data.tailor) {
                          throw new Error("Tailored output was missing from the response.");
                        }

                        setTailor(data.tailor);
                        setApplicationId(data.application_id ?? null);
                        setState("done");
                      } catch (issue) {
                        setError(
                          issue instanceof Error ? issue.message : "Tailoring failed.",
                        );
                        setState("error");
                      }
                    })();
                  }}
                />
              </div>
            </FMPanel>
          </div>

          <div className="grid content-start gap-4">
            <FMPanel>
              <FMPanelHeader
                eyebrow="Run State"
                title="What HyperJobs is doing"
                description="This lane shows the live state of the current tailoring run."
                right={
                  <FMMetaPill
                    tone={
                      state === "done"
                        ? "green"
                        : state === "skipped"
                          ? "yellow"
                          : state === "error"
                            ? "red"
                            : "neutral"
                    }
                  >
                    {state}
                  </FMMetaPill>
                }
              />
              <div className="p-5">
                {state === "processing" ? (
                  <div className="grid min-h-64 place-items-center">
                    <div className="max-w-md text-center">
                      <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
                      <p className="mt-4 text-lg font-black text-white">
                        Scoring, then tailoring if the fit clears the bar.
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        HyperJobs scores first, then stops early below 50 so bad-fit roles do not waste generation time.
                      </p>
                    </div>
                  </div>
                ) : state === "error" ? (
                  <div className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
                    {error}
                  </div>
                ) : state === "skipped" && score ? (
                  <div className="grid gap-4">
                    <FitScoreCard score={score} />
                    <div className="rounded-lg border border-amber-400/20 bg-amber-400/10 p-4 text-sm leading-7 text-amber-50">
                      This role stayed below the 50-point threshold, so HyperJobs returned the score and stopped before generating a tailored kit.
                    </div>
                  </div>
                ) : state === "done" && score && tailor ? (
                  <div className="grid gap-4">
                    <FitScoreCard score={score} />
                    <OutputPanel
                      company={company}
                      jobTitle={jobTitle}
                      score={score}
                      tailor={tailor}
                    />
                    {applicationId ? (
                      <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">
                        Saved to your tracker.{" "}
                        <Link className="font-semibold underline" href="/hyperjobs/dashboard">
                          Open the dashboard
                        </Link>
                        .
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="grid min-h-64 place-items-center rounded-lg border border-[var(--fm-border)] bg-black/20 px-6 py-10 text-center">
                    <div className="max-w-md">
                      <p className="text-lg font-black text-white">
                        Ready when your resume and job are in.
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Upload the resume, paste the job, and HyperJobs will score the role before deciding whether to tailor.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </FMPanel>
          </div>
        </div>
      )}
    </FMProductShell>
  );
}
