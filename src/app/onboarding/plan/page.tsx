"use client";

import { useEffect, useState } from "react";
import OnboardingAuthGate from "../../../components/onboarding/v2/OnboardingAuthGate";

type PlanData = {
  marching_orders_today?: string;
  days?: string[];
  urgency?: string;
  lane?: string;
};

const DAY_LABELS = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];

function normalizeDays(days: string[] | undefined) {
  const next = [...(days ?? [])];
  while (next.length < 7) {
    next.push("");
  }
  return next.slice(0, 7);
}

export default function OnboardingPlanPage() {
  const [meta, setMeta] = useState<{ urgency?: string; lane?: string }>({});
  const [marchingOrders, setMarchingOrders] = useState("");
  const [days, setDays] = useState<string[]>(normalizeDays([]));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  function applyPlan(plan: PlanData | null) {
    setMarchingOrders(plan?.marching_orders_today ?? "");
    setDays(normalizeDays(plan?.days));
    setMeta({ urgency: plan?.urgency, lane: plan?.lane });
  }

  async function loadPlan(options?: { regenerate?: boolean }) {
    setLoading(true);
    setError(null);
    setSavedNote(null);

    const response = await fetch("/api/onboarding/v2/plan", {
      body: JSON.stringify(options?.regenerate ? { regenerate: true } : {}),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; plan?: PlanData; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not load plan.");
      return;
    }

    applyPlan(payload.plan ?? null);
  }

  useEffect(() => {
    void loadPlan();
  }, []);

  function buildPlanPayload() {
    return {
      marching_orders_today: marchingOrders.trim(),
      days: days.map((day) => day.trim()),
      urgency: meta.urgency,
      lane: meta.lane,
    };
  }

  async function saveDraft() {
    setSaving(true);
    setError(null);
    setSavedNote(null);

    const response = await fetch("/api/onboarding/v2/plan", {
      body: JSON.stringify({ save: true, plan: buildPlanPayload() }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    setSaving(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not save plan.");
      return;
    }

    setSavedNote("Draft saved.");
  }

  async function approvePlan() {
    setSaving(true);
    setError(null);
    setSavedNote(null);

    const response = await fetch("/api/onboarding/v2/plan", {
      body: JSON.stringify({ approve: true, plan: buildPlanPayload() }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; nextPath?: string; error?: string }
      | null;

    setSaving(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not approve plan.");
      return;
    }

    window.location.assign(payload.nextPath ?? "/onboarding/reminders");
  }

  function updateDay(index: number, value: string) {
    setDays((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  }

  return (
    <OnboardingAuthGate>
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <header>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">Gate C</p>
            <h1 className="mt-3 text-3xl font-bold">Your first week</h1>
            <p className="mt-2 text-sm text-[#888888]">
              FM drafted this from your interview — edit any day until it matches your real week.
            </p>
            {meta.urgency ? (
              <p className="mt-2 text-sm text-[#888888]">
                Urgency: {meta.urgency}
                {meta.lane ? ` · Lane: ${meta.lane}` : ""}
              </p>
            ) : null}
          </header>

          {loading ? (
            <p className="text-sm text-[#888888]">Building your battle plan…</p>
          ) : (
            <section className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
              <label className="block">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFD700]">
                  Marching orders — today
                </p>
                <textarea
                  className="mt-3 min-h-[96px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm leading-7 text-[#F5F5F5] outline-none focus:border-[#00FF41]"
                  onChange={(event) => setMarchingOrders(event.currentTarget.value)}
                  value={marchingOrders}
                />
              </label>

              <div className="mt-6 space-y-4">
                {days.map((day, index) => (
                  <label className="block" key={DAY_LABELS[index]}>
                    <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#888888]">
                      {DAY_LABELS[index]}
                    </span>
                    <input
                      className="mt-2 w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#00FF41]"
                      onChange={(event) => updateDay(index, event.currentTarget.value)}
                      value={day}
                    />
                  </label>
                ))}
              </div>
            </section>
          )}

          {error ? <p className="text-sm text-[#FF3B3B]">{error}</p> : null}
          {savedNote ? <p className="text-sm text-[#00FF41]">{savedNote}</p> : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              className="rounded-xl bg-[#00FF41] px-6 py-4 font-mono text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
              disabled={saving || loading}
              onClick={() => void approvePlan()}
              type="button"
            >
              This looks right — Let&apos;s Go
            </button>
            <button
              className="rounded-xl border border-[#222222] px-6 py-4 font-mono text-sm font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
              disabled={saving || loading}
              onClick={() => void saveDraft()}
              type="button"
            >
              Save draft
            </button>
            <button
              className="rounded-xl border border-[#FFD700]/40 px-6 py-4 font-mono text-sm font-semibold uppercase tracking-[0.12em] text-[#FFD700] disabled:opacity-50"
              disabled={saving || loading}
              onClick={() => void loadPlan({ regenerate: true })}
              type="button"
            >
              Reset FM suggestion
            </button>
            <button
              className="rounded-xl border border-[#222222] px-6 py-4 font-mono text-sm font-semibold uppercase tracking-[0.12em]"
              onClick={() => window.location.assign("/onboarding/goals")}
              type="button"
            >
              Back to goals
            </button>
          </div>
        </div>
      </main>
    </OnboardingAuthGate>
  );
}