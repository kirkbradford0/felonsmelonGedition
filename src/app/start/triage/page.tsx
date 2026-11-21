"use client";

import { useRouter } from "next/navigation";
import {
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
} from "../../../lib/membrane-boundary";
import { useEffect, useMemo, useState } from "react";
import {
  FM_LANE_META,
  TRIAGE_CATEGORIES,
  TRIAGE_NEEDS_CATALOG,
  USER_OPERATING_MODES,
  buildDashboardAreaTilesFromTriage,
  derivePrimaryLaneFromTriage,
  loadInterviewPrecheckedAreas,
  loadTriageSelections,
  loadUserTreatmentSchedule,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
  saveInterviewPrecheckedAreas,
  saveTriageSelections,
  saveUserTreatmentSchedule,
  type FMLane,
  type TriageCategoryId,
  type UserOperatingMode,
} from "../../../lib/fm-master-flow";

export default function StartTriagePage() {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [interviewAreas, setInterviewAreas] = useState<TriageCategoryId[]>([
    "housing",
    "employment_income",
    "documents_id",
    "parole_probation",
  ]);
  const [expandedCategories, setExpandedCategories] = useState<TriageCategoryId[]>([
    "housing",
    "employment_income",
    "documents_id",
    "parole_probation",
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDashboardPreview, setShowDashboardPreview] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userMode, setUserMode] = useState<UserOperatingMode>("intensive_day_treatment");

  useEffect(() => {
    const savedNeeds = loadTriageSelections();
    const savedAreas = loadInterviewPrecheckedAreas();
    const savedSchedule = loadUserTreatmentSchedule();
    setUserMode(savedSchedule.userMode);
    setInterviewAreas(savedAreas);

    if (savedNeeds.length > 0) {
      setSelectedIds(savedNeeds);
    } else {
      // Pre-select the first priority need inside each Sparky-detected interview category
      const initialNeeds = TRIAGE_NEEDS_CATALOG.filter(
        (item) => savedAreas.includes(item.categoryId) && item.isTopTenPriority,
      ).map((item) => item.id);
      setSelectedIds(initialNeeds);
    }
  }, []);

  const topTenItems = useMemo(
    () => TRIAGE_NEEDS_CATALOG.filter((item) => item.isTopTenPriority),
    [],
  );

  const areaTiles = useMemo(
    () => buildDashboardAreaTilesFromTriage(selectedIds, interviewAreas),
    [selectedIds, interviewAreas],
  );

  const derivedLane: FMLane = useMemo(() => {
    if (selectedIds.length > 0) {
      return derivePrimaryLaneFromTriage(selectedIds);
    }
    if (interviewAreas.includes("employment_income")) return "employment";
    if (interviewAreas.includes("parole_probation")) return "court_prep";
    return "fresh_start";
  }, [interviewAreas, selectedIds]);

  const setupPayloadJson = useMemo(
    () =>
      JSON.stringify(
        {
          user: "FM Member",
          primaryLane: derivedLane,
          selectedNeedCount: selectedIds.length,
          areas: areaTiles.map((tile) => ({
            id: tile.categoryId,
            title: tile.title,
            source: tile.source,
            firstStep: tile.firstStep,
            checkedItems: tile.selectedNeeds,
          })),
        },
        null,
        2,
      ),
    [areaTiles, derivedLane, selectedIds.length],
  );

  function handleSelectUserMode(nextMode: UserOperatingMode) {
    setUserMode(nextMode);
    const modeDef = USER_OPERATING_MODES[nextMode];
    setInterviewAreas(modeDef.priorityCategories);
    setExpandedCategories(modeDef.priorityCategories);
    saveInterviewPrecheckedAreas(modeDef.priorityCategories);

    const currentSchedule = loadUserTreatmentSchedule();
    saveUserTreatmentSchedule({
      ...currentSchedule,
      userMode: nextMode,
      templateId: modeDef.defaultScheduleTemplate,
    });

    const modePriorityNeeds = TRIAGE_NEEDS_CATALOG.filter(
      (item) =>
        modeDef.priorityCategories.includes(item.categoryId) && item.isTopTenPriority,
    ).map((item) => item.id);
    setSelectedIds(modePriorityNeeds);
    saveTriageSelections(modePriorityNeeds);
  }

  function toggleNeed(id: string) {
    setSelectedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      saveTriageSelections(next);
      return next;
    });
  }

  function toggleInterviewArea(catId: TriageCategoryId) {
    setInterviewAreas((prev) => {
      const exists = prev.includes(catId);
      const next = exists ? prev.filter((x) => x !== catId) : [...prev, catId];
      saveInterviewPrecheckedAreas(next);
      return next;
    });
  }

  function toggleCategoryCard(catId: TriageCategoryId) {
    setExpandedCategories((prev) =>
      prev.includes(catId) ? prev.filter((x) => x !== catId) : [...prev, catId],
    );
  }

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(setupPayloadJson);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  async function handleLaunchDashboard() {
    if (submitting) return;
    setSubmitting(true);

    saveTriageSelections(selectedIds);
    saveInterviewPrecheckedAreas(interviewAreas);

    try {
      await fetch("/api/onboarding/v2/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          responses: {
            triage_selected_ids: selectedIds,
            triage_area_ids: areaTiles.map((t) => t.categoryId),
            selected_lane: derivedLane,
          },
        }),
      }).catch(() => null);
    } catch {
      // Non-blocking fallback
    }

    const updated = saveClientSessionContextPatch({
      lane: derivedLane,
      consentGranted: true,
      onboardingComplete: true,
    });

    const nextFlow = resolveNextUserFlow(updated);
    router.replace(nextFlow.route);
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  return (
    <main className="min-h-screen bg-[#0E1F17] pb-28 text-[#EEF3E2]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Top Sparky Brand & State Machine Strip */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A4636] bg-[#15291F] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="text-lg font-black tracking-tight text-white">
              <span className="text-[#FFB300]">⚡</span>Sparky
            </span>
            <span className="rounded-full bg-[#FFB300] px-3 py-0.5 text-xs font-extrabold text-[#14110F]">
              {showDashboardPreview ? "Dashboard ready" : "Interview done"}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-[#A9B8A8]">
            <span>STATE: INTAKE_TRIAGE</span>
            <span
              className="rounded border px-2 py-0.5 font-bold uppercase"
              style={{
                borderColor: `${FM_LANE_META[derivedLane].badgeColor}55`,
                color: FM_LANE_META[derivedLane].badgeColor,
              }}
            >
              LANE: {FM_LANE_META[derivedLane].title}
            </span>
          </div>
        </header>

        {!showDashboardPreview ? (
          <div className="space-y-8">
            {/* 0. User Operating Mode Selector (Dynamically Adjusts Triage Flow & Treatment Blocks) */}
            <section className="rounded-2xl border border-[#7BD08F]/40 bg-[#15291F] p-6">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#7BD08F]">
                Step 0 · Choose Your Current Operating Mode
              </p>
              <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                Are you juggling Intensive Treatment (8–11 &amp; 12–3), I.O.P., or Full-Time Work?
              </h2>
              <p className="mt-1 text-xs text-[#A9B8A8]">
                Picking a mode automatically adjusts your triage priorities below and pre-blocks your
                treatment schedule on the dashboard.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {(Object.keys(USER_OPERATING_MODES) as UserOperatingMode[]).map((modeKey) => {
                  const mode = USER_OPERATING_MODES[modeKey];
                  const active = userMode === modeKey;
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => handleSelectUserMode(modeKey)}
                      className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-[#7BD08F] bg-[#7BD08F]/15 text-white"
                          : "border-[#2A4636] bg-[#0E1F17] text-[#A9B8A8] hover:text-white"
                      }`}
                    >
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase text-[#FFB300]">
                          {mode.badge}
                        </span>
                        <span className="mt-1 block text-xs font-bold leading-snug text-white">
                          {mode.title}
                        </span>
                      </div>
                      <span className="mt-2 block font-mono text-[10px] text-[#7BD08F]">
                        {active ? "● ACTIVE TRIAGE MODE" : "Apply Mode →"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 1. Sparky Triage Pop-Up Handoff ("From your interview") */}
            <section className="rounded-2xl border border-[#2A4636] bg-[#15291F] p-6">
              <h1 className="text-2xl font-black leading-tight text-white sm:text-3xl">
                Here&apos;s what we heard from your interview
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#A9B8A8]">
                From our conversation, these are the areas we already know you need help with.
                Uncheck anything that&apos;s wrong. Then tap any of the{" "}
                <strong className="text-white">10 Reentry Categories (100 Needs)</strong> below to
                check specific items for your to-do list.
              </p>

              <div className="mt-4 rounded-xl border border-[#7BD08F]/35 bg-[#0E1F17] p-4 text-xs leading-relaxed text-[#EEF3E2]">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFB300]">
                  ⚡ Sparky Conversational Context · Open-Case &amp; Warrant-Safe Flush Policy
                </p>
                <p className="mt-1 text-[#A9B8A8]">{SPARKY_OPEN_CASE_FLUSH_DOCTRINE}</p>
              </div>

              <h2 className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#7BD08F]">
                From your interview (Pre-Checked Areas)
              </h2>
              <div className="mt-3 space-y-3">
                {TRIAGE_CATEGORIES.filter((cat) => cat.defaultPrecheckedFromInterview).map(
                  (cat) => {
                    const checked = interviewAreas.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className={`flex cursor-pointer items-start gap-4 rounded-2xl border p-4 transition ${
                          checked
                            ? "border-[#FF5C6C] bg-[#FF5C6C]/[0.09]"
                            : "border-[#2A4636] bg-[#0E1F17]/60"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInterviewArea(cat.id)}
                          className="mt-1 h-5 w-5 shrink-0 accent-[#FF5C6C]"
                        />
                        <div>
                          <div className="text-base font-bold text-white">{cat.title}</div>
                          {cat.interviewQuote && (
                            <span className="mt-1 block text-sm text-[#7BD08F]">
                              {cat.interviewQuote}
                            </span>
                          )}
                          <span className="mt-1 block text-xs text-[#A9B8A8]">
                            First step: {cat.firstStep}
                          </span>
                        </div>
                      </label>
                    );
                  },
                )}
              </div>
            </section>

            {/* 2. The Top 10 First-Out Priority Needs Quick Strip */}
            <section className="rounded-2xl border border-[#2A4636] bg-[#15291F] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FFB300]">
                    Top 10 Release Priorities
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    The 10 items that come up in almost every release
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#A9B8A8]">
                  Tap to toggle · Feeds your first-step tiles
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {topTenItems.map((item) => {
                  const isChecked = selectedIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${
                        isChecked
                          ? "border-[#7BD08F] bg-[#7BD08F]/15 text-white"
                          : "border-[#2A4636] bg-[#0E1F17] text-[#EEF3E2] hover:border-[#3d644d]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleNeed(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#7BD08F]"
                      />
                      <div>
                        <span className="font-semibold">I need help with: </span>
                        <span>{item.label}</span>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase text-[#7BD08F]">
                          {item.categoryTitle}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* 3. Canonical 10 Categories x 10 Items = 100 Reentry Needs Accordion Cards */}
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-black text-white">
                    All 10 Reentry Categories (100 Canonical Needs)
                  </h2>
                  <p className="text-xs text-[#A9B8A8]">
                    Tap any category card to open its 10 checkboxes. Only open the ones that apply
                    to you.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.currentTarget.value)}
                    placeholder="Search all 100 needs..."
                    className="rounded-xl border border-[#2A4636] bg-[#15291F] px-3.5 py-2 text-xs text-white placeholder-[#A9B8A8]/60 focus:border-[#7BD08F] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCategories(
                        expandedCategories.length === TRIAGE_CATEGORIES.length
                          ? []
                          : TRIAGE_CATEGORIES.map((c) => c.id),
                      )
                    }
                    className="shrink-0 rounded-xl border border-[#2A4636] bg-[#15291F] px-3 py-2 text-xs font-bold text-[#A9B8A8] hover:text-white"
                  >
                    {expandedCategories.length === TRIAGE_CATEGORIES.length
                      ? "Collapse All"
                      : "Expand All 10"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {TRIAGE_CATEGORIES.map((category) => {
                  const categoryItems = TRIAGE_NEEDS_CATALOG.filter(
                    (item) =>
                      item.categoryId === category.id &&
                      (!normalizedQuery ||
                        item.label.toLowerCase().includes(normalizedQuery) ||
                        category.title.toLowerCase().includes(normalizedQuery)),
                  );

                  if (normalizedQuery && categoryItems.length === 0) {
                    return null;
                  }

                  const selectedInCat = TRIAGE_NEEDS_CATALOG.filter(
                    (item) =>
                      item.categoryId === category.id && selectedIds.includes(item.id),
                  ).length;

                  const isOpen =
                    Boolean(normalizedQuery) || expandedCategories.includes(category.id);

                  return (
                    <div
                      key={category.id}
                      className={`rounded-2xl border transition ${
                        selectedInCat > 0 || interviewAreas.includes(category.id)
                          ? "border-[#7BD08F]/60 bg-[#15291F]"
                          : "border-[#2A4636] bg-[#15291F]/80"
                      }`}
                    >
                      {/* Category Card Header */}
                      <button
                        type="button"
                        onClick={() => toggleCategoryCard(category.id)}
                        className="flex w-full items-center justify-between gap-4 p-5 text-left"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold uppercase text-[#7BD08F]">
                              {category.number}. {category.title}
                            </span>
                            {interviewAreas.includes(category.id) && (
                              <span className="rounded-full bg-[#FF5C6C]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FF5C6C]">
                                From Interview
                              </span>
                            )}
                            {selectedInCat > 0 && (
                              <span className="rounded-full bg-[#7BD08F]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#7BD08F]">
                                {selectedInCat} / 10 Checked
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#A9B8A8]">
                            First step: {category.firstStep}
                          </p>
                        </div>

                        <span className="rounded-lg border border-[#2A4636] bg-[#0E1F17] px-3 py-1.5 font-mono text-xs font-bold text-[#EEF3E2]">
                          {isOpen ? "Hide 10 ↑" : "Open 10 ↓"}
                        </span>
                      </button>

                      {/* 10 Checkboxes Inside Category */}
                      {isOpen && (
                        <div className="grid grid-cols-1 gap-2.5 border-t border-[#2A4636] p-5 sm:grid-cols-2">
                          {categoryItems.map((item) => {
                            const checked = selectedIds.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${
                                  checked
                                    ? "border-[#FF5C6C] bg-[#FF5C6C]/[0.11] text-white"
                                    : "border-[#2A4636] bg-[#0E1F17] text-[#EEF3E2] hover:border-[#3d644d]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleNeed(item.id)}
                                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF5C6C]"
                                />
                                <div>
                                  <span className="text-xs text-[#A9B8A8]">
                                    I need help with:{" "}
                                  </span>
                                  <span className="font-semibold">{item.label}</span>
                                  {item.isTopTenPriority && (
                                    <span className="mt-1 inline-block rounded bg-[#FFB300]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#FFB300]">
                                      Top 10 Release Priority
                                    </span>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          /* 4. Sparky Triage Pop-Up Dashboard Preview ("One tile per area. Each starts with a single first step.") */
          <section className="space-y-6 rounded-2xl border border-[#2A4636] bg-[#15291F] p-6">
            <div>
              <h1 className="text-2xl font-black text-white sm:text-3xl">
                Your FM dashboard
              </h1>
              <p className="mt-1 text-sm text-[#A9B8A8]">
                One tile per area. Each starts with a single first step, so you never have to
                decide where to begin.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {areaTiles.map((tile) => (
                <div
                  key={tile.categoryId}
                  className="flex flex-col justify-between rounded-2xl border border-[#2A4636] bg-[#0E1F17] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{tile.title}</h3>
                      <span className="rounded-full bg-[#2A4636] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#7BD08F]">
                        {tile.source === "interview" ? "interview" : "added_by_user"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#A9B8A8]">{tile.firstStep}</p>
                    {tile.selectedNeeds.length > 0 && (
                      <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[#7BD08F]">
                        {tile.selectedNeeds.slice(0, 3).map((need) => (
                          <li key={need}>{need}</li>
                        ))}
                        {tile.selectedNeeds.length > 3 && (
                          <li>+{tile.selectedNeeds.length - 3} more selected</li>
                        )}
                      </ul>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="mb-3 h-1.5 w-full rounded-full bg-[#2A4636]">
                      <div className="h-full w-1/5 rounded-full bg-[#7BD08F]" />
                    </div>
                    <button
                      type="button"
                      onClick={handleLaunchDashboard}
                      className="w-full rounded-xl bg-[#1E7A44] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#259654]"
                    >
                      Start this step →
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Setup Data JSON Inspector (From FM Triage Pop-up.html) */}
            <div className="border-t border-[#2A4636] pt-5">
              <h2 className="text-sm font-bold text-white">Setup data for the build</h2>
              <p className="mt-0.5 text-xs text-[#A9B8A8]">
                This is what triage saves to create and personalize your dashboard tiles.
              </p>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-[#2A4636] bg-[#0A150F] p-4 font-mono text-xs text-[#A9B8A8]">
                {setupPayloadJson}
              </pre>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setShowDashboardPreview(false)}
                  className="rounded-xl bg-[#2A4636] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#EEF3E2] hover:bg-[#355a44]"
                >
                  ← Change my list
                </button>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="rounded-xl border border-[#7BD08F]/40 bg-[#7BD08F]/15 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#7BD08F] hover:bg-[#7BD08F]/25"
                >
                  {copiedJson ? "Copied ✓" : "Copy setup data"}
                </button>
                <button
                  type="button"
                  onClick={handleLaunchDashboard}
                  disabled={submitting}
                  className="rounded-xl bg-[#FF5C6C] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#14110F] hover:bg-[#ff7683] disabled:opacity-40"
                >
                  {submitting ? "Launching..." : "Launch Full FM Dashboard →"}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Fixed Bottom Action Bar (Matching FM Triage Pop-up.html) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#2A4636] bg-[#15291F] px-4 py-3.5">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="text-sm text-[#A9B8A8]">
            <strong className="text-white">{areaTiles.length}</strong>{" "}
            {areaTiles.length === 1 ? "area" : "areas"} ·{" "}
            <strong className="text-[#7BD08F]">{selectedIds.length}</strong> specific{" "}
            {selectedIds.length === 1 ? "need" : "needs"} on your list
          </div>
          <div className="flex items-center gap-2.5">
            {!showDashboardPreview && (
              <button
                type="button"
                onClick={() => {
                  setShowDashboardPreview(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={areaTiles.length === 0}
                className="rounded-xl bg-[#2A4636] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[#EEF3E2] hover:bg-[#355a44] disabled:opacity-40"
              >
                Preview Tiles ({areaTiles.length})
              </button>
            )}
            <button
              type="button"
              onClick={handleLaunchDashboard}
              disabled={areaTiles.length === 0 || submitting}
              className="rounded-xl bg-[#FF5C6C] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#14110F] transition hover:bg-[#ff7683] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Building..." : "Build my dashboard →"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
