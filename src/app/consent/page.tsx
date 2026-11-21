"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FM_CONSENT_ACTIVE_USE_STATEMENT,
  FM_CONSENT_DATA_USE_STATEMENT,
  FM_CONSENT_SETTINGS_PATH,
  applyAuthUserCookie,
  hasConsentGrant,
  normalizeConsentNextPath,
} from "../../lib/fm-consent";
import {
  getSessionAccessToken,
  getSessionUser,
  isSupabaseConfigured,
} from "../../lib/supabase";
import type {
  FMConsentCreateResponse,
  FMConsentErrorResponse,
  FMConsentStatusResponse,
} from "../../types/fm-consent";

export default function ConsentGatePage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState("/onboarding/profile");
  const [nextReady, setNextReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [consentActiveUse, setConsentActiveUse] = useState(false);
  const [consentDataUse, setConsentDataUse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const configured = isSupabaseConfigured();
  const canContinue = consentActiveUse && consentDataUse;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(normalizeConsentNextPath(params.get("next"), "/onboarding/profile"));
    setNextReady(true);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (!nextReady) {
        return;
      }

      if (!configured) {
        if (active) {
          setChecking(false);
          setError("Supabase auth is not configured.");
        }
        return;
      }

      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace(`/signup?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      setUserEmail(user.email ?? null);
      applyAuthUserCookie(user.id);

      const token = await getSessionAccessToken();

      if (!token) {
        router.replace(`/signup?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      const response = await fetch("/api/consent", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "GET",
      });

      const payload = (await response
        .json()
        .catch(() => null)) as FMConsentStatusResponse | FMConsentErrorResponse | null;

      if (!active) {
        return;
      }

      if (!response.ok) {
        setChecking(false);
        setError(payload && "error" in payload ? payload.error : "Could not load your consent status.");
        return;
      }

      if (payload && "consent" in payload && hasConsentGrant(payload.consent)) {
        router.replace(nextPath);
        return;
      }

      setChecking(false);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [configured, nextPath, nextReady, router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!canContinue || submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    const token = await getSessionAccessToken();

    if (!token) {
      setSubmitting(false);
      setError("Sign in to continue.");
      router.replace(`/signup?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    const response = await fetch("/api/consent", {
      body: JSON.stringify({
        consentActiveUse,
        consentDataUse,
      }),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const payload = (await response
      .json()
      .catch(() => null)) as FMConsentCreateResponse | FMConsentErrorResponse | null;

    if (!response.ok || !payload || !("consent" in payload)) {
      setSubmitting(false);
      setError(payload && "error" in payload ? payload.error : "Could not save consent.");
      return;
    }

    router.replace(nextPath);
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00ff41]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
            Consent Gate
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">
            Before we start, you control how FM uses your check-in data.
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            This is required once per account before profile questions, coaching, or check-ins.
          </p>
          {userEmail ? (
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-white/40">
              Signed in as {userEmail}
            </p>
          ) : null}
        </section>

        <form className="rounded-2xl border border-white/10 bg-[#111111] p-6" onSubmit={handleSubmit}>
          <div className="grid gap-4">
            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
              <input
                checked={consentActiveUse}
                className="mt-1 h-4 w-4 accent-[#00ff41]"
                onChange={(event) => setConsentActiveUse(event.currentTarget.checked)}
                type="checkbox"
              />
              <span className="text-sm leading-7 text-white/85">
                {FM_CONSENT_ACTIVE_USE_STATEMENT}
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
              <input
                checked={consentDataUse}
                className="mt-1 h-4 w-4 accent-[#00ff41]"
                onChange={(event) => setConsentDataUse(event.currentTarget.checked)}
                type="checkbox"
              />
              <span className="text-sm leading-7 text-white/85">
                {FM_CONSENT_DATA_USE_STATEMENT}
              </span>
            </label>
          </div>

          {error ? (
            <p className="mt-4 rounded-lg border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}

          <button
            className="mt-5 w-full rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canContinue || submitting}
            type="submit"
          >
            {submitting ? "Saving consent..." : "I agree and continue"}
          </button>
        </form>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/50">
            Review
          </p>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Consent can be reviewed at any time. It is not rescinded from this gate once your session
            starts.
          </p>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Consent revocation is only available from account settings:
          </p>
          <Link
            className="mt-2 inline-flex rounded-lg border border-white/15 px-4 py-3 text-sm font-semibold text-white/80 transition hover:border-white/30 hover:text-white"
            href={FM_CONSENT_SETTINGS_PATH}
          >
            Open consent settings
          </Link>
        </section>
      </div>
    </main>
  );
}
