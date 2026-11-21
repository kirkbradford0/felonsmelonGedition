"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { applyAuthUserCookie, normalizeConsentNextPath } from "../../lib/fm-consent";
import { FM_LANE_DEFINITIONS, FM_LANE_GATE_PATH, type FMLaneMode } from "../../lib/fm-lane";
import { getSessionAccessToken, getSessionUser, isSupabaseConfigured } from "../../lib/supabase";
import type {
  OnboardingErrorResponse,
  OnboardingLaneResponse,
  OnboardingStatusResponse,
} from "../../types/onboarding";

type SaveState = "idle" | "saving" | "error";

function getLaneCardAccent(accent: "green" | "red" | "violet") {
  if (accent === "green") {
    return "border-emerald-400/45 bg-emerald-500/10 text-emerald-100";
  }

  if (accent === "red") {
    return "border-rose-400/45 bg-rose-500/10 text-rose-100";
  }

  return "border-violet-400/45 bg-violet-500/10 text-violet-100";
}

export default function ChooseYourLanePage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState("/app/dashboard");
  const [nextReady, setNextReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [selectedLane, setSelectedLane] = useState<FMLaneMode | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const laneGateReturnPath = useMemo(
    () => `${FM_LANE_GATE_PATH}?next=${encodeURIComponent(nextPath)}`,
    [nextPath],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(normalizeConsentNextPath(params.get("next"), "/app/dashboard"));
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
          setError("Supabase auth is not configured in this environment.");
        }
        return;
      }

      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace(`/signup?next=${encodeURIComponent(laneGateReturnPath)}`);
        return;
      }

      applyAuthUserCookie(user.id);
      const token = await getSessionAccessToken();

      if (!token) {
        router.replace(`/signup?next=${encodeURIComponent(laneGateReturnPath)}`);
        return;
      }

      const response = await fetch("/api/onboarding/status", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "GET",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as OnboardingStatusResponse | OnboardingErrorResponse | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload || !("onboarding" in payload)) {
        setChecking(false);
        setError(payload && "error" in payload ? payload.error : "Could not load onboarding status.");
        return;
      }

      if (payload.onboarding.lane_selected && payload.onboarding.lane_mode) {
        router.replace(nextPath);
        return;
      }

      setChecking(false);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [configured, laneGateReturnPath, nextPath, nextReady, router]);

  async function handleContinue() {
    if (!selectedLane || saveState === "saving") {
      return;
    }

    setSaveState("saving");
    setError(null);

    const token = await getSessionAccessToken();

    if (!token) {
      setSaveState("error");
      setError("Sign in to continue.");
      router.replace(`/signup?next=${encodeURIComponent(laneGateReturnPath)}`);
      return;
    }

    const response = await fetch("/api/onboarding/lane", {
      body: JSON.stringify({
        laneMode: selectedLane,
      }),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const payload = (await response
      .json()
      .catch(() => null)) as OnboardingLaneResponse | OnboardingErrorResponse | null;

    if (!response.ok || !payload || !("laneMode" in payload)) {
      setSaveState("error");
      setError(payload && "error" in payload ? payload.error : "Could not save your lane.");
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
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#00ff41]">
            Choose Your Lane
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">
            Start where you actually are.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70">
            This sets your starting mode so FM can prioritize the right tools first. You can change
            this later if your situation changes.
          </p>
        </section>

        <section className="grid gap-4">
          {FM_LANE_DEFINITIONS.map((lane) => {
            const selected = selectedLane === lane.mode;

            return (
              <button
                className={`rounded-3xl border p-5 text-left transition ${
                  selected
                    ? `${getLaneCardAccent(lane.accent)} shadow-[0_18px_40px_rgba(0,0,0,0.25)]`
                    : "border-white/12 bg-[#111111] hover:border-white/25"
                }`}
                key={lane.mode}
                onClick={() => {
                  setSelectedLane(lane.mode);
                  setSaveState("idle");
                  setError(null);
                }}
                type="button"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                  Lane {lane.mode === "fresh_start" ? "1" : lane.mode === "rebuild" ? "2" : "3"}
                </p>
                <h2 className="mt-2 text-3xl font-black text-white">{lane.title}</h2>
                <p className="mt-1 text-lg font-semibold text-white/85">{lane.subtitle}</p>
                <p className="mt-3 text-sm leading-6 text-white/70">{lane.summary}</p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {lane.modules.map((moduleName) => (
                    <li
                      className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-white/80"
                      key={moduleName}
                    >
                      {moduleName}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          {error ? (
            <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : (
            <p className="text-sm leading-7 text-white/70">
              This is not a judgment score. It is a starting lane for module priority and dashboard
              focus.
            </p>
          )}

          <button
            className="mt-4 w-full rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!selectedLane || saveState === "saving"}
            onClick={() => void handleContinue()}
            type="button"
          >
            {saveState === "saving" ? "Saving your lane..." : "Continue"}
          </button>
        </section>
      </div>
    </main>
  );
}
