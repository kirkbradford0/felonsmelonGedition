"use client";

import { useEffect, useState } from "react";
import OnboardingAuthGate from "../../../components/onboarding/v2/OnboardingAuthGate";

export default function OnboardingGoalsPage() {
  const [goals, setGoals] = useState(["", "", ""]);
  const [obstacles, setObstacles] = useState(["", "", ""]);
  const [narrative, setNarrative] = useState("");
  const [loading, setLoading] = useState(false);
  const [prefillLoading, setPrefillLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDrafts() {
      const response = await fetch("/api/onboarding/v2/goals");
      const payload = (await response.json().catch(() => null)) as
        | {
            ok?: boolean;
            drafts?: { goals?: string[]; obstacles?: string[] };
            narrative?: string;
            error?: string;
          }
        | null;

      if (!active) {
        return;
      }

      setPrefillLoading(false);

      if (!response.ok || !payload?.ok || !payload.drafts) {
        setError(payload?.error ?? null);
        return;
      }

      setGoals(payload.drafts.goals ?? ["", "", ""]);
      setObstacles(payload.drafts.obstacles ?? ["", "", ""]);
      if (payload.narrative?.trim()) {
        setNarrative(payload.narrative);
      }
    }

    void loadDrafts();

    return () => {
      active = false;
    };
  }, []);

  async function generateNarrative() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/onboarding/v2/goals", {
      body: JSON.stringify({ goals, obstacles }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; narrative?: string; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not generate narrative.");
      return;
    }

    setNarrative(payload.narrative ?? "");
  }

  async function lockAndContinue() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/onboarding/v2/goals", {
      body: JSON.stringify({ goals, obstacles, narrative, lock: true }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; nextPath?: string; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not save Gate B.");
      return;
    }

    window.location.assign(payload.nextPath ?? "/onboarding/plan");
  }

  return (
    <OnboardingAuthGate>
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <header>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">Gate B</p>
            <h1 className="mt-3 text-3xl font-bold">Goals, obstacles, narrative</h1>
            <p className="mt-2 text-sm text-[#888888]">
              Pulled from your interview — edit anything until it sounds like you.
            </p>
          </header>

          {prefillLoading ? (
            <p className="text-sm text-[#888888]">Loading your drafts from Gate A…</p>
          ) : null}

          <section className="grid gap-4 rounded-2xl border border-[#222222] bg-[#161616] p-6">
            {[0, 1, 2].map((index) => (
              <label className="block" key={`goal-${index}`}>
                <span className="text-sm font-semibold">Goal {index + 1}</span>
                <input
                  className="mt-2 w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm"
                  onChange={(event) => {
                    const next = [...goals];
                    next[index] = event.currentTarget.value;
                    setGoals(next);
                  }}
                  value={goals[index]}
                />
              </label>
            ))}
            {[0, 1, 2].map((index) => (
              <label className="block" key={`obstacle-${index}`}>
                <span className="text-sm font-semibold">Obstacle {index + 1}</span>
                <input
                  className="mt-2 w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm"
                  onChange={(event) => {
                    const next = [...obstacles];
                    next[index] = event.currentTarget.value;
                    setObstacles(next);
                  }}
                  value={obstacles[index]}
                />
              </label>
            ))}
            <button
              className="rounded-xl border border-[#00FF41]/40 px-5 py-3 text-sm font-semibold text-[#00FF41]"
              disabled={loading}
              onClick={() => void generateNarrative()}
              type="button"
            >
              Generate narrative letter
            </button>
          </section>

          <section className="rounded-2xl border border-[#222222] bg-[#111111] p-6">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFD700]">
              Narrative letter
            </p>
            <textarea
              className="mt-4 min-h-[240px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm leading-7"
              onChange={(event) => setNarrative(event.currentTarget.value)}
              placeholder="Generate your narrative, then edit until it sounds like you."
              value={narrative}
            />
          </section>

          {error ? <p className="text-sm text-[#FF3B3B]">{error}</p> : null}

          <button
            className="rounded-xl bg-[#00FF41] px-6 py-4 font-mono text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
            disabled={loading || !narrative.trim()}
            onClick={() => void lockAndContinue()}
            type="button"
          >
            Lock narrative — continue to plan
          </button>
        </div>
      </main>
    </OnboardingAuthGate>
  );
}