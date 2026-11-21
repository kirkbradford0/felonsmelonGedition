"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FM_CONSENT_ACTIVE_USE_STATEMENT,
  FM_CONSENT_DATA_USE_STATEMENT,
  applyAuthUserCookie,
} from "../../../lib/fm-consent";
import { getSessionAccessToken, getSessionUser } from "../../../lib/supabase";
import type {
  FMConsentErrorResponse,
  FMConsentStatusResponse,
} from "../../../types/fm-consent";

export default function ConsentSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/login?next=/settings/consent");
        return;
      }

      setUserEmail(user.email ?? null);
      applyAuthUserCookie(user.id);

      const token = await getSessionAccessToken();

      if (!token) {
        router.replace("/login?next=/settings/consent");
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

      if (!response.ok || !payload || !("consent" in payload)) {
        setError(payload && "error" in payload ? payload.error : "Could not load consent status.");
        setLoading(false);
        return;
      }

      setConsentedAt(payload.consent?.consented_at ?? null);
      setLoading(false);
    }

    void loadStatus();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleRevoke() {
    setRevoking(true);
    setError(null);

    const token = await getSessionAccessToken();

    if (!token) {
      setRevoking(false);
      router.replace("/login?next=/settings/consent");
      return;
    }

    const response = await fetch("/api/consent", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      method: "DELETE",
    });

    if (!response.ok) {
      const payload = (await response
        .json()
        .catch(() => null)) as FMConsentErrorResponse | null;
      setError(payload?.error ?? "Could not revoke consent.");
      setRevoking(false);
      return;
    }

    router.replace("/consent?next=/dashboard");
  }

  if (loading) {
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
            Account Settings
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">
            Consent controls
          </h1>
          {userEmail ? (
            <p className="mt-3 text-xs uppercase tracking-[0.16em] text-white/40">
              Signed in as {userEmail}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/50">
            Current consent
          </p>
          <div className="mt-4 grid gap-3">
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm leading-7 text-white/85">
              {FM_CONSENT_ACTIVE_USE_STATEMENT}
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm leading-7 text-white/85">
              {FM_CONSENT_DATA_USE_STATEMENT}
            </div>
          </div>
          <p className="mt-4 text-sm text-white/65">
            Consent timestamp:{" "}
            {consentedAt ? new Date(consentedAt).toLocaleString() : "No consent recorded yet."}
          </p>
        </section>

        <section className="rounded-2xl border border-red-500/20 bg-red-950/20 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-red-200">
            Revoke consent
          </p>
          <p className="mt-3 text-sm leading-7 text-red-100/90">
            Revoking consent here immediately sends you back to the consent gate before any profile,
            coaching, or check-in routes can continue.
          </p>
          {error ? (
            <p className="mt-3 rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              className="rounded-xl bg-red-500 px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={revoking}
              onClick={() => void handleRevoke()}
              type="button"
            >
              {revoking ? "Revoking..." : "Revoke consent"}
            </button>
            <Link
              className="rounded-xl border border-white/15 px-5 py-3 text-center text-sm font-semibold text-white/80 transition hover:border-white/30 hover:text-white"
              href="/settings"
            >
              Back to settings
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
