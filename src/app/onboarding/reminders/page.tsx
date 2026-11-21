"use client";

import { useState } from "react";
import OnboardingAuthGate from "../../../components/onboarding/v2/OnboardingAuthGate";
import type { FMV2ReminderLevel } from "../../../types/fm-v2-schema";

const OPTIONS: { id: FMV2ReminderLevel; label: string; description: string }[] = [
  {
    id: "light",
    label: "Light touch — just check-ins",
    description: "Weekly nudges. No pressure avalanche.",
  },
  {
    id: "medium",
    label: "Medium — daily nudges",
    description: "Steady rhythm without nagging.",
  },
  {
    id: "full",
    label: "Full accountability — don't let me ghost this",
    description: "Sparky stays on your case.",
  },
  {
    id: "custom",
    label: "Custom schedule",
    description: "Set your own cadence in settings later.",
  },
];

export default function OnboardingRemindersPage() {
  const [selected, setSelected] = useState<FMV2ReminderLevel>("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unlockDashboard() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/onboarding/v2/complete", {
      body: JSON.stringify({ reminderLevel: selected }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; nextPath?: string; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not unlock dashboard.");
      return;
    }

    window.location.assign(payload.nextPath ?? "/dashboard");
  }

  return (
    <OnboardingAuthGate>
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <header>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">
              Final step
            </p>
            <h1 className="mt-3 text-3xl font-bold">How hard do you want us to push you?</h1>
            <p className="mt-3 text-sm leading-7 text-[#888888]">
              FM also sends a short first-10-days email series while you finish interview prep, sort
              jobs, and build narrative and proof. Each email has a one-click &ldquo;things are
              fine&rdquo; check-in and a link to share feedback.
            </p>
          </header>

          <div className="grid gap-3">
            {OPTIONS.map((option) => (
              <button
                className={`rounded-2xl border p-5 text-left transition ${
                  selected === option.id
                    ? "border-[#00FF41] bg-[#00FF41]/10"
                    : "border-[#222222] bg-[#161616] hover:border-[#00FF41]/30"
                }`}
                key={option.id}
                onClick={() => setSelected(option.id)}
                type="button"
              >
                <p className="font-semibold">{option.label}</p>
                <p className="mt-2 text-sm text-[#888888]">{option.description}</p>
              </button>
            ))}
          </div>

          {error ? <p className="text-sm text-[#FF3B3B]">{error}</p> : null}

          <button
            className="rounded-xl bg-[#00FF41] px-6 py-4 font-mono text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
            disabled={loading}
            onClick={() => void unlockDashboard()}
            type="button"
          >
            Unlock dashboard
          </button>
        </div>
      </main>
    </OnboardingAuthGate>
  );
}