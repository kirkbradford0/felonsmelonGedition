"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { MODULE_REGISTRY } from "../../../lib/modules/ModuleRegistry";
import { buildBadgeUnlockResult } from "../../../lib/progression/BadgeUnlockEngine";
import { buildModuleCompletionState, buildModuleProgressSummary } from "../../../lib/progression/CompletionEngine";
import {
  getNextLockedModuleNumber,
  getUnlockedModuleNumbers,
  isSoftRecoveryGateActive,
} from "../../../lib/progression/SequentialUnlockEngine";
import { hydrateModuleStore, getModuleStoreSnapshot, subscribeModuleStore } from "../../../stores/moduleStore";
import ProgressBar from "../../../components/modules/ui/ProgressBar";

function getPhaseLabel(phase: string) {
  switch (phase) {
    case "complete":
      return "Complete";
    case "active":
      return "Active";
    case "available":
      return "Open";
    default:
      return "Locked";
  }
}

export default function ProgressPage() {
  const snapshot = useSyncExternalStore(
    subscribeModuleStore,
    getModuleStoreSnapshot,
    getModuleStoreSnapshot,
  );

  useEffect(() => {
    if (!snapshot.hydrated) {
      hydrateModuleStore();
    }
  }, [snapshot.hydrated]);

  const softGate = isSoftRecoveryGateActive(snapshot.checkIns);
  const unlockedModuleNumbers = useMemo(
    () =>
      getUnlockedModuleNumbers(
        MODULE_REGISTRY,
        snapshot.progressRows,
        snapshot.unlockRows,
        snapshot.checkIns,
      ),
    [snapshot.checkIns, snapshot.progressRows, snapshot.unlockRows],
  );
  const badgeResult = useMemo(
    () =>
      buildBadgeUnlockResult({
        moduleDefinitions: MODULE_REGISTRY,
        progressRows: snapshot.progressRows,
        badgeRows: snapshot.badgeRows,
      }),
    [snapshot.badgeRows, snapshot.progressRows],
  );
  const summary = useMemo(
    () =>
      buildModuleProgressSummary(
        MODULE_REGISTRY,
        snapshot.progressRows,
        unlockedModuleNumbers,
        badgeResult.earnedBadges.length,
        snapshot.proofEvents.length,
        snapshot.responseRows.length,
      ),
    [
      badgeResult.earnedBadges.length,
      snapshot.proofEvents.length,
      snapshot.progressRows,
      snapshot.responseRows.length,
      unlockedModuleNumbers,
    ],
  );
  const nextLockedModule = useMemo(
    () =>
      getNextLockedModuleNumber(
        MODULE_REGISTRY,
        snapshot.progressRows,
        snapshot.unlockRows,
        snapshot.checkIns,
      ),
    [snapshot.checkIns, snapshot.progressRows, snapshot.unlockRows],
  );
  const moduleStates = useMemo(
    () =>
      MODULE_REGISTRY.map((moduleDefinition) => {
        const completion = buildModuleCompletionState(
          moduleDefinition,
          snapshot.progressRows,
          unlockedModuleNumbers.includes(moduleDefinition.moduleNumber),
        );

        return {
          moduleDefinition,
          completion,
          phase: getPhaseLabel(
            completion.complete
              ? "complete"
              : completion.unlocked
                ? completion.completedPartCount > 0
                  ? "active"
                  : "available"
                : "locked",
          ),
        };
      }),
    [snapshot.progressRows, unlockedModuleNumbers],
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-melon)]">
          Progress
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--fm-cream)]">
          The system state is deterministic.
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
          Every part, unlock, badge, and proof event is stored with the same rules so the record can survive a refresh.
        </p>
      </div>

      {softGate ? (
        <section className="mt-6 rounded-2xl border border-[rgba(255,215,0,0.28)] bg-[rgba(255,215,0,0.08)] p-5 text-sm leading-7 text-[var(--fm-cream)]">
          We saved your spot. Come back when you&apos;re ready and we&apos;ll pick up right here.
        </section>
      ) : null}

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Modules</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {summary.moduleCount}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Complete</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {summary.completedModuleCount}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Badges</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {summary.badgeCount}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Proof</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {summary.proofEventCount}
          </p>
        </div>
      </section>

      <section className="mt-8 rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
        <ProgressBar label="Completion" max={100} tone="green" value={Math.round((summary.completedModuleCount / Math.max(summary.moduleCount, 1)) * 100)} />
        <div className="mt-6 flex flex-wrap gap-2">
          {badgeResult.earnedBadges.map((badge) => (
            <span
              className="rounded-full border border-[rgba(255,215,0,0.25)] bg-[rgba(255,215,0,0.08)] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[var(--fm-gold-light)]"
              key={badge.badgeKey}
            >
              {badge.label}
            </span>
          ))}
        </div>
        <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
          Next locked module: {nextLockedModule ? String(nextLockedModule).padStart(2, "0") : "None"}
        </p>
      </section>

      <section className="mt-8 grid gap-4">
        {moduleStates.map(({ moduleDefinition, completion, phase }) => (
          <article
            className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5"
            key={moduleDefinition.id}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-melon)]">
                  Module {String(moduleDefinition.moduleNumber).padStart(2, "0")}
                </p>
                <h2 className="mt-2 text-xl font-semibold text-[var(--fm-cream)]">
                  {moduleDefinition.title}
                </h2>
                <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                  {moduleDefinition.subtitle}
                </p>
              </div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                {phase}
              </span>
            </div>
            <div className="mt-4">
              <ProgressBar
                label="Module completion"
                max={completion.totalPartCount}
                tone={completion.complete ? "gold" : completion.unlocked ? "green" : "steel"}
                value={completion.completedPartCount}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                className="fm-button-primary inline-flex items-center justify-center rounded-2xl px-4 py-2 text-xs font-semibold uppercase"
                href={`/modules/${moduleDefinition.moduleNumber}`}
              >
                Open
              </Link>
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                Badge: {moduleDefinition.badgeLabel}
              </span>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

