"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FM_COACH_CATALOG, type CoachMBTI } from "../../lib/coaches/catalog";
import { getCoachsByMBTI, getCoachHarmonies, getCoachClashes } from "../../lib/coaches/catalog";
import { FMMetaPill } from "./FMProductPrimitives";

type FilterType = "all" | "mbti-type" | "role";
type SelectedCoach = string | null;

export default function FMCoachNetwork() {
  const [selectedCoach, setSelectedCoach] = useState<SelectedCoach>(null);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedMBTI, setSelectedMBTI] = useState<CoachMBTI | null>(null);

  const coaches = FM_COACH_CATALOG;
  const mbtiTypes = Array.from(new Set(coaches.map((c) => c.mbti))).sort();

  const filteredCoaches = useMemo(() => {
    if (filterType === "mbti-type" && selectedMBTI) {
      return coaches.filter((c) => c.mbti === selectedMBTI);
    }
    return coaches;
  }, [filterType, selectedMBTI, coaches]);

  const activeCoach = coaches.find((c) => c.slug === selectedCoach);
  const harmonyCoaches = activeCoach ? getCoachHarmonies(activeCoach.slug) : [];
  const clashCoaches = activeCoach ? getCoachClashes(activeCoach.slug) : [];

  const mbtiColor = (mbti: CoachMBTI): "melon" | "blue" => {
    const type = mbti.charAt(0);
    if (type === "E") return "melon";
    return "blue";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-white">FM Coach Network</h1>
        <p className="mt-2 text-base leading-7 text-slate-400">
          18 coaches mapped to Myers-Briggs personality types. Each brings a unique perspective
          shaped by their MBTI profile. See who works well together and who brings tension.
        </p>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            setFilterType("all");
            setSelectedMBTI(null);
          }}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            filterType === "all"
              ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
              : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
          }`}
        >
          All Coaches
        </button>

        {mbtiTypes.map((mbti) => (
          <button
            key={mbti}
            onClick={() => {
              setFilterType("mbti-type");
              setSelectedMBTI(mbti);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filterType === "mbti-type" && selectedMBTI === mbti
                ? "border border-[var(--fm-melon)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]"
                : "border border-[var(--fm-border)] bg-[var(--fm-surface)] text-slate-400 hover:border-[var(--fm-border-strong)]"
            }`}
          >
            {mbti}
          </button>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        {/* Coach Grid */}
        <div className="space-y-4 xl:col-span-2">
          <p className="text-sm font-semibold text-slate-500">
            {filteredCoaches.length} coach{filteredCoaches.length !== 1 ? "es" : ""}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredCoaches.map((coach) => (
              <button
                key={coach.slug}
                onClick={() => setSelectedCoach(coach.slug)}
                className={`rounded-lg border p-4 text-left transition ${
                  selectedCoach === coach.slug
                    ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                    : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)] hover:bg-[var(--fm-surface-raised)]"
                }`}
              >
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-black text-white">{coach.displayName}</h3>
                    <p className="mt-1 text-sm font-semibold text-slate-400">{coach.role}</p>
                  </div>
                  <div
                    className="grid h-10 w-10 place-items-center rounded-lg border text-sm font-black"
                    style={{
                      borderColor: `${coach.color}55`,
                      background: `${coach.color}18`,
                      color: coach.color,
                    }}
                  >
                    {coach.portraitInitials}
                  </div>
                </div>

                <div className="mb-3 flex gap-2">
                  <FMMetaPill tone={mbtiColor(coach.mbti)}>{coach.mbti}</FMMetaPill>
                  <FMMetaPill tone="neutral">{coach.specialty}</FMMetaPill>
                </div>

                <p className="text-xs leading-5 text-slate-500">{coach.introText}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Coach Detail Panel */}
        {activeCoach ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
              {/* Coach Header */}
              <div className="mb-5 flex items-start gap-4">
                <div
                  className="grid h-16 w-16 place-items-center rounded-lg border text-2xl font-black"
                  style={{
                    borderColor: `${activeCoach.color}55`,
                    background: `${activeCoach.color}18`,
                    color: activeCoach.color,
                  }}
                >
                  {activeCoach.portraitInitials}
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-black text-white">{activeCoach.displayName}</h2>
                  <p className="mt-1 text-sm font-semibold text-slate-400">{activeCoach.role}</p>
                  <div className="mt-3 flex gap-2">
                    <FMMetaPill tone={mbtiColor(activeCoach.mbti) as any}>
                      {activeCoach.mbti}
                    </FMMetaPill>
                  </div>
                </div>
              </div>

              <p className="mb-5 text-sm leading-6 text-slate-400">{activeCoach.introText}</p>

              <Link
                href={`/coaches/${activeCoach.slug}`}
                className="inline-flex rounded-lg border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]"
              >
                View full profile
              </Link>
            </div>

            {/* Harmony Section */}
            {harmonyCoaches.length > 0 && (
              <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
                <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-[var(--fm-melon)]">
                  ✓ Harmonizes with
                </h3>
                <div className="space-y-2">
                  {harmonyCoaches.map((coach) => (
                    <button
                      key={coach.slug}
                      onClick={() => setSelectedCoach(coach.slug)}
                      className="w-full rounded-lg border border-[var(--fm-border)] bg-black/30 p-3 text-left text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]"
                    >
                      {coach.displayName}
                      <span className="ml-2 text-xs text-slate-500">{coach.mbti}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Clash Section */}
            {clashCoaches.length > 0 && (
              <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
                <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-red-400">
                  ⚡ Clashes with
                </h3>
                <div className="space-y-2">
                  {clashCoaches.map((coach) => (
                    <button
                      key={coach.slug}
                      onClick={() => setSelectedCoach(coach.slug)}
                      className="w-full rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-left text-sm font-semibold text-white transition hover:border-red-500 hover:bg-red-950/40"
                    >
                      {coach.displayName}
                      <span className="ml-2 text-xs text-slate-500">{coach.mbti}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--fm-border-strong)] bg-[var(--fm-surface-soft)] p-5 text-center">
            <p className="text-sm text-slate-400">Select a coach to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
