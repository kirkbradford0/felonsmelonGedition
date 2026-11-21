"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { MODULE_REGISTRY } from "../../../lib/modules/ModuleRegistry";
import { buildBadgeUnlockResult } from "../../../lib/progression/BadgeUnlockEngine";
import { buildProofNarrativePacket, buildProofTimeline } from "../../../lib/proof/exportFormatter";
import { hydrateModuleStore, getModuleStoreSnapshot, subscribeModuleStore } from "../../../stores/moduleStore";
import { persistModuleCheckInRow } from "../../../lib/modules/ResponsePersistence";
import type { ModuleCheckInRow } from "../../../types/modules";
import BadgeReveal from "../../../components/modules/badges/BadgeReveal";

function makeCheckInRow(userId: string, substanceFlag: boolean, notes: string) {
  const now = new Date().toISOString();

  return {
    id: `${userId}:profile-check-in:${now}`,
    user_id: userId,
    substance_flag: substanceFlag,
    notes: notes.trim() ? notes.trim() : null,
    checked_at: now,
    created_at: now,
    updated_at: now,
  } satisfies ModuleCheckInRow;
}

export default function ProfilePage() {
  const snapshot = useSyncExternalStore(
    subscribeModuleStore,
    getModuleStoreSnapshot,
    getModuleStoreSnapshot,
  );
  const [checkInNotes, setCheckInNotes] = useState("");
  const [substanceFlag, setSubstanceFlag] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshot.hydrated) {
      hydrateModuleStore();
    }
  }, [snapshot.hydrated]);

  const badgeResult = useMemo(
    () =>
      buildBadgeUnlockResult({
        moduleDefinitions: MODULE_REGISTRY,
        progressRows: snapshot.progressRows,
        badgeRows: snapshot.badgeRows,
      }),
    [snapshot.badgeRows, snapshot.progressRows],
  );

  const packet = useMemo(
    () =>
      buildProofNarrativePacket({
        userId: snapshot.userId ?? "local-user",
        moduleDefinitions: MODULE_REGISTRY,
        progressRows: snapshot.progressRows,
        responseRows: snapshot.responseRows,
        badgeRows: snapshot.badgeRows,
        proofEvents: snapshot.proofEvents,
      }),
    [
      snapshot.badgeRows,
      snapshot.proofEvents,
      snapshot.progressRows,
      snapshot.responseRows,
      snapshot.userId,
    ],
  );

  const timeline = useMemo(
    () => buildProofTimeline(snapshot.proofEvents, MODULE_REGISTRY).slice(-8).reverse(),
    [snapshot.proofEvents],
  );

  const handleSaveCheckIn = async () => {
    const row = makeCheckInRow(snapshot.userId ?? "local-user", substanceFlag, checkInNotes);
    await persistModuleCheckInRow(row);
    setSaveMessage("Check-in saved.");
    hydrateModuleStore();
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-melon)]">
          Profile
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--fm-cream)]">
          Profile sync keeps the record alive.
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
          This page shows the current badge set, the newest proof events, and the recovery gate signal that powers module entry.
        </p>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">User</p>
          <p className="mt-3 break-all text-sm leading-7 text-[var(--fm-cream)]">
            {snapshot.userId ?? "Local draft"}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Badges</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {badgeResult.earnedBadges.length}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Events</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {snapshot.proofEvents.length}
          </p>
        </div>
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-muted)]">Saved responses</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--fm-cream)]">
            {snapshot.responseRows.length}
          </p>
        </div>
      </section>

      <section className="mt-8 rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
          Recovery gate
        </p>
        <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
          {snapshot.checkIns.some((entry) => entry.substance_flag)
            ? "A recent substance flag is on record. The shell will show the soft gate until the 24-hour window passes."
            : "No recent substance flag is blocking entry."}
        </p>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
            Earned badges
          </p>
          <div className="mt-5 grid gap-3">
            {badgeResult.earnedBadges.length ? (
              badgeResult.earnedBadges.map((badge) => (
                <BadgeReveal
                  badgeKey={badge.badgeKey}
                  description={badge.description}
                  label={badge.label}
                  key={badge.badgeKey}
                />
              ))
            ) : (
              <p className="text-sm leading-7 text-[var(--fm-muted)]">No badges yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
            Check-in
          </p>
          <div className="mt-4 space-y-4">
            <label className="block space-y-2">
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                Substance flag
              </span>
              <button
                aria-pressed={substanceFlag}
                className={`w-full rounded-2xl border px-4 py-3 text-left text-sm transition ${
                  substanceFlag
                    ? "border-[var(--fm-gold)] bg-[rgba(255,215,0,0.08)] text-[var(--fm-cream)]"
                    : "border-white/10 bg-black/30 text-[var(--fm-muted)]"
                }`}
                onClick={() => setSubstanceFlag((value) => !value)}
                type="button"
              >
                {substanceFlag ? "Flagged" : "Clear"} - toggle if a recent flag needs to be recorded.
              </button>
            </label>
            <label className="block space-y-2">
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                Notes
              </span>
              <textarea
                className="fm-input min-h-32 w-full rounded-2xl px-4 py-4 text-sm leading-7"
                onChange={(event) => setCheckInNotes(event.currentTarget.value)}
                placeholder="Optional note about the check-in"
                value={checkInNotes}
              />
            </label>
            <button
              className="fm-button-primary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
              onClick={() => void handleSaveCheckIn()}
              type="button"
            >
              Save check-in
            </button>
            {saveMessage ? (
              <p className="text-sm leading-7 text-[var(--fm-muted)]">{saveMessage}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
              Proof packet
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
              Export-ready narrative packet
            </h2>
          </div>
          <Link
            className="fm-button-secondary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
            href="/proof"
          >
            Open proof dashboard
          </Link>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[var(--fm-muted)]">
          {packet.narrative}
        </p>
      </section>

      <section className="mt-8 rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
          Recent proof events
        </p>
        <div className="mt-5 grid gap-3">
          {timeline.length ? (
            timeline.map((entry) => (
              <article
                className="rounded-2xl border border-white/10 bg-black/30 p-4"
                key={`${entry.moduleNumber}-${entry.createdAt}-${entry.eventType}`}
              >
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                  Module {String(entry.moduleNumber).padStart(2, "0")} | {entry.eventType}
                </p>
                <p className="mt-2 text-sm font-semibold text-[var(--fm-cream)]">{entry.label}</p>
                <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">{entry.summary}</p>
              </article>
            ))
          ) : (
            <p className="text-sm leading-7 text-[var(--fm-muted)]">No proof events yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}

