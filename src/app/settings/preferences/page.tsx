"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  fetchPreferences,
  savePreferences,
} from "../../../lib/member-workflows/api-client";
import { PUBLIC_SUPPORT_EMAIL } from "../../../lib/public-site-copy";
import type { CommunicationPreferencesRow } from "../../../types/member-workflows";

type ToggleKey = "emailOptIn" | "employmentUpdates" | "narrativeUpdates" | "campaignOptIn";

const TOGGLES: Array<{
  key: ToggleKey;
  title: string;
  description: string;
}> = [
  {
    key: "emailOptIn",
    title: "Email from Felons Melon",
    description: "General email about your account and the free tools.",
  },
  {
    key: "employmentUpdates",
    title: "Employment updates",
    description: "Updates about your employment interest and what the network can offer.",
  },
  {
    key: "narrativeUpdates",
    title: "Narrative reminders",
    description: "A reminder if you leave a narrative draft unfinished.",
  },
  {
    key: "campaignOptIn",
    title: "Occasional launch email",
    description: "Not frequent. Honest updates about what is available and what is still being built.",
  },
];

export default function PreferencesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] =
    useState<CommunicationPreferencesRow | null>(null);
  const [unsubscribeUrl, setUnsubscribeUrl] = useState("");
  const [toggles, setToggles] = useState<Record<ToggleKey, boolean>>({
    emailOptIn: false,
    employmentUpdates: false,
    narrativeUpdates: false,
    campaignOptIn: false,
  });
  const [unsubscribed, setUnsubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetchPreferences().then((result) => {
      if (!active) {
        return;
      }

      if (result.ok) {
        const row = result.data.preferences;
        setPreferences(row);
        setUnsubscribeUrl(result.data.unsubscribeUrl);
        setToggles({
          emailOptIn: row.email_opt_in,
          employmentUpdates: row.employment_updates,
          narrativeUpdates: row.narrative_updates,
          campaignOptIn: row.campaign_opt_in,
        });
        setUnsubscribed(Boolean(row.unsubscribed_at));
      } else {
        setError(result.error);
      }

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  function toggle(key: ToggleKey) {
    setToggles((current) => ({ ...current, [key]: !current[key] }));
  }

  async function persist(options?: { unsubscribe?: boolean }) {
    setSaving(true);
    setError(null);
    setMessage(null);

    const unsubscribe = options?.unsubscribe === true;
    const result = await savePreferences({
      emailOptIn: unsubscribe ? false : toggles.emailOptIn,
      employmentUpdates: unsubscribe ? false : toggles.employmentUpdates,
      narrativeUpdates: unsubscribe ? false : toggles.narrativeUpdates,
      campaignOptIn: unsubscribe ? false : toggles.campaignOptIn,
      unsubscribe,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    const row = result.data.preferences;
    setPreferences(row);
    setUnsubscribeUrl(result.data.unsubscribeUrl);
    setToggles({
      emailOptIn: row.email_opt_in,
      employmentUpdates: row.employment_updates,
      narrativeUpdates: row.narrative_updates,
      campaignOptIn: row.campaign_opt_in,
    });
    setUnsubscribed(Boolean(row.unsubscribed_at));
    setMessage(
      unsubscribe
        ? "You are unsubscribed from Felons Melon email. Transactional messages about your own account are not affected."
        : "Preferences saved.",
    );
  }

  async function copyUnsubscribeLink() {
    if (!unsubscribeUrl || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    const absolute = unsubscribeUrl.startsWith("http")
      ? unsubscribeUrl
      : `${window.location.origin}${unsubscribeUrl}`;
    await navigator.clipboard.writeText(absolute);
    setMessage("Unsubscribe link copied.");
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/25 bg-[#08110a] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#00ff41]">
            Communication preferences
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            You decide what we send
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Consent to use your data and consent to marketing email are separate. Turning email
            off does not delete your account or your saved work.
          </p>
        </section>

        {loading ? (
          <p className="text-sm text-white/60">Loading your preferences…</p>
        ) : (
          <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <div className="grid gap-3">
              {TOGGLES.map((item) => (
                <label
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-4"
                  key={item.key}
                >
                  <input
                    checked={toggles[item.key]}
                    className="mt-1"
                    onChange={() => toggle(item.key)}
                    type="checkbox"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-white">{item.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-white/60">
                      {item.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {error ? (
              <p className="mt-4 rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : null}

            {message ? (
              <p className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-100">
                {message}
              </p>
            ) : null}

            {preferences ? (
              <p className="mt-4 text-xs text-white/40">
                {unsubscribed
                  ? "You are currently unsubscribed."
                  : "You are currently subscribed to the channels you checked above."}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                className="rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-black disabled:cursor-not-allowed disabled:opacity-50"
                disabled={saving}
                onClick={() => void persist()}
                type="button"
              >
                {saving ? "Saving…" : "Save preferences"}
              </button>
              <button
                className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white/70 disabled:opacity-50"
                disabled={saving || unsubscribed}
                onClick={() => void persist({ unsubscribe: true })}
                type="button"
              >
                Unsubscribe from all email
              </button>
              {unsubscribeUrl ? (
                <button
                  className="text-sm font-semibold text-white/50 hover:text-white"
                  onClick={() => void copyUnsubscribeLink()}
                  type="button"
                >
                  Copy unsubscribe link
                </button>
              ) : null}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6 text-sm leading-7 text-white/60">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/40">
            Your data
          </p>
          <p className="mt-3">
            Your narrative and employment interest are private to your account. Read the{" "}
            <Link className="font-semibold text-white hover:text-[#00ff41]" href="/privacy">
              privacy policy
            </Link>
            . To request a copy or deletion of your data, email {PUBLIC_SUPPORT_EMAIL}.
          </p>
          <p className="mt-3 text-xs text-white/40">
            Transactional messages about your own account (for example, a confirmation you asked
            for) are separate from marketing preferences.
          </p>
        </section>
      </div>
    </main>
  );
}
