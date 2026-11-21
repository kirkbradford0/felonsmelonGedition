"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FM_CONSENT_ACTIVE_USE_STATEMENT,
  FM_CONSENT_DATA_USE_STATEMENT,
  FM_CONSENT_SETTINGS_PATH,
  applyDeploySessionCookies,
} from "../../../lib/fm-consent";
import {
  loadClientSessionContext,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
} from "../../../lib/fm-master-flow";
import { getSessionAccessToken, getSessionUser } from "../../../lib/supabase";

export default function AuthConsentGatePage() {
  const router = useRouter();
  const [consentActiveUse, setConsentActiveUse] = useState(false);
  const [consentDataUse, setConsentDataUse] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkUser() {
      const user = await getSessionUser().catch(() => null);
      if (!active || !user) return;
      setUserEmail(user.email ?? null);
    }
    void checkUser();
    return () => {
      active = false;
    };
  }, []);

  const canContinue = consentActiveUse && consentDataUse;

  async function handleGrantConsent(event: React.FormEvent) {
    event.preventDefault();
    if (!canContinue || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const token = await getSessionAccessToken().catch(() => null);
      const user = await getSessionUser().catch(() => null);

      if (user?.id) {
        applyDeploySessionCookies(user.id);
      }

      if (token) {
        await fetch("/api/consent", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            consentActiveUse,
            consentDataUse,
          }),
        }).catch(() => null);
      }
    } catch {
      // Fall through to deterministic local session context update
    }

    const current = loadClientSessionContext();
    const updated = saveClientSessionContextPatch({
      consentGranted: true,
      // If they haven't completed onboarding/triage yet, route them to /start/triage next
      onboardingComplete: current.onboardingComplete,
    });

    const nextFlow = resolveNextUserFlow(updated);
    router.replace(nextFlow.route);
  }

  return (
    <main className="min-h-screen bg-[#050805] px-4 py-8 font-mono text-[#e8ece8] sm:px-6 md:py-12">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {/* Top Terminal Status Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00FF41]/30 bg-[#0d140d] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00FF41]" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00FF41]">
              STATE: CONSENT_GATE
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9aab9a]">
            <span className="rounded border border-[#00FF41]/30 bg-[#00FF41]/10 px-2.5 py-1 font-semibold text-[#00FF41]">
              COACH: SPARKY (PRIVACY REVIEW)
            </span>
            <span className="hidden sm:inline text-[#6b7a6b]">ROUTE: /auth/consent</span>
          </div>
        </header>

        {/* Sparky Privacy Brief */}
        <section className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#00FF41]">
            Sparky · Zero-Trust Privacy &amp; Data Ownership Gate
          </p>
          <h1 className="mt-3 font-sans text-2xl font-black leading-tight text-white sm:text-3xl">
            Review your privacy rights. Your data never leaves your control.
          </h1>
          <p className="mt-3 font-sans text-sm leading-relaxed text-[#a8b8a8]">
            Before we set up your triage lane or log a single check-in, here is the ground rule:{" "}
            <strong className="text-white">
              You own your record, you get your own copy first, and nothing is ever shared with an
              employer, court, or third party without your per-artifact consent.
            </strong>
          </p>
          {userEmail && (
            <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[#7a8a7a]">
              Authenticated Session: {userEmail}
            </p>
          )}

          {/* Core Invariants Strip */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00FF41]">
                INV-USER-COPY-FIRST
              </p>
              <p className="mt-1.5 font-sans text-xs text-[#9aab9a]">
                You inspect and hold every proof packet before anyone else can see it.
              </p>
            </div>
            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00FF41]">
                INV-CONSENT-PER-ARTIFACT
              </p>
              <p className="mt-1.5 font-sans text-xs text-[#9aab9a]">
                No global auto-share switches. Every share event requires its own approval.
              </p>
            </div>
            <div className="rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00FF41]">
                RLS TENANT ISOLATION
              </p>
              <p className="mt-1.5 font-sans text-xs text-[#9aab9a]">
                Private planning (like debt or quarantine notes) stays locked to your user ID.
              </p>
            </div>
          </div>
        </section>

        {/* Consent Form */}
        <form
          onSubmit={handleGrantConsent}
          className="rounded-2xl border border-[#1e2e1e] bg-[#0d140d] p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a8a7a]">
            Required Acknowledgments (2 of 2)
          </p>

          <div className="mt-4 space-y-3 font-sans">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 transition hover:border-[#2e442e]">
              <input
                type="checkbox"
                checked={consentActiveUse}
                onChange={(e) => setConsentActiveUse(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm leading-relaxed text-[#e8ece8]">
                {FM_CONSENT_ACTIVE_USE_STATEMENT}
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 transition hover:border-[#2e442e]">
              <input
                type="checkbox"
                checked={consentDataUse}
                onChange={(e) => setConsentDataUse(e.currentTarget.checked)}
                className="mt-1 h-4 w-4 accent-[#00FF41]"
              />
              <span className="text-sm leading-relaxed text-[#e8ece8]">
                {FM_CONSENT_DATA_USE_STATEMENT}
              </span>
            </label>
          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-red-500/30 bg-red-950/30 px-4 py-3 font-sans text-sm text-red-200">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={!canContinue || submitting}
              className="rounded-xl bg-[#00FF41] px-6 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#050805] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Locking Consent Ledger..." : "Grant Consent & Continue →"}
            </button>

            <Link
              href={FM_CONSENT_SETTINGS_PATH}
              className="text-xs text-[#8a9a8a] underline decoration-white/20 underline-offset-4 hover:text-white"
            >
              Manage or revoke in Consent Settings
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
