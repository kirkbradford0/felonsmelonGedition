"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  loadClientSessionContext,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
  type UserSessionContext,
} from "../../../lib/fm-master-flow";

export default function SafetyGatePage() {
  const router = useRouter();
  const [ctx, setCtx] = useState<UserSessionContext | null>(null);
  const [groundingConfirmed, setGroundingConfirmed] = useState(false);
  const [consentPauseConfirmed, setConsentPauseConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loaded = loadClientSessionContext({
      corruptedStateDetected: true,
    });
    setCtx(loaded);
  }, []);

  const flow = ctx
    ? resolveNextUserFlow({
        ...ctx,
        isCrisis: true,
        corruptedStateDetected: true,
      })
    : null;

  async function handleReleaseQuarantine(event: React.FormEvent) {
    event.preventDefault();
    if (!groundingConfirmed || !consentPauseConfirmed || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      await fetch("/api/onboarding/v2/quarantine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activeUseNow: "no",
          quarantineCommitment: "pause and stabilize",
          supportLineReady: "yes",
        }),
      }).catch(() => null);
    } catch {
      // Non-blocking fallback when offline or unauthenticated
    }

    const updated = saveClientSessionContextPatch({
      isCrisis: false,
      corruptedStateDetected: false,
      isBadDay: true,
    });
    const nextFlow = resolveNextUserFlow(updated);
    router.replace(nextFlow.route);
  }

  return (
    <main className="min-h-screen bg-[#050805] px-4 py-8 font-mono text-[#e8ece8] sm:px-6 md:py-12">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {/* Top Terminal Status Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-[#0d130d] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              STATE: CORRUPTED_STATE_QUARANTINE
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9aab9a]">
            <span className="rounded border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-300">
              COACH: GABRIEL (PROTECTIVE MODE)
            </span>
            <span className="hidden sm:inline text-[#6b7a6b]">ROUTE: /app/safety-gate</span>
          </div>
        </header>

        {/* Primary Gabriel Protective Panel */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-amber-400">
            Gabriel · Protective Safety Quarantine
          </p>
          <h1 className="mt-3 font-sans text-2xl font-black leading-tight text-white sm:text-3xl">
            {flow?.bannerMessage ??
              "Safety protocol active. Taking it one step at a time—your historical progress is frozen and protected."}
          </h1>
          <p className="mt-3 font-sans text-sm leading-relaxed text-[#a8b8a8]">
            You do not lose everything because of one hard night. While this quarantine is active,
            no corrupted check-in can overwrite your last clean FM Score, and no public proof
            artifact can be generated or altered.
          </p>

          {/* Frozen Telemetry Readout */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Last Clean FM Score
              </p>
              <p className="mt-2 text-2xl font-bold text-[#00FF41]">
                {ctx?.fmScore ?? 82}{" "}
                <span className="text-xs font-normal uppercase text-amber-300">
                  [FROZEN &amp; SAFE]
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Protected Streak
              </p>
              <p className="mt-2 text-2xl font-bold text-white">
                {ctx?.cleanCheckinStreak ?? 7} days
              </p>
            </div>

            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a8a7a]">
                Data Isolation
              </p>
              <p className="mt-2 text-sm font-bold text-amber-300">
                QUARANTINED · PRIVATE
              </p>
              <p className="mt-1 text-[11px] text-[#6b7a6b]">
                Zero outbound proof writes
              </p>
            </div>
          </div>
        </section>

        {/* Immediate Crisis / Human Support Strip */}
        <section className="rounded-2xl border border-red-500/30 bg-red-950/20 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-300">
                Immediate Human Support (24/7 Free &amp; Confidential)
              </p>
              <p className="mt-1 font-sans text-sm text-red-100/90">
                If you are in immediate physical danger or medical crisis, step away from the
                screen and connect with live support right now.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <a
                className="rounded-lg border border-red-400/50 bg-red-500/20 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500/30"
                href="tel:988"
              >
                Call / Text 988
              </a>
              <Link
                className="rounded-lg border border-white/15 bg-black/40 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#c8d4c8] transition hover:border-white/30 hover:text-white"
                href="/resources"
              >
                Local Emergency Resources
              </Link>
            </div>
          </div>
        </section>

        {/* One-Step Stabilization & Quarantine Exit Form */}
        <form
          onSubmit={handleReleaseQuarantine}
          className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00FF41]">
            Single Next Step · Stabilization &amp; Consent Gate
          </p>
          <h2 className="mt-2 font-sans text-xl font-bold text-white">
            Ready to step back into low-friction mode?
          </h2>
          <p className="mt-1 font-sans text-sm text-[#9aab9a]">
            Gabriel only asks for one honest check before unlocking your dashboard in Low-Energy
            protective mode.
          </p>

          <div className="mt-5 space-y-3 font-sans">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 transition hover:border-[#2e442e]">
              <input
                type="checkbox"
                checked={groundingConfirmed}
                onChange={(e) => setGroundingConfirmed(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm leading-relaxed text-[#d8e2d8]">
                I am safe right now, I have paused any active spiral, and I am ready to focus on
                one small stabilizing step.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 transition hover:border-[#2e442e]">
              <input
                type="checkbox"
                checked={consentPauseConfirmed}
                onChange={(e) => setConsentPauseConfirmed(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm leading-relaxed text-[#d8e2d8]">
                I consent to exit Data Quarantine and switch my dashboard to{" "}
                <strong className="text-amber-300">Low-Energy / Bad-Day Mode</strong> so today stays
                manageable.
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={!groundingConfirmed || !consentPauseConfirmed || submitting}
              className="rounded-xl bg-[#00FF41] px-6 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#050805] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting
                ? "Restoring Protected Session..."
                : "Clear Quarantine & Enter Low-Energy Dashboard →"}
            </button>

            <span className="text-xs text-[#6b7a6b]">
              Background Recovery Vault Sync:{" "}
              <code className="text-amber-300/90">[COMPONENT_PENDING]</code>
            </span>
          </div>
        </form>
      </div>
    </main>
  );
}
