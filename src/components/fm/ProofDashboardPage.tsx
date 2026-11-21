"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import GenerationSourceNotice from "./GenerationSourceNotice";
import PlanFeatureCallout from "./PlanFeatureCallout";
import {
  buildFMProofEngineResult,
  canAccessFMProofVariant,
  getFMProofVariantOptions,
} from "../../lib/fm-proof-engine";
import {
  canAccessFMNarrativeType,
  getFMNarrativeTypeOptions,
} from "../../lib/fm-narrative-engine";
import { hasFMPlanFeature } from "../../lib/fm-plan-features";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../lib/fmkb-subscription";
import {
  getRecordContextCompletion,
  loadRecordContextData,
} from "../../lib/record-context-storage";

function getStrengthTone(strength: string) {
  switch (strength) {
    case "high":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
    case "strong":
      return "border-[#00ff41]/25 bg-[#00ff41]/10 text-[#e8c96d]";
    case "moderate":
      return "border-sky-500/25 bg-sky-500/10 text-sky-300";
    default:
      return "border-white/10 bg-white/5 text-white/55";
  }
}

function getScoreTone(score: number) {
  if (score >= 85) {
    return "text-emerald-300";
  }

  if (score >= 70) {
    return "text-[#e8c96d]";
  }

  if (score >= 55) {
    return "text-sky-300";
  }

  return "text-white/55";
}

export default function ProofDashboardPage() {
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const proof = useMemo(() => buildFMProofEngineResult(), []);
  const recordContextCompletion = useMemo(
    () => getRecordContextCompletion(loadRecordContextData()),
    [],
  );

  useEffect(() => {
    void fetchUserPlan().then(setPlanStatus);
  }, []);

  const strongestItems = useMemo(
    () =>
      [...proof.items]
        .sort(
          (left, right) =>
            (right.proofScore?.overall ?? 0) - (left.proofScore?.overall ?? 0),
        )
        .slice(0, 5),
    [proof.items],
  );

  const recentItems = useMemo(() => proof.items.slice(0, 6), [proof.items]);
  const timelineItems = useMemo(() => proof.chronology.slice(-10).reverse(), [proof.chronology]);
  const proofVariantOptions = useMemo(() => getFMProofVariantOptions(), []);
  const narrativeTypeOptions = useMemo(() => getFMNarrativeTypeOptions(), []);
  const lockedProofVariants = proofVariantOptions.filter(
    (option) => !canAccessFMProofVariant(option.id, planStatus),
  );
  const lockedNarrativeVariants = narrativeTypeOptions.filter(
    (option) => !canAccessFMNarrativeType(option.id, planStatus),
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(0,255,65,0.08),_transparent_30%),linear-gradient(180deg,_#0a0b0d_0%,_#0d0f13_55%,_#0a0b0d_100%)] px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <Link
          className="w-fit rounded border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-[var(--fm-cream)] transition hover:border-[var(--fm-gold)] hover:bg-[rgba(201,168,76,0.08)] hover:text-[var(--fm-gold-light)]"
          href="/"
        >
          &larr; Back
        </Link>
        <section className="rounded-[2rem] border border-white/10 bg-[#0d0d0d]/95 p-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-4xl">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#e8c96d]">
                Proof Dashboard
              </p>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
                You have something real here.
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-8 text-white/68">
                This is the evidence layer. It shows dated activity, stronger proof signals,
                verification status, and the outputs you can generate from the same record.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Plan: {planStatus.toUpperCase()}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Narrative module:{" "}
                  {recordContextCompletion.isComplete ? "Ready" : "In progress"}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[24rem]">
              <Link
                className="rounded-2xl bg-[#00ff41] px-5 py-4 text-center text-sm font-semibold text-black transition hover:bg-[#00e63a]"
                href="/certificate"
              >
                Open proof variants
              </Link>
              <Link
                className="rounded-2xl border border-white/10 px-5 py-4 text-center text-sm font-semibold text-white transition hover:border-white/30"
                href="/proof/monthly"
              >
                Open monthly packet
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <GenerationSourceNotice
              compact
              metadata={proof.metadata}
              title="Proof source"
              tone="dark"
            />
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Proof records</p>
              <p className="mt-3 text-3xl font-black text-white">{proof.summary.totalItems}</p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                Dated items currently assembled into the proof engine.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Verified</p>
              <p className="mt-3 text-3xl font-black text-white">{proof.summary.verifiedItems}</p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                Timestamped or witness-backed records that carry more trust.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Strong signals</p>
              <p className="mt-3 text-3xl font-black text-white">{proof.summary.strongItems}</p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                Strong or high-strength items useful for packet assembly.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Top categories</p>
              <p className="mt-3 text-lg font-semibold text-white">
                {proof.summary.topCategories.length
                  ? proof.summary.topCategories.join(", ")
                  : "Still building"}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                The current strongest lanes inside your record.
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
                  Proof Timeline
                </p>
                <h2 className="mt-3 text-2xl font-black text-white">Chronology of movement</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/45">
                Last {timelineItems.length} items
              </span>
            </div>

            <div className="mt-6 space-y-4">
              {timelineItems.length ? (
                timelineItems.map((entry) => {
                  const item = proof.items.find((candidate) => candidate.id === entry.id);
                  return (
                    <div
                      className="grid gap-3 rounded-[1.35rem] border border-white/10 bg-black/35 p-4 md:grid-cols-[8rem_1fr_auto]"
                      key={`${entry.id}-${entry.date}`}
                    >
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-white/45">
                          {entry.date}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{entry.label}</p>
                        <p className="mt-2 text-sm leading-6 text-white/62">
                          {item?.summary ?? "Proof record on file."}
                        </p>
                        {item?.verificationHooks?.statusLabel ? (
                          <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-white/45">
                            {item.verificationHooks.statusLabel}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-start justify-start md:justify-end">
                        <span
                          className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${getStrengthTone(
                            entry.proofStrength,
                          )}`}
                        >
                          {entry.proofStrength}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-[1.35rem] border border-white/10 bg-black/35 p-5 text-sm text-white/60">
                  No proof timeline yet. Start tracking and completing actions to build the dated record.
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
                Strongest Evidence
              </p>
              <h2 className="mt-3 text-2xl font-black text-white">
                Most persuasive right now
              </h2>
              <div className="mt-6 space-y-4">
                {strongestItems.length ? (
                  strongestItems.map((item) => (
                    <div
                      className="rounded-[1.35rem] border border-white/10 bg-black/35 p-4"
                      key={item.id}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${getStrengthTone(
                              item.proofStrength,
                            )}`}
                          >
                            {item.proofStrength}
                          </span>
                          <span
                            className={`text-sm font-semibold ${getScoreTone(
                              item.proofScore?.overall ?? 0,
                            )}`}
                          >
                            {item.proofScore?.overall ?? 0}/100
                          </span>
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-white/65">{item.summary}</p>
                      <p className="mt-3 text-xs uppercase tracking-[0.18em] text-white/45">
                        {item.verificationHooks?.statusLabel ?? "Verification hooks available"}
                      </p>
                      <p className="mt-2 text-xs leading-6 text-white/45">
                        {item.proofScore?.explanation ??
                          "Strong proof item for chronology, verification, and usefulness."}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[1.35rem] border border-white/10 bg-black/35 p-5 text-sm text-white/60">
                    No strong evidence items yet.
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
                Recent Records
              </p>
              <div className="mt-5 space-y-3">
                {recentItems.map((item) => (
                  <div
                    className="rounded-2xl border border-white/10 bg-black/35 p-4"
                    key={item.id}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">
                          {item.chronologyLabel} | {item.category}
                        </p>
                      </div>
                      <span className={`text-sm font-semibold ${getScoreTone(item.proofScore?.overall ?? 0)}`}>
                        {item.proofScore?.overall ?? 0}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <div className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
              Proof Outputs
            </p>
            <h2 className="mt-3 text-2xl font-black text-white">
              Generate from the same evidence base
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Link
                className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5 transition hover:border-white/30"
                href="/certificate"
              >
                <p className="text-sm font-semibold text-white">Proof variants</p>
                <p className="mt-2 text-sm leading-6 text-white/62">
                  Generate concise, monthly, employment, housing, recovery, formal, and growth-focused proof documents.
                </p>
              </Link>
              <Link
                className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5 transition hover:border-white/30"
                href="/proof/monthly"
              >
                <p className="text-sm font-semibold text-white">Monthly proof packet</p>
                <p className="mt-2 text-sm leading-6 text-white/62">
                  Build a clean month-level report centered on chronology, consistency, and accountability.
                </p>
              </Link>
              <Link
                className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5 transition hover:border-white/30"
                href="/narrative"
              >
                <p className="text-sm font-semibold text-white">Narrative center</p>
                <p className="mt-2 text-sm leading-6 text-white/62">
                  Turn the same proof-backed facts into audience-ready narrative versions.
                </p>
              </Link>
              <Link
                className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5 transition hover:border-white/30"
                href="/support-packet/preview"
              >
                <p className="text-sm font-semibold text-white">Packet preview</p>
                <p className="mt-2 text-sm leading-6 text-white/62">
                  See how proof and narrative can assemble into a more complete packet.
                </p>
              </Link>
            </div>
          </div>

          <div className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
              Locked Pro Outputs
            </p>
            <h2 className="mt-3 text-2xl font-black text-white">
              Premium generation lanes
            </h2>
            <div className="mt-6 grid gap-4">
              {lockedProofVariants.length || lockedNarrativeVariants.length ? (
                <>
                  <div className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5">
                    <p className="text-sm font-semibold text-white">Proof variants</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {lockedProofVariants.map((option) => (
                        <span
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/55"
                          key={option.id}
                        >
                          {option.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5">
                    <p className="text-sm font-semibold text-white">Narrative variants</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {lockedNarrativeVariants.map((option) => (
                        <span
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/55"
                          key={option.id}
                        >
                          {option.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                  {!hasFMPlanFeature(planStatus, "premium-defense-letter") ? (
                    <PlanFeatureCallout feature="premium-defense-letter" />
                  ) : null}
                </>
              ) : (
                <div className="rounded-[1.4rem] border border-emerald-500/20 bg-emerald-500/10 p-5 text-sm text-emerald-200">
                  Pro is active. Advanced proof and narrative outputs are ready.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
