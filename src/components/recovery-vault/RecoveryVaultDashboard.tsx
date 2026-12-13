"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PROCESS_GROUP_ROOMS, RECOVERY_MODULES, WORKSHEET_PACKS } from "../../lib/recovery-vault/catalog";
import { getRecoveryVaultAuthHeaders } from "../../lib/recovery-vault/client-api";
import type { RecoveryVaultDashboardData } from "../../lib/recovery-vault/types";
import { getNextWeeklySessionIso } from "../../lib/recovery-vault/schedule";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";
import RecoveryClearanceBoard from "./RecoveryClearanceBoard";

type LoadState = "loading" | "ready" | "error";

const METRICS = [
  { key: "worksheetCompletions", label: "Worksheets Completed" },
  { key: "moduleCompletions", label: "Module Lessons Done" },
  { key: "upcomingGroups", label: "Groups Joined" },
  { key: "streakDays", label: "Structure Streak" },
] as const;

function VaultQuickNavCards() {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <FMPanel className="p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Worksheet Store</p>
        <p className="mt-2 text-lg font-black text-white">Printable + digital workbook system</p>
        <p className="mt-2 text-sm text-slate-300">
          {WORKSHEET_PACKS.length} packs available with structured reflection prompts and PDF export.
        </p>
        <Link className="mt-4 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold" href="/recovery-vault/worksheets">
          Open worksheets
        </Link>
      </FMPanel>
      <FMPanel className="p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Guided Modules</p>
        <p className="mt-2 text-lg font-black text-white">Continue where you left off</p>
        <p className="mt-2 text-sm text-slate-300">
          {RECOVERY_MODULES.length} modules with lesson progression, worksheet links, and milestone tracking.
        </p>
        <Link className="mt-4 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold" href="/recovery-vault/modules">
          Open modules
        </Link>
      </FMPanel>
      <FMPanel className="p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">AI Process Groups</p>
        <p className="mt-2 text-lg font-black text-white">Weekly structured sessions</p>
        <p className="mt-2 text-sm text-slate-300">
          {PROCESS_GROUP_ROOMS.length} topic rooms with facilitator guidance and group check-ins.
        </p>
        <Link className="mt-4 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold" href="/recovery-vault/groups">
          Open groups
        </Link>
      </FMPanel>
    </div>
  );
}

export default function RecoveryVaultDashboard() {
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [dashboard, setDashboard] = useState<RecoveryVaultDashboardData | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [goal, setGoal] = useState("");
  const [privacyMode, setPrivacyMode] = useState<"private" | "community" | "mentor">("private");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = async () => {
    setState("loading");
    setError("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/dashboard", {
        headers,
        cache: "no-store",
      });
      const data = (await response.json()) as {
        ok?: boolean;
        dashboard?: RecoveryVaultDashboardData;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.dashboard) {
        throw new Error(data.error || "Could not load dashboard.");
      }

      setDashboard(data.dashboard);
      setDisplayName(data.dashboard.profile?.display_name ?? "");
      setGoal(data.dashboard.profile?.onboarding_goal ?? "");
      setPrivacyMode(data.dashboard.profile?.privacy_mode ?? "private");
      setState("ready");
    } catch (issue) {
      setState("error");
      setError(issue instanceof Error ? issue.message : "Could not load dashboard.");
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const saveProfile = async () => {
    setSavingProfile(true);
    setError("");

    try {
      const headers = await getRecoveryVaultAuthHeaders();
      const response = await fetch("/api/recovery-vault/profile", {
        method: "POST",
        headers,
        body: JSON.stringify({
          displayName,
          onboardingGoal: goal,
          privacyMode,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not save profile.");
      }

      await loadDashboard();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  if (state === "loading") {
    return (
      <div className="grid gap-6">
        <RecoveryClearanceBoard />
        <FMPanel className="grid min-h-[160px] place-items-center p-6">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
            <span>Checking optional cloud worksheet &amp; process-group sync...</span>
          </div>
        </FMPanel>
      </div>
    );
  }

  if (state === "error" || !dashboard) {
    return (
      <div className="grid gap-6">
        <RecoveryClearanceBoard />

        <FMPanel className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">
                Local proof ledger active on this device
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Sign in anytime to sync Recovery Vault worksheets, guided modules, and weekly process groups across devices.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/login?next=%2Frecovery-vault"
                className="rounded-lg bg-amber-300 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-black"
              >
                Sign in to Sync →
              </Link>
              <button
                className="rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-slate-200"
                onClick={() => {
                  void loadDashboard();
                }}
                type="button"
              >
                Retry sync
              </button>
            </div>
          </div>
        </FMPanel>

        <VaultQuickNavCards />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <RecoveryClearanceBoard />
      <div className="grid gap-4 md:grid-cols-4">
        {METRICS.map((metric) => (
          <FMPanel className="p-4" key={metric.key}>
            <p className="text-3xl font-black text-white">
              {dashboard[metric.key]}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {metric.label}
            </p>
          </FMPanel>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Onboarding"
            title="Start where you are now"
            description="Set your primary rebuild goal and privacy mode. This shapes worksheet and group recommendations."
            right={<FMMetaPill tone="teal">User-controlled</FMMetaPill>}
          />
          <div className="grid gap-3 p-4">
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Display name</span>
              <input
                className="rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setDisplayName(event.currentTarget.value)}
                placeholder="First name or nickname"
                value={displayName}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Current rebuild goal</span>
              <textarea
                className="min-h-24 rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setGoal(event.currentTarget.value)}
                placeholder="Example: stabilize anxiety and rebuild trust with family."
                value={goal}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Default visibility</span>
              <select
                className="rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none"
                onChange={(event) => setPrivacyMode(event.currentTarget.value as "private" | "community" | "mentor")}
                value={privacyMode}
              >
                <option value="private">Private only</option>
                <option value="community">Community visible</option>
                <option value="mentor">Mentor visible</option>
              </select>
            </label>
            {error ? <p className="text-sm text-red-200">{error}</p> : null}
            <button
              className="rounded-lg bg-amber-300 px-4 py-3 text-sm font-black uppercase tracking-[0.14em] text-black disabled:opacity-45"
              disabled={savingProfile}
              onClick={() => {
                void saveProfile();
              }}
              type="button"
            >
              {savingProfile ? "Saving..." : "Save onboarding"}
            </button>
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Recommended next"
            title="Practical sequence for this week"
            description="Recovery Vault keeps recommendations structured and measurable."
            right={<FMMetaPill tone="green">Setbacks do not erase progress</FMMetaPill>}
          />
          <div className="grid gap-3 p-4">
            {dashboard.recommendedNext.length ? (
              dashboard.recommendedNext.map((item, index) => (
                <div className="rounded-lg border border-white/10 bg-black/20 p-3" key={`${item}-${index}`}>
                  <p className="text-sm leading-6 text-slate-100">{item}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No recommendations yet. Start your first worksheet or group check-in.</p>
            )}
          </div>
        </FMPanel>
      </div>

      <VaultQuickNavCards />

      <FMPanel>
        <FMPanelHeader
          eyebrow="Upcoming"
          title="Next weekly process groups"
          description="AI-led, structured, and accountability-centered."
        />
        <div className="grid gap-3 p-4 md:grid-cols-2">
          {PROCESS_GROUP_ROOMS.slice(0, 6).map((room) => (
            <div className="rounded-lg border border-white/10 bg-black/20 p-3" key={room.id}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">{room.title}</p>
                <FMMetaPill tone="blue">Weekly</FMMetaPill>
              </div>
              <p className="mt-2 text-xs text-slate-400">{new Date(getNextWeeklySessionIso(room)).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </FMPanel>
    </div>
  );
}
