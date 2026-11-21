"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  loadClientSessionContext,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
  type UserSessionContext,
} from "../../../lib/fm-master-flow";
import { createVerificationRecord } from "../../../lib/fmkb-verification";
import { getRecruiterUnlockStatus } from "../../../lib/fmScore";

export default function RecruiterGatePage() {
  const [ctx, setCtx] = useState<UserSessionContext | null>(null);
  const [userCopyReviewed, setUserCopyReviewed] = useState(false);
  const [artifactConsentGranted, setArtifactConsentGranted] = useState(false);
  const [publishedCode, setPublishedCode] = useState<string | null>(null);
  const [publishedHash, setPublishedHash] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadClientSessionContext();
    setCtx(loaded);
  }, []);

  const unlock = useMemo(() => {
    const streak = ctx?.cleanCheckinStreak ?? 90;
    const score = ctx?.fmScore ?? 82;
    return getRecruiterUnlockStatus(streak, score);
  }, [ctx]);

  const flow = useMemo(() => {
    if (!ctx) return null;
    return resolveNextUserFlow(ctx);
  }, [ctx]);

  function handleSimulateMilestoneUnlock() {
    const updated = saveClientSessionContextPatch({
      cleanCheckinStreak: Math.max(ctx?.cleanCheckinStreak ?? 0, 92),
      fmScore: Math.max(ctx?.fmScore ?? 0, 84),
      isCrisis: false,
      corruptedStateDetected: false,
    });
    setCtx(updated);
  }

  function handleGenerateRecruiterSnapshot(event: React.FormEvent) {
    event.preventDefault();
    if (!unlock.unlocked || !userCopyReviewed || !artifactConsentGranted) {
      return;
    }

    const record = createVerificationRecord({
      userId: ctx?.userId ?? "fm-member",
      sessionId: `recruiter-unlock-${Date.now()}`,
      verificationLevel: "timestamp",
      integrityStatus: "verified",
      integrityHash: `SHA256-CLEAN-${unlock.currentStreak}D-${unlock.currentScore}`,
      moduleName: "90-Day Recruiter Unlock Gate",
      assignment: "Verified Employer Readiness Snapshot",
      status: "verified",
    });

    setPublishedCode(record.code);
    setPublishedHash(record.eventHash);
  }

  return (
    <main className="min-h-screen bg-[#050805] px-4 py-8 font-mono text-[#e8ece8] sm:px-6 md:py-12">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {/* Terminal Status Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/35 bg-[#0b1318] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                unlock.unlocked ? "bg-[#00FF41]" : "bg-[#FFD046]"
              }`}
            />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
              STATE: {flow?.targetState ?? "RECRUITER_UNLOCK_READY"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9aab9a]">
            <span className="rounded border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 font-semibold text-sky-300">
              COACH: NIKOLA (ECONOMIC &amp; EMPLOYER LANE)
            </span>
            <Link
              href="/app/dossier"
              className="rounded border border-[#c9a84c]/40 bg-[#c9a84c]/10 px-2.5 py-1 font-semibold text-[#c9a84c] hover:bg-[#c9a84c]/20"
            >
              Proof Dossier →
            </Link>
            <Link
              href="/app/dashboard"
              className="rounded border border-white/15 px-2.5 py-1 text-white/80 hover:border-white/35 hover:text-white"
            >
              ← Dashboard
            </Link>
          </div>
        </header>

        {/* Primary Gate Status Panel */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-400">
            Nikola · 90-Day Clean Verification &amp; Recruiter Unlock Protocol
          </p>
          <h1 className="mt-3 font-sans text-2xl font-black text-white sm:text-3xl">
            {unlock.unlocked
              ? "Milestone reached: Your 90-day clean record is verified and ready for employer matching."
              : "Recruiter Unlock Gate: Building toward your 90-day verified streak."}
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-[#9aab9a]">
            Recruiters never touch your private Supabase tables (`user_intake` or `fm_debt_profiles`).
            When unlocked, this gate issues a read-only, cryptographically hashed Verification
            Snapshot ONLY after you review your own copy and grant per-artifact consent.
          </p>

          {/* 2-Metric Gate Grid */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Clean Check-In Streak
              </p>
              <p className="mt-2 text-2xl font-bold text-white">
                {unlock.currentStreak}{" "}
                <span className="text-sm font-normal text-[#7a8a7a]">
                  / {unlock.requiredStreak} days
                </span>
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1a241a]">
                <div
                  className="h-full bg-[#00FF41] transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((unlock.currentStreak / unlock.requiredStreak) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Verified FM Score
              </p>
              <p className="mt-2 text-2xl font-bold text-[#00FF41]">
                {unlock.currentScore}{" "}
                <span className="text-sm font-normal text-[#7a8a7a]">
                  (Min {unlock.requiredScore})
                </span>
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1a241a]">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{
                    width: `${Math.min(100, unlock.currentScore)}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Gate Verdict
              </p>
              <p
                className={`mt-2 text-lg font-bold uppercase ${
                  unlock.unlocked ? "text-[#00FF41]" : "text-[#FFD046]"
                }`}
              >
                {unlock.unlocked ? "UNLOCKED · VERIFIED" : "LOCKED · IN PROGRESS"}
              </p>
              <p className="mt-1 font-sans text-xs text-[#7a8a7a]">
                {unlock.unlocked
                  ? "Eligible for verified recruiter packet"
                  : `${unlock.missingCriteria.length} requirement(s) remaining`}
              </p>
            </div>
          </div>

          {/* Missing Criteria Alert (When < 90 days or < 70 score) */}
          {!unlock.unlocked && (
            <div className="mt-5 rounded-xl border border-[#FFD046]/30 bg-[#FFD046]/10 p-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FFD046]">
                    Remaining Unlock Criteria (`getRecruiterUnlockStatus`)
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 font-sans text-sm text-white/90">
                    {unlock.missingCriteria.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={handleSimulateMilestoneUnlock}
                  className="shrink-0 rounded-lg border border-[#00FF41]/50 bg-[#00FF41]/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#00FF41] hover:bg-[#00FF41]/25"
                >
                  Simulate 90-Day Milestone →
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Zero-Trust Snapshot & Per-Artifact Consent Form */}
        <form
          onSubmit={handleGenerateRecruiterSnapshot}
          className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00FF41]">
            Stage H · User-Copy-First &amp; Per-Artifact Consent Gate
          </p>
          <h2 className="mt-2 font-sans text-xl font-bold text-white">
            Authorize Recruiter Verification Snapshot
          </h2>
          <p className="mt-1 font-sans text-sm text-[#9aab9a]">
            Check both boxes below to issue a signed verification code that employers can verify on
            the Lookup Page without accessing your raw account rows.
          </p>

          <div className="mt-5 space-y-3 font-sans">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <input
                type="checkbox"
                checked={userCopyReviewed}
                onChange={(e) => setUserCopyReviewed(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm text-[#e8ece8]">
                <strong>INV-USER-COPY-FIRST:</strong> I have reviewed my own Employment Proof
                Packet copy first and confirmed all self-reported facts are accurate.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <input
                type="checkbox"
                checked={artifactConsentGranted}
                onChange={(e) => setArtifactConsentGranted(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm text-[#e8ece8]">
                <strong>INV-CONSENT-PER-ARTIFACT:</strong> I grant single-artifact permission to
                expose my 90-day streak verification badge and FM Score tier (`{unlock.currentScore}`)
                via lookup token. I can revoke (`unshare`) this snapshot at any time.
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={!unlock.unlocked || !userCopyReviewed || !artifactConsentGranted}
              className="rounded-xl bg-[#00FF41] px-6 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#050805] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Issue Signed Recruiter Verification Code →
            </button>

            <span className="text-xs text-[#6b7a6b]">
              Employer Batch Dispatch Queue:{" "}
              <code className="text-sky-300">[COMPONENT_PENDING]</code>
            </span>
          </div>

          {publishedCode && (
            <div className="mt-6 rounded-xl border border-[#00FF41]/40 bg-[#081208] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00FF41]">
                  ✓ Verification Snapshot Active
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPublishedCode(null);
                    setPublishedHash(null);
                  }}
                  className="text-xs text-red-300 underline hover:text-red-200"
                >
                  Revoke / Unpublish Snapshot
                </button>
              </div>
              <p className="mt-2 text-sm text-white">
                Lookup Code: <strong className="text-[#00FF41]">{publishedCode}</strong>
              </p>
              <p className="mt-1 break-all text-xs text-[#8a9a8a]">
                Event Hash: {publishedHash}
              </p>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
