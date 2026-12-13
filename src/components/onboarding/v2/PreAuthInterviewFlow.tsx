"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GATE_A_CORE_QUESTIONS, type IntakeQuestion } from "@/lib/fm-v2/intake-questions";
import {
  CLEAR_CONTENT_PRESET_TAGS,
  FRICTION_STARTER_CHIPS,
  GOAL_STARTER_CHIPS,
  MISSION_PROMPT_STARTERS,
  UPLOADED_RESUME_STORAGE_KEY,
  createInitialLivingInterviewState,
  extractMissionGoalsAndBlockers,
  formatContextSheetDownloadText,
  loadLivingInterviewContext,
  rebuildResumeFromOldOrGappedInput,
  recomputeLivingInterviewState,
  runNetScrapeForContext,
  saveLivingInterviewContext,
  type LivingInterviewContextState,
} from "@/lib/fm-living-interview-context";
import { applyDeploySessionCookies } from "@/lib/fm-consent";
import { saveClientSessionContextPatch } from "@/lib/fm-master-flow";
import { isSupabaseConfigured, signUpWithEmail } from "@/lib/supabase";

export const GATE_A_DRAFT_KEY = "fm-gate-a-draft-v1";
export const GATE_A_QUESTIONS = GATE_A_CORE_QUESTIONS;

type WooshTarget =
  | null
  | "column1_2"
  | "column3"
  | "goals"
  | "frictions"
  | "letter"
  | "resume";

function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PreAuthInterviewFlow() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"living" | "classic">("living");
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [state, setState] = useState<LivingInterviewContextState>(() =>
    createInitialLivingInterviewState(),
  );
  const [wooshTarget, setWooshTarget] = useState<WooshTarget>(null);
  const [wooshLabel, setWooshLabel] = useState<string>("");
  const [password, setPassword] = useState("");
  const [signupStatus, setSignupStatus] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  // Employment doorway resume upload state
  const [resumeBusy, setResumeBusy] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [resumePasteText, setResumePasteText] = useState("");
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);

  // Classic 14-question fallback state
  const [classicIndex, setClassicIndex] = useState(0);
  const [classicAnswers, setClassicAnswers] = useState<Record<string, string | string[]>>({});

  useEffect(() => {
    const loaded = loadLivingInterviewContext();
    if (loaded) {
      setState(loaded);
      if (loaded.completed) {
        setStep(6);
      }
    }
  }, []);

  function triggerWoosh(target: WooshTarget, label: string) {
    setWooshTarget(target);
    setWooshLabel(label);
    window.setTimeout(() => {
      setWooshTarget((prev) => (prev === target ? null : prev));
    }, 650);
  }

  function updateAndSave(
    updater: (prev: LivingInterviewContextState) => LivingInterviewContextState,
  ) {
    setState((prev) => {
      const next = recomputeLivingInterviewState(updater(prev));
      saveLivingInterviewContext(next);
      return next;
    });
  }

  function handleAutoFillDemo() {
    const now = new Date();
    const demoName = "Marcus Vance";
    const demoLoc = "Provo, UT";
    const demoClear =
      "Old 2021 booking photo on mugshot scraper + third-party docket missing my early probation termination.";
    const demoTags = [
      "Old arrest / booking mugshot on scraper site",
      "Court docket missing dismissal or reduction",
    ];
    const findings = runNetScrapeForContext(demoName, demoLoc, demoClear, demoTags);
    const next = recomputeLivingInterviewState(
      {
        ...createInitialLivingInterviewState(),
        completed: true,
        subjectName: demoName,
        cityState: demoLoc,
        missionStatement:
          "I want steady full-time fleet diagnostic work, a clean public record packet, and peace of mind for my family.",
        contentToClearInput: demoClear,
        selectedClearTags: demoTags,
        scrapeCompleted: true,
        scrapeFindings: findings,
        officialRecordInput:
          "2021 Class A misdemeanor — completed treatment & early termination of supervision in 2023. Zero new incidents.",
        goals: [
          "Land a $24/hr fair-chance fleet/automotive diagnostic role",
          "Clear outdated mugshot scraper & attach verified disposition packet",
          "Finish 1 FM module each month to lock in the $9.98/mo half-off rate",
        ],
        frictions: [
          "Employers Googling my name see the raw booking entry before my progress",
          "My resume is 4 years old and has a gap I need help framing honestly",
          "Tuesday evening recovery check-in requires predictable shift hours",
        ],
        letterAudience: "Employer / Hiring Manager",
        topSkillProof:
          "8+ years shop diagnostics, hydraulic/brake repair, inventory control, and 24 months verified compliance",
        deliveryEmail: "marcus.vance.demo@felonsmelon.com",
        sendCopyByEmail: true,
        downloadCopyToDevice: true,
        accountSignedUp: true,
      },
      now,
    );
    const demoUserId = `fm-member-${Date.now()}`;
    saveLivingInterviewContext(next);
    setState(next);
    applyDeploySessionCookies(demoUserId);
    saveClientSessionContextPatch({
      userId: demoUserId,
      consentGranted: true,
      onboardingComplete: true,
    });
    triggerWoosh("letter", "Full Demo Context Sheet & Synthetic Discovery Preview Loaded!");
    setStep(6);
  }

  function handleStep1RunScrape() {
    updateAndSave((prev) => {
      const findings = runNetScrapeForContext(
        prev.subjectName || "Member",
        prev.cityState || "Utah",
        prev.contentToClearInput,
        prev.selectedClearTags,
      );
      return {
        ...prev,
        scrapeCompleted: true,
        scrapeFindings: findings,
      };
    });
    triggerWoosh(
      "column1_2",
      "Woosh → Clear List locked in Column 1 & Net Scrape populated Column 2!",
    );
    setStep(2);
  }

  function handleStep2CompareDiscrepancies() {
    updateAndSave((prev) => ({
      ...prev,
      scrapeCompleted: true,
    }));
    triggerWoosh(
      "column3",
      "Woosh → Record Discrepancies & Challenges filled into Column 3!",
    );
    setStep(3);
  }

  function handleStep3LockGoals() {
    updateAndSave((prev) => ({ ...prev }));
    triggerWoosh(
      "goals",
      "Woosh → Your 3 Goals & Rowdy Melon Handle locked into Context Sheet!",
    );
    setStep(4);
  }

  function handleStep4LockFrictions() {
    updateAndSave((prev) => ({ ...prev }));
    triggerWoosh(
      "frictions",
      "Woosh → Your 3 Friction Points mapped into Context Sheet!",
    );
    setStep(5);
  }

  async function handleStep5CompleteAndSignUp(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = state.deliveryEmail.trim() || "member@felonsmelon.local";
    const sessionUserId = `fm-member-${cleanEmail.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;

    // Always set deploy session cookies & master flow consent/onboarding flags so user can enter /app/gods-eye and /app/dashboard
    applyDeploySessionCookies(sessionUserId);
    saveClientSessionContextPatch({
      userId: sessionUserId,
      consentGranted: true,
      onboardingComplete: true,
    });

    if (isSupabaseConfigured() && state.deliveryEmail.trim() && password.trim().length >= 8) {
      try {
        const res = await signUpWithEmail(state.deliveryEmail.trim(), password.trim());
        if (!res.error) {
          setSignupStatus(
            `Account registered for ${state.deliveryEmail.trim()}. 30-day free month active — no card on file.`,
          );
        } else {
          setSignupStatus(
            `Local 30-day free pilot activated for ${state.deliveryEmail.trim()} (${res.error}).`,
          );
        }
      } catch {
        setSignupStatus(
          `30-day free pilot activated for ${state.deliveryEmail.trim()} — no card required today.`,
        );
      }
    } else {
      setSignupStatus(
        `30-day free start active for ${cleanEmail}. Reminder scheduled before renewal — no card gathered today.`,
      );
    }

    updateAndSave((prev) => ({
      ...prev,
      completed: true,
      accountSignedUp: true,
      deliveryEmail: cleanEmail,
    }));

    triggerWoosh(
      "letter",
      "Woosh → Context Sheet, Letter & 30-Day No-Card Signup Complete!",
    );
    setStep(6);
  }

  async function handleResumeFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeBusy(true);
    setResumeError(null);
    setResumeNotice(null);

    try {
      let extractedText = "";
      const ext = file.name.split(".").pop()?.toLowerCase();

      if (ext === "txt") {
        extractedText = await file.text();
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/hyperjobs/extract-text", {
          method: "POST",
          body: formData,
        });
        const payload = (await res.json().catch(() => ({}))) as {
          text?: string;
          error?: string;
        };
        if (res.ok && payload.text) {
          extractedText = payload.text;
        } else {
          // Graceful fallback if binary parser couldn't read an old scan
          extractedText = `Uploaded resume file: ${file.name} (${Math.round(file.size / 1024)} KB). Ready for Sparky & Nikola guided rebuild.`;
        }
      }

      const rebuilt = rebuildResumeFromOldOrGappedInput({
        rawResumeText: extractedText,
        subjectName: state.subjectName || "Member",
        cityState: state.cityState || "Utah",
        topSkillProof: state.topSkillProof,
        goals: state.goals,
      });

      const resumeRecord = {
        fileName: file.name,
        uploadedAtIso: new Date().toISOString(),
        rawText: extractedText,
        rebuiltPreview: rebuilt,
        isOldOrGapped: true,
      };

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          UPLOADED_RESUME_STORAGE_KEY,
          JSON.stringify(resumeRecord),
        );
      }

      updateAndSave((prev) => ({
        ...prev,
        resume: resumeRecord,
      }));
      setResumePasteText(extractedText);
      setResumeNotice(
        `Loaded "${file.name}" and built a fresh reentry resume draft from it!`,
      );
      triggerWoosh("resume", "Woosh → Old Resume Rebuilt & Attached to Context Sheet!");
    } catch (err) {
      setResumeError(
        err instanceof Error ? err.message : "Could not read file — paste any old jobs below and we'll build from that.",
      );
    } finally {
      setResumeBusy(false);
      e.target.value = "";
    }
  }

  function handleRebuildFromPaste() {
    const rebuilt = rebuildResumeFromOldOrGappedInput({
      rawResumeText: resumePasteText,
      subjectName: state.subjectName || "Member",
      cityState: state.cityState || "Utah",
      topSkillProof: state.topSkillProof,
      goals: state.goals,
    });
    const resumeRecord = {
      fileName: resumePasteText.trim() ? "rebuilt-from-notes.txt" : "starter-reentry-resume.txt",
      uploadedAtIso: new Date().toISOString(),
      rawText: resumePasteText,
      rebuiltPreview: rebuilt,
      isOldOrGapped: true,
    };
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        UPLOADED_RESUME_STORAGE_KEY,
        JSON.stringify(resumeRecord),
      );
    }
    updateAndSave((prev) => ({
      ...prev,
      resume: resumeRecord,
    }));
    setResumeNotice("Fresh resume draft built and synced to your Employment Engine & Context Sheet!");
    triggerWoosh("resume", "Woosh → Rebuilt Resume Added to Context Sheet!");
  }

  function handleDownloadContextTxt() {
    const content = formatContextSheetDownloadText(state);
    const slug = (state.subjectName || "felons-melon")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    downloadTextFile(`${slug || "member"}-context-sheet-and-letter.txt`, content);
  }

  function handleDownloadContextJson() {
    const slug = (state.subjectName || "felons-melon")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    downloadTextFile(
      `${slug || "member"}-context-sheet.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    );
  }

  async function handleCopyContextAndLetter() {
    const content = formatContextSheetDownloadText(state);
    await navigator.clipboard.writeText(content);
    setCopyStatus("Copied full Context Sheet & Narrative Letter to clipboard!");
    window.setTimeout(() => setCopyStatus(null), 3000);
  }

  const completionPct = useMemo(() => {
    let filled = 0;
    if (state.contentToClearInput.trim() || state.selectedClearTags.length > 0) filled += 1;
    if (state.scrapeCompleted) filled += 1;
    if (state.goals.filter((g) => g.trim()).length > 0) filled += 1;
    if (state.frictions.filter((f) => f.trim()).length > 0) filled += 1;
    if (state.completed || state.accountSignedUp) filled += 1;
    return Math.round((filled / 5) * 100);
  }, [state]);

  // Classic 14-question view (preserved so zero legacy functionality is deleted)
  if (viewMode === "classic") {
    const currentQ: IntakeQuestion | undefined = GATE_A_QUESTIONS[classicIndex];
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setViewMode("living")}
            className="rounded-lg border border-[#39FF14]/40 bg-[#39FF14]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#39FF14]"
          >
            ← Back to Split-Screen Sparky + Live Context Sheet
          </button>
          <span className="font-mono text-xs text-zinc-400">
            Classic Gate A ({classicIndex + 1}/{GATE_A_QUESTIONS.length})
          </span>
        </div>
        {currentQ && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-xl font-bold text-white">{currentQ.prompt}</h2>
            {currentQ.nikolaHint && (
              <p className="mt-1 text-sm text-zinc-400">{currentQ.nikolaHint}</p>
            )}
            <textarea
              rows={4}
              value={String(classicAnswers[currentQ.id] ?? "")}
              onChange={(e) =>
                setClassicAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
              }
              className="mt-4 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-white"
            />
            <div className="mt-4 flex justify-between">
              <button
                type="button"
                disabled={classicIndex === 0}
                onClick={() => setClassicIndex((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs text-zinc-300 disabled:opacity-40"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (classicIndex + 1 < GATE_A_QUESTIONS.length) {
                    setClassicIndex((i) => i + 1);
                  } else {
                    setViewMode("living");
                    setStep(6);
                  }
                }}
                className="rounded-lg bg-[#39FF14] px-5 py-2 text-xs font-bold text-black"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Control & Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d0f13] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
            Sparky Guided Interview + Live 3-Column Context Builder
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
            Context Sheet: {completionPct}% Built
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoFillDemo}
            className="rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 font-mono text-xs font-bold text-amber-300 hover:bg-amber-400/20"
          >
            ⚡ 1-Click Auto-Fill Demo (Test Front-to-Back)
          </button>
          <button
            type="button"
            onClick={handleDownloadContextTxt}
            className="rounded-lg border border-[#39FF14]/40 bg-[#39FF14]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#39FF14] hover:bg-[#39FF14]/20"
          >
            ⬇ Download Context Sheet (.txt)
          </button>
          <button
            type="button"
            onClick={() => setViewMode("classic")}
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] text-zinc-400 hover:text-white"
          >
            Classic 14-Q View
          </button>
        </div>
      </div>

      {/* Stepper Pills */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {[
          { n: 1 as const, label: "1. Clear & Net Scrape" },
          { n: 2 as const, label: "2. Discrepancies (Col 3)" },
          { n: 3 as const, label: "3. Your 3 Goals" },
          { n: 4 as const, label: "4. 3 Friction Points" },
          { n: 5 as const, label: "5. Letter & Free Sign-Up" },
          { n: 6 as const, label: "6. Context & Doorways" },
        ].map((item) => {
          const active = step === item.n;
          const done = step > item.n || state.completed;
          return (
            <button
              key={item.n}
              type="button"
              onClick={() => setStep(item.n)}
              className={`rounded-xl border px-3 py-2 text-left font-mono text-xs transition-all ${
                active
                  ? "border-[#39FF14] bg-[#39FF14]/15 font-bold text-[#39FF14] shadow-[0_0_16px_rgba(57,255,20,0.2)]"
                  : done
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-white/10 bg-zinc-900/60 text-zinc-400 hover:border-white/20"
              }`}
            >
              {done && !active ? "✓ " : ""}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Woosh-In Kinetic Visual Banner (500ms animation feedback) */}
      {wooshTarget && (
        <div
          role="status"
          aria-live="polite"
          className="animate-pulse rounded-xl border-2 border-[#39FF14] bg-gradient-to-r from-[#39FF14]/25 via-emerald-500/20 to-transparent px-4 py-3 shadow-[0_0_30px_rgba(57,255,20,0.4)] transition-all duration-500"
        >
          <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#39FF14]">
            ⚡ {wooshLabel}
          </p>
        </div>
      )}

      {/* HALF-AND-HALF SPLIT SCREEN: Left = Sparky Interview / Right = Live Context Sheet & 3-Column Board */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT HALF: SPARKY INTERVIEW & DOORWAYS (6 columns on desktop) */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-white/15 bg-[#0c0e12] p-6 shadow-2xl">
            {step === 1 && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#f59e0b]/45 bg-[#16120a] p-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#f59e0b]">
                    Your Mission · Opening Question
                  </span>
                  <h2 className="mt-1 text-lg font-extrabold text-white">
                    If everything we&apos;re about to do together works, what does your life look like?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    Your conviction is an event in your history. Your mission is the direction of
                    your future. Say it in your own words and Sparky will map your goals &amp;
                    blockers underneath.
                  </p>
                  <textarea
                    rows={2}
                    value={state.missionStatement}
                    onChange={(e) =>
                      updateAndSave((prev) => ({
                        ...prev,
                        missionStatement: e.target.value,
                      }))
                    }
                    placeholder="e.g., I want to be the father my daughter deserves..."
                    className="mt-2.5 w-full rounded-xl border border-amber-500/35 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {MISSION_PROMPT_STARTERS.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() =>
                          updateAndSave((prev) => ({ ...prev, missionStatement: starter }))
                        }
                        className="rounded-full border border-amber-500/30 bg-amber-950/30 px-2.5 py-1 text-[11px] text-amber-200 hover:border-[#f59e0b]"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-zinc-400">
                      Extracts candidate milestones into Steps 3 &amp; 4 for you to confirm or edit.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const extracted = extractMissionGoalsAndBlockers(state.missionStatement);
                        if (extracted.openCaseFlushed) {
                          updateAndSave((prev) => ({
                            ...prev,
                            missionStatement: "",
                            openCaseFlushed: true,
                            openCaseNotice: extracted.openCaseNotice,
                          }));
                          return;
                        }
                        updateAndSave((prev) => {
                          const nextGoals: [string, string, string] = [...prev.goals] as [
                            string,
                            string,
                            string,
                          ];
                          const nextFrictions: [string, string, string] = [...prev.frictions] as [
                            string,
                            string,
                            string,
                          ];
                          extracted.inferredGoals.forEach((g, idx) => {
                            if (!nextGoals[idx]?.trim() && idx < 3) nextGoals[idx] = g;
                          });
                          extracted.inferredObstacles.forEach((o, idx) => {
                            if (!nextFrictions[idx]?.trim() && idx < 3) nextFrictions[idx] = o;
                          });
                          return {
                            ...prev,
                            goals: nextGoals,
                            frictions: nextFrictions,
                          };
                        });
                        triggerWoosh(
                          "goals",
                          "Mission anchored → Candidate milestones & blockers mapped for your review!",
                        );
                      }}
                      className="rounded-lg bg-[#f59e0b] px-3 py-1.5 font-mono text-[11px] font-bold text-slate-950 hover:brightness-110"
                    >
                      Map My Mission →
                    </button>
                  </div>
                </div>

                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Step 1 of 5 · What to Clear &amp; Net Scrape
                  </span>
                  <h1 className="mt-1 text-2xl font-extrabold text-white">
                    What content (if any) do you want cleared or kept private?
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    Tell Sparky what you want cleared or shielded first. Then we run a safe net
                    scrape so <strong className="text-white">Column 2 (What&apos;s Out There)</strong>{" "}
                    shows what pops up online and{" "}
                    <strong className="text-white">Column 3 (Discrepancies)</strong> catches every
                    difference.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-xs uppercase text-zinc-400">
                      Your Name (or Working Alias)
                    </label>
                    <input
                      type="text"
                      value={state.subjectName}
                      onChange={(e) =>
                        updateAndSave((prev) => ({ ...prev, subjectName: e.target.value }))
                      }
                      placeholder="e.g., Alex Rivera"
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs uppercase text-zinc-400">
                      City &amp; State
                    </label>
                    <input
                      type="text"
                      value={state.cityState}
                      onChange={(e) =>
                        updateAndSave((prev) => ({ ...prev, cityState: e.target.value }))
                      }
                      placeholder="e.g., Provo, UT"
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-zinc-400">
                    Tap any items you want cleared or kept private:
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {CLEAR_CONTENT_PRESET_TAGS.map((tag) => {
                      const active = state.selectedClearTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            updateAndSave((prev) => ({
                              ...prev,
                              selectedClearTags: active
                                ? prev.selectedClearTags.filter((t) => t !== tag)
                                : [...prev.selectedClearTags, tag],
                            }))
                          }
                          className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-all ${
                            active
                              ? "border-[#39FF14] bg-[#39FF14]/15 font-semibold text-[#39FF14]"
                              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-zinc-400">
                    Anything specific online or on your record you want cleared or explained?
                  </label>
                  <textarea
                    rows={3}
                    value={state.contentToClearInput}
                    onChange={(e) =>
                      updateAndSave((prev) => ({
                        ...prev,
                        contentToClearInput: e.target.value,
                      }))
                    }
                    placeholder="e.g., An old booking mugshot from 2021 still shows up on Google without showing that I completed probation early..."
                    className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                  <p className="mt-1 font-mono text-[11px] text-zinc-400">
                    🔒 Warrant-Safe Shield: Never type details about an open, uncharged, or active
                    investigation.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleStep1RunScrape}
                  className="w-full rounded-xl bg-[#39FF14] px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(57,255,20,0.3)] hover:bg-[#50ff30]"
                >
                  Run Net Scrape &amp; Watch Context Fill In →
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Step 2 of 5 · Net Scrape vs. Reality (Column 3 Discrepancies)
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-white">
                    Compare what the Net Scrape found against the real story
                  </h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    We scanned public indexes (mock-safe for testing) and placed what&apos;s out
                    there in <strong className="text-white">Column 2</strong>. Check what you want
                    flagged for takedown, and add what your actual record/progress shows so{" "}
                    <strong className="text-white">Column 3 fills with the discrepancies</strong>.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="font-mono text-xs uppercase text-zinc-400">
                    Net Scrape Findings (Toggle items to Clear / Dispute):
                  </p>
                  {state.scrapeFindings.map((finding) => (
                    <div
                      key={finding.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3"
                    >
                      <div>
                        <p className="font-mono text-xs font-bold text-amber-200">
                          {finding.sourceTitle}
                        </p>
                        <p className="mt-1 text-xs text-zinc-300">{finding.snippet}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateAndSave((prev) => ({
                            ...prev,
                            scrapeFindings: prev.scrapeFindings.map((f) =>
                              f.id === finding.id
                                ? { ...f, flaggedForTakedown: !f.flaggedForTakedown }
                                : f,
                            ),
                          }))
                        }
                        className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${
                          finding.flaggedForTakedown
                            ? "border-rose-400 bg-rose-500/20 text-rose-200"
                            : "border-zinc-600 bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {finding.flaggedForTakedown ? "Flagged to Clear" : "Keep"}
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-zinc-400">
                    What is the real disposition / progress missing from those online results?
                  </label>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      "Charge was reduced or dismissed — online scrape is outdated",
                      "Completed probation / treatment — 0% of my progress is shown online",
                      "Over 7 years old — qualifies for reporting shield",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          updateAndSave((prev) => ({
                            ...prev,
                            officialRecordInput: prev.officialRecordInput
                              ? `${prev.officialRecordInput} ${preset}.`
                              : `${preset}.`,
                          }))
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-[#39FF14]"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={state.officialRecordInput}
                    onChange={(e) =>
                      updateAndSave((prev) => ({
                        ...prev,
                        officialRecordInput: e.target.value,
                      }))
                    }
                    placeholder="e.g., Completed all court & treatment terms in 2023; online booking page never updated."
                    className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-zinc-700 px-4 py-3 font-mono text-xs text-zinc-300"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2CompareDiscrepancies}
                    className="flex-1 rounded-xl bg-[#39FF14] px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(57,255,20,0.3)]"
                  >
                    Fill Column 3 Discrepancies &amp; Continue →
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Step 3 of 5 · Your 3 Goals (Next 90 Days)
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-white">
                    What are your 3 main goals right now?
                  </h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    Watch your 3 goals fly directly into your Context Sheet on the right (and
                    generate your pseudonymous Rowdy Melon handle).
                  </p>
                </div>

                <div>
                  <p className="font-mono text-xs uppercase text-zinc-400">
                    Tap to fill a goal slot or type your own below:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {GOAL_STARTER_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          updateAndSave((prev) => {
                            const nextGoals: [string, string, string] = [...prev.goals];
                            const emptyIdx = nextGoals.findIndex((g) => !g.trim());
                            const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
                            nextGoals[targetIdx] = chip;
                            return { ...prev, goals: nextGoals };
                          })
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-left text-xs text-zinc-300 hover:border-[#39FF14] hover:text-white"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx}>
                      <label className="block font-mono text-xs font-bold uppercase text-emerald-300">
                        Goal #{idx + 1}
                      </label>
                      <input
                        type="text"
                        value={state.goals[idx] ?? ""}
                        onChange={(e) =>
                          updateAndSave((prev) => {
                            const nextGoals: [string, string, string] = [...prev.goals];
                            nextGoals[idx] = e.target.value;
                            return { ...prev, goals: nextGoals };
                          })
                        }
                        placeholder={`Enter Goal #${idx + 1}...`}
                        className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-xl border border-zinc-700 px-4 py-3 font-mono text-xs text-zinc-300"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStep3LockGoals}
                    className="flex-1 rounded-xl bg-[#39FF14] px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(57,255,20,0.3)]"
                  >
                    Woosh 3 Goals Into Context Sheet →
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Step 4 of 5 · Your 3 Friction Points / Obstacles
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-white">
                    What are the 3 biggest friction points or obstacles in your way?
                  </h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    Naming your 3 obstacles lets Sparky route the exact tools, schedule buffer, and
                    narrative framing you need.
                  </p>
                </div>

                <div>
                  <p className="font-mono text-xs uppercase text-zinc-400">
                    Tap to fill a friction slot or type your own:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {FRICTION_STARTER_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          updateAndSave((prev) => {
                            const nextFrictions: [string, string, string] = [...prev.frictions];
                            const emptyIdx = nextFrictions.findIndex((f) => !f.trim());
                            const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
                            nextFrictions[targetIdx] = chip;
                            return { ...prev, frictions: nextFrictions };
                          })
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-left text-xs text-zinc-300 hover:border-amber-400 hover:text-white"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx}>
                      <label className="block font-mono text-xs font-bold uppercase text-amber-300">
                        Friction Point / Obstacle #{idx + 1}
                      </label>
                      <input
                        type="text"
                        value={state.frictions[idx] ?? ""}
                        onChange={(e) =>
                          updateAndSave((prev) => {
                            const nextFrictions: [string, string, string] = [...prev.frictions];
                            nextFrictions[idx] = e.target.value;
                            return { ...prev, frictions: nextFrictions };
                          })
                        }
                        placeholder={`Enter Friction Point / Obstacle #${idx + 1}...`}
                        className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="rounded-xl border border-zinc-700 px-4 py-3 font-mono text-xs text-zinc-300"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStep4LockFrictions}
                    className="flex-1 rounded-xl bg-[#39FF14] px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(57,255,20,0.3)]"
                  >
                    Woosh 3 Friction Points Into Context Sheet →
                  </button>
                </div>
              </div>
            )}

            {step === 5 && (
              <form onSubmit={handleStep5CompleteAndSignUp} className="space-y-5">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Step 5 of 5 · Letter Delivery &amp; Free 30-Day Email Sign-Up
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-white">
                    Where should we send your copy of the letter &amp; context sheet?
                  </h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    Pick who your letter is for, enter your email so we can send your copy and save
                    your dashboard, and review our zero-surprise billing promise.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-xs uppercase text-zinc-400">
                      Who is this first letter for?
                    </label>
                    <select
                      value={state.letterAudience}
                      onChange={(e) =>
                        updateAndSave((prev) => ({
                          ...prev,
                          letterAudience: e.target.value as LivingInterviewContextState["letterAudience"],
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      <option value="Employer / Hiring Manager">Employer / Hiring Manager</option>
                      <option value="Housing / Landlord">Housing / Landlord</option>
                      <option value="Judge / Court">Judge / Court</option>
                      <option value="Parole / Probation Officer">Parole / Probation Officer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase text-zinc-400">
                      Strongest Skill / Proof You Bring Today
                    </label>
                    <input
                      type="text"
                      value={state.topSkillProof}
                      onChange={(e) =>
                        updateAndSave((prev) => ({
                          ...prev,
                          topSkillProof: e.target.value,
                        }))
                      }
                      placeholder="e.g., 5 yrs warehouse/forklift, reliable attendance"
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-white/15 bg-zinc-900/70 p-4 space-y-3">
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase text-[#39FF14]">
                      Your Email (For Your Letter Copy, Account Sign-Up &amp; Renewal Reminder)
                    </label>
                    <input
                      type="email"
                      required
                      value={state.deliveryEmail}
                      onChange={(e) =>
                        updateAndSave((prev) => ({
                          ...prev,
                          deliveryEmail: e.target.value,
                        }))
                      }
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase text-zinc-400">
                      Optional Password (to lock your saved dashboard across devices)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Optional — 8+ chars (or leave blank for instant local start)"
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-zinc-300">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={state.sendCopyByEmail}
                        onChange={(e) =>
                          updateAndSave((prev) => ({
                            ...prev,
                            sendCopyByEmail: e.target.checked,
                          }))
                        }
                        className="accent-[#39FF14]"
                      />
                      Email me a copy of my Letter &amp; Context Sheet
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={state.downloadCopyToDevice}
                        onChange={(e) =>
                          updateAndSave((prev) => ({
                            ...prev,
                            downloadCopyToDevice: e.target.checked,
                          }))
                        }
                        className="accent-[#39FF14]"
                      />
                      Enable 1-click download on my dashboard
                    </label>
                  </div>
                </div>

                {/* Transparent Billing & No-Card-Today Guarantee */}
                <div className="rounded-xl border border-[#39FF14]/40 bg-[#39FF14]/10 p-4">
                  <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#39FF14]">
                    ✓ Straight-Up Billing Promise — No Credit Card Gathered Today
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-200">
                    <li>
                      • <strong>First 30 Days Free ($0.00 today):</strong> We do{" "}
                      <span className="underline">not</span> ask for or collect a credit card when
                      you sign up today.
                    </li>
                    <li>
                      • <strong>After Your Free Month:</strong> Standard membership is{" "}
                      <strong>$19.95/mo</strong> — or <strong>$9.98/mo (50% off)</strong> when you
                      complete 1 module a month or connect your own AI key.
                    </li>
                    <li>
                      • <strong>Reminder Before Billing Renewal:</strong> We will email you a
                      reminder on{" "}
                      <strong>
                        {new Date(state.billingPromise.reminderDateIso).toLocaleDateString()}
                      </strong>{" "}
                      before your month ends, and{" "}
                      <strong>we only gather a card on the day of billing renewal</strong> (
                      {new Date(state.billingPromise.renewalDateIso).toLocaleDateString()}) if you
                      decide to keep going.
                    </li>
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="rounded-xl border border-zinc-700 px-4 py-3 font-mono text-xs text-zinc-300"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#39FF14] px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(57,255,20,0.3)] hover:bg-[#50ff30]"
                  >
                    Finish Interview, Save Context &amp; Open Doorways →
                  </button>
                </div>
              </form>
            )}

            {step === 6 && (
              <div className="space-y-6">
                <div className="rounded-xl border border-[#39FF14]/50 bg-[#39FF14]/10 p-4">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    ✓ Sparky Interview Complete · Context Sheet Ready
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-white">
                    Download your new Context Sheet &amp; choose your next doorway
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                    {signupStatus ??
                      `Signed in as ${state.deliveryEmail || "Member"} · $0 charged today · Reminder set for ${new Date(state.billingPromise.reminderDateIso).toLocaleDateString()} · No card gathered until renewal day.`}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadContextTxt}
                      className="rounded-xl bg-[#39FF14] px-4 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.3)]"
                    >
                      ⬇ Download Context Sheet + Letter (.txt)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadContextJson}
                      className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 font-mono text-xs font-semibold text-white hover:bg-white/15"
                    >
                      ⬇ Download JSON Packet
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyContextAndLetter()}
                      className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 font-mono text-xs font-semibold text-white hover:bg-white/15"
                    >
                      📋 Copy Letter &amp; Context
                    </button>
                  </div>
                  {copyStatus && (
                    <p className="mt-2 font-mono text-xs font-semibold text-[#39FF14]">
                      {copyStatus}
                    </p>
                  )}
                </div>

                {/* DOORWAYS TO CHOOSE & SET UP */}
                <div className="space-y-4">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-zinc-400">
                    Your Launch Doorways — Pick What You Want to Set Up Next:
                  </h3>

                  {/* DOORWAY 1: EMPLOYMENT & OLD-RESUME-SAFE UPLOAD */}
                  <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#39FF14]">
                          Doorway 1 · Employment &amp; Resume Builder
                        </span>
                        <h4 className="text-lg font-extrabold text-white">
                          Set Up Employment (Old Resumes Welcome!)
                        </h4>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          href="/employment"
                          className="rounded-lg bg-[#39FF14] px-3.5 py-2 font-mono text-xs font-extrabold text-black"
                        >
                          Open Employment Engine →
                        </Link>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
                      <strong>Note on your resume:</strong> If your resume is old, outdated, or has
                      employment gaps — <strong>that is 100% okay!</strong> Upload whatever you have
                      (or type a couple past jobs below) and we will help you build a clean, honest
                      resume from it right now.
                    </div>

                    <div className="space-y-3">
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-emerald-400/40 bg-black/40 p-4 text-center hover:border-[#39FF14]">
                        <span className="font-mono text-xs font-bold text-[#39FF14]">
                          {resumeBusy
                            ? "Reading & Rebuilding Your Resume..."
                            : "📄 Upload Your Resume (.txt, .pdf, or .docx) — Even If It's Old"}
                        </span>
                        <span className="mt-1 text-[11px] text-zinc-400">
                          Click to select a file from your device or phone
                        </span>
                        <input
                          type="file"
                          accept=".txt,.pdf,.docx"
                          onChange={(e) => void handleResumeFileUpload(e)}
                          disabled={resumeBusy}
                          className="hidden"
                        />
                      </label>

                      <div>
                        <label className="block font-mono text-[11px] uppercase text-zinc-400">
                          Or paste / type any old work history or skills here and let us build from
                          it:
                        </label>
                        <textarea
                          rows={3}
                          value={resumePasteText}
                          onChange={(e) => setResumePasteText(e.target.value)}
                          placeholder="e.g., 2018-2021 Forklift & shipping at West Valley Supply; good with machinery and inventory..."
                          className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-xs text-white"
                        />
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleRebuildFromPaste}
                            className="rounded-lg border border-[#39FF14]/50 bg-[#39FF14]/15 px-3 py-1.5 font-mono text-xs font-bold text-[#39FF14]"
                          >
                            ✨ Build / Refresh My Resume From This
                          </button>
                          {state.resume && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadTextFile(
                                  "rebuilt-reentry-resume.txt",
                                  state.resume?.rebuiltPreview ?? "",
                                )
                              }
                              className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-xs text-white"
                            >
                              ⬇ Download Rebuilt Resume (.txt)
                            </button>
                          )}
                        </div>
                      </div>

                      {resumeNotice && (
                        <p className="font-mono text-xs font-semibold text-[#39FF14]">
                          ✓ {resumeNotice}
                        </p>
                      )}
                      {resumeError && (
                        <p className="font-mono text-xs text-amber-300">{resumeError}</p>
                      )}
                    </div>
                  </div>

                  {/* DOORWAYS 2, 3, 4 */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => {
                        const memberId = `fm-member-${(state.deliveryEmail || "pilot").replace(/[^a-z0-9]/gi, "-")}`;
                        applyDeploySessionCookies(memberId);
                        saveClientSessionContextPatch({
                          userId: memberId,
                          consentGranted: true,
                          onboardingComplete: true,
                        });
                        router.push("/app/gods-eye?init=1");
                      }}
                      className="flex flex-col justify-between rounded-2xl border border-[#f97316]/60 bg-[#f97316]/15 p-4 text-left hover:bg-[#f97316]/25"
                    >
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase text-[#fb923c]">
                          Doorway 2 · God&apos;s Eye Command Center
                        </span>
                        <h4 className="mt-1 text-base font-extrabold text-white">
                          Launch God&apos;s Eye Territory Map
                        </h4>
                        <p className="mt-1 text-xs text-zinc-300">
                          Enter your full dashboard pre-loaded with your 3 goals, 3 friction points,
                          net scrape, and discrepancies.
                        </p>
                      </div>
                      <span className="mt-3 font-mono text-xs font-bold text-[#39FF14]">
                        Enter Dashboard →
                      </span>
                    </button>

                    <Link
                      href="/start/triage"
                      className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-900/70 p-4 text-left hover:border-white/30"
                    >
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                          Doorway 3 · 100-Need Matrix
                        </span>
                        <h4 className="mt-1 text-base font-extrabold text-white">
                          Reentry Triage Checklist
                        </h4>
                        <p className="mt-1 text-xs text-zinc-300">
                          Check off housing, ID, court, benefits, and local resources in 60 seconds.
                        </p>
                      </div>
                      <span className="mt-3 font-mono text-xs font-bold text-cyan-300">
                        Open Triage →
                      </span>
                    </Link>

                    <Link
                      href="/modules"
                      className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-900/70 p-4 text-left hover:border-white/30"
                    >
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                          Doorway 4 · Earn 50% Off
                        </span>
                        <h4 className="mt-1 text-base font-extrabold text-white">
                          14 FM Work Modules
                        </h4>
                        <p className="mt-1 text-xs text-zinc-300">
                          Complete 1 module a month to cut next month&apos;s membership in half
                          ($9.98/mo).
                        </p>
                      </div>
                      <span className="mt-3 font-mono text-xs font-bold text-amber-300">
                        Start Module 1 →
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT HALF: LIVE CONTEXT SHEET & 3-COLUMN MEMBRANE PREVIEW (6 columns on desktop) */}
        <div className="lg:col-span-6">
          <div className="sticky top-6 space-y-4 rounded-2xl border border-white/15 bg-[#0b0d11] p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#39FF14]">
                  Live Context Sheet · Fills In As You Go
                </span>
                <h3 className="text-lg font-extrabold text-white">
                  {state.subjectName || "Your Working Context"} ·{" "}
                  <span className="font-mono text-xs text-emerald-300">
                    {state.rowdyMelonHandle}
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={handleDownloadContextTxt}
                className="rounded-lg border border-[#39FF14]/40 bg-[#39FF14]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#39FF14] hover:bg-[#39FF14]/20"
              >
                ⬇ Download Sheet
              </button>
            </div>

            {/* YOUR MISSION ANCHOR ON CONTEXT SHEET */}
            <div className="rounded-xl border border-[#f59e0b]/40 bg-[#16120a] p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f59e0b]">
                Your Mission (Center Beacon)
              </p>
              <p className="mt-1 text-xs font-semibold text-white">
                {state.missionStatement?.trim() ||
                  "Waiting for opening answer — what does your life look like when this works?"}
              </p>
            </div>

            {/* 3-COLUMN INITIAL DASHBOARD MEMBRANE */}
            <div
              className={`grid gap-3 sm:grid-cols-3 rounded-xl p-1 transition-all duration-500 ${
                wooshTarget === "column1_2" || wooshTarget === "column3"
                  ? "scale-[1.02] ring-2 ring-[#39FF14] shadow-[0_0_30px_rgba(57,255,20,0.35)]"
                  : ""
              }`}
            >
              {/* Column 1: What You Told Sparky / Clear Request */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Col 1 · What You Told Sparky
                </p>
                <p className="mt-1 text-xs font-semibold text-white">
                  Content to Clear / Keep Private:
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {state.contentToClearInput ||
                    state.selectedClearTags.join(", ") ||
                    "Waiting for Step 1 answer..."}
                </p>
              </div>

              {/* Column 2: What's Out There (Synthetic Preview Unless Consented) */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Col 2 · Demo Example Only (No Public Search Run)
                </p>
                <ul className="mt-1.5 space-y-1.5 text-[11px] text-zinc-200">
                  {state.scrapeFindings.slice(0, 3).map((s) => (
                    <li key={s.id} className="leading-snug">
                      <span className="font-bold text-amber-200">
                        [{s.isSyntheticDemo ? "DEMO EXAMPLE" : s.flaggedForTakedown ? "CLEAR" : "OK"}]
                      </span>{" "}
                      {s.sourceTitle}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 3: Differences & Discrepancies */}
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Col 3 · Discrepancies
                </p>
                <ul className="mt-1.5 space-y-1.5 text-[11px] text-zinc-200">
                  {state.discrepancies.slice(0, 2).map((d) => (
                    <li key={d.id} className="leading-snug">
                      <span className="font-bold text-cyan-200">{d.title}:</span>{" "}
                      {d.whatOfficialRecordShows}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 3 GOALS & 3 FRICTION POINTS SIDE BY SIDE */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div
                className={`rounded-xl border border-white/10 bg-zinc-900/70 p-3.5 transition-all duration-500 ${
                  wooshTarget === "goals"
                    ? "scale-[1.03] border-[#39FF14] ring-2 ring-[#39FF14] shadow-[0_0_25px_rgba(57,255,20,0.4)]"
                    : ""
                }`}
              >
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#39FF14]">
                  Your 3 Goals (90-Day Targets)
                </p>
                <ol className="mt-2 space-y-1.5 text-xs text-zinc-200">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-[#39FF14]">{i + 1}.</span>
                      <span>
                        {state.goals[i]?.trim() || (
                          <span className="italic text-zinc-500">Fills in at Step 3...</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div
                className={`rounded-xl border border-white/10 bg-zinc-900/70 p-3.5 transition-all duration-500 ${
                  wooshTarget === "frictions"
                    ? "scale-[1.03] border-amber-400 ring-2 ring-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.4)]"
                    : ""
                }`}
              >
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                  Your 3 Friction Points / Obstacles
                </p>
                <ol className="mt-2 space-y-1.5 text-xs text-zinc-200">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-amber-300">{i + 1}.</span>
                      <span>
                        {state.frictions[i]?.trim() || (
                          <span className="italic text-zinc-500">Fills in at Step 4...</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* LIVE NARRATIVE LETTER & BILLING REMINDER PREVIEW */}
            <div
              className={`rounded-xl border border-white/10 bg-zinc-950/90 p-3.5 transition-all duration-500 ${
                wooshTarget === "letter" || wooshTarget === "resume"
                  ? "scale-[1.02] border-[#39FF14] ring-2 ring-[#39FF14] shadow-[0_0_25px_rgba(57,255,20,0.35)]"
                  : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Live Narrative Letter ({state.letterAudience})
                </p>
                <span className="font-mono text-[11px] text-emerald-300">
                  {state.deliveryEmail
                    ? `Copy → ${state.deliveryEmail}`
                    : "Ready for Email & Download"}
                </span>
              </div>
              <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-300">
                {state.generatedLetter}
              </pre>
            </div>

            {/* BILLING PROMISE FOOTER IN CONTEXT SHEET */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-zinc-300">
              <span>
                💳 <strong>$0 Today</strong> · No Card Gathered Until Renewal (
                {new Date(state.billingPromise.renewalDateIso).toLocaleDateString()})
              </span>
              <span>
                🔔 Reminder:{" "}
                {new Date(state.billingPromise.reminderDateIso).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
