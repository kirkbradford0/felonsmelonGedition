"use client";

import { useState } from "react";

const ACTIVE_USE_OPTIONS = [
  "No — stable right now",
  "Yes — active use this week",
  "Prefer not to say",
] as const;

const COMMITMENT_OPTIONS = [
  "I will pause module work while actively using",
  "I am stable — modules are safe to start",
  "Not applicable — recovery does not apply",
] as const;

const SUPPORT_OPTIONS = ["Yes", "No — need to find one"] as const;

export default function SubstanceQuarantineGate() {
  const [activeUseNow, setActiveUseNow] = useState<string>(ACTIVE_USE_OPTIONS[0]);
  const [quarantineCommitment, setQuarantineCommitment] = useState<string>(COMMITMENT_OPTIONS[1]);
  const [supportLineReady, setSupportLineReady] = useState<string>(SUPPORT_OPTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [softGate, setSoftGate] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    setSoftGate(null);

    const response = await fetch("/api/onboarding/v2/quarantine", {
      body: JSON.stringify({ activeUseNow, quarantineCommitment, supportLineReady }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; nextPath?: string; softGate?: boolean; reason?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      if (payload?.softGate) {
        setSoftGate(payload.reason ?? "Quarantine hold active. Sparky can help stabilize first.");
        return;
      }
      setError(payload?.error ?? "Could not save quarantine gate.");
      return;
    }

    window.location.assign(payload.nextPath ?? "/onboarding/intake");
  }

  return (
    <div className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#00FF41]">
        Substance quarantine
      </p>
      <h2 className="mt-3 text-2xl font-bold text-[#F5F5F5]">
        Modules stay locked until this lane is honest
      </h2>
      <p className="mt-2 text-sm leading-7 text-[#888888]">
        This is not punishment. It is a phase-slip guard — FM modules run on forward motion, not on
        active chaos. Private by default.
      </p>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-[#F5F5F5]">Active use this week?</legend>
        <div className="mt-2 grid gap-2">
          {ACTIVE_USE_OPTIONS.map((option) => (
            <button
              className={`rounded-xl border px-4 py-3 text-left text-sm ${
                activeUseNow === option
                  ? "border-[#00FF41] bg-[#00FF41]/10"
                  : "border-[#222222] bg-[#111111] text-[#888888]"
              }`}
              key={option}
              onClick={() => setActiveUseNow(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-[#F5F5F5]">Quarantine commitment</legend>
        <div className="mt-2 grid gap-2">
          {COMMITMENT_OPTIONS.map((option) => (
            <button
              className={`rounded-xl border px-4 py-3 text-left text-sm ${
                quarantineCommitment === option
                  ? "border-[#00FF41] bg-[#00FF41]/10"
                  : "border-[#222222] bg-[#111111] text-[#888888]"
              }`}
              key={option}
              onClick={() => setQuarantineCommitment(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-[#F5F5F5]">
          One support line ready if things slip?
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SUPPORT_OPTIONS.map((option) => (
            <button
              className={`rounded-xl border px-4 py-3 text-sm ${
                supportLineReady === option
                  ? "border-[#00FF41] bg-[#00FF41]/10"
                  : "border-[#222222] bg-[#111111] text-[#888888]"
              }`}
              key={option}
              onClick={() => setSupportLineReady(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      {softGate ? (
        <div className="mt-6 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4 text-sm text-[#F5F5F5]">
          <p>{softGate}</p>
          <a className="mt-3 inline-block font-mono text-xs uppercase tracking-[0.14em] text-[#F5A623] hover:underline" href="/onboarding/sparky">
            Return to Sparky →
          </a>
        </div>
      ) : null}

      {error ? <p className="mt-4 text-sm text-[#FF3B3B]">{error}</p> : null}

      <button
        className="mt-6 rounded-xl bg-[#00FF41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
        disabled={loading}
        onClick={() => void submit()}
        type="button"
      >
        {loading ? "Checking…" : "Clear quarantine — continue intake"}
      </button>
    </div>
  );
}