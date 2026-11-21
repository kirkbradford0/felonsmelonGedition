"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import GenerationSourceNotice from "../fm/GenerationSourceNotice";
import PlanFeatureCallout from "../fm/PlanFeatureCallout";
import {
  canAccessFMNarrativeType,
  getDefaultNarrativeSelection,
  getFMNarrativeTypeOptions,
} from "../../lib/fm-narrative-engine";
import {
  canCustomizeNarrativeAudience,
  canUseExpandedDateRanges,
  getAllowedNarrativeExportTypes,
} from "../../lib/fm-plan-features";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../lib/fmkb-subscription";
import {
  buildRecordContextVersion,
  getAudienceLabel,
  getExportLabel,
  getRecordContextCompletion,
  getTonePresetLabel,
  loadRecordContextData,
  loadRecordContextVersions,
  saveRecordContextGeneratedVersion,
} from "../../lib/record-context-storage";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
  RecordContextVersion,
} from "../../types/record-context";
import type { FMNarrativeType } from "../../types/fm-narrative-engine";
import { listNarratives } from "../../lib/member-workflows/api-client";
import {
  loadOrRestoreNarrativeDraft,
  openNarrativeDraft,
  saveFinishedNarrative,
  setNarrativeShared,
} from "../../lib/member-workflows/narrative-sync";
import type { NarrativeSummary } from "../../types/member-workflows";

const NARRATIVE_PRIVACY_COPY =
  "Your narrative is private by default. Nothing is shared unless you turn sharing on yourself. A narrative is your own account; we cannot promise it will change a legal proceeding or an employment decision.";

type NarrativeDateRangeMode = "all-records" | "last-90-days" | "custom";

const TONE_OPTIONS: NarrativeTonePreset[] = [
  "professional-concise",
  "human-heartfelt",
  "firm-accountable",
  "housing-safe",
  "employer-safe",
  "legal-formal",
  "plainspoken",
];

const OUTWARD_AUDIENCES: Exclude<NarrativeAudience, "inward-facing">[] = [
  "employer",
  "landlord",
  "school-training",
  "licensing-board",
  "caseworker",
  "attorney",
  "general-review",
];

const DATE_RANGE_OPTIONS: Array<{ id: NarrativeDateRangeMode; label: string }> = [
  { id: "all-records", label: "All records" },
  { id: "last-90-days", label: "Last 90 days" },
  { id: "custom", label: "Custom range" },
];

function getDateRangeLabel(
  mode: NarrativeDateRangeMode,
  startDate: string,
  endDate: string,
) {
  if (mode === "last-90-days") {
    return "Last 90 days";
  }

  if (mode === "custom" && startDate && endDate) {
    return `${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}`;
  }

  return "All records";
}

export default function NarrativeWorkspacePage() {
  const [recordContext, setRecordContext] = useState<RecordContextData>(() =>
    loadRecordContextData(),
  );
  const completion = useMemo(() => getRecordContextCompletion(recordContext), [recordContext]);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [versions, setVersions] = useState<RecordContextVersion[]>([]);
  const [selectedSavedVersionId, setSelectedSavedVersionId] = useState<string | null>(null);
  const [narrativeType, setNarrativeType] =
    useState<FMNarrativeType>("general");
  const [direction, setDirection] = useState<NarrativeDirection>("outward-facing");
  const [audience, setAudience] = useState<NarrativeAudience>("employer");
  const [exportType, setExportType] = useState<NarrativeExportType>("one-page-summary");
  const [tone, setTone] = useState<NarrativeTonePreset>(recordContext.preferredTone);
  const [dateRangeMode, setDateRangeMode] =
    useState<NarrativeDateRangeMode>("all-records");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [accountDrafts, setAccountDrafts] = useState<NarrativeSummary[]>([]);
  const [activeNarrativeId, setActiveNarrativeId] = useState<string | null>(null);
  const [shareEnabled, setShareEnabled] = useState(false);

  useEffect(() => {
    const defaults = getDefaultNarrativeSelection("general");
    setDirection(defaults.direction);
    setAudience(defaults.audience);
    setExportType(defaults.exportType);
    void fetchUserPlan().then(setPlanStatus);
    setVersions(loadRecordContextVersions());

    let active = true;

    void listNarratives().then((listed) => {
      if (active && listed.ok) {
        setAccountDrafts(listed.data.narratives);
      }
    });

    void loadOrRestoreNarrativeDraft().then((result) => {
      if (!active || !result.restored) {
        return;
      }

      setActiveNarrativeId(result.narrative.id);
      setShareEnabled(result.narrative.isShared);

      if (result.serverIsNewer) {
        setRecordContext(result.data);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const refreshAccountDrafts = async () => {
    const listed = await listNarratives();

    if (listed.ok) {
      setAccountDrafts(listed.data.narratives);
    }
  };

  const handleOpenAccountDraft = async (id: string) => {
    const opened = await openNarrativeDraft(id);

    if (!opened.restored) {
      setSaveStatus("Could not open that draft. Check your connection and try again.");
      return;
    }

    setRecordContext(opened.data);
    setActiveNarrativeId(opened.narrative.id);
    setShareEnabled(opened.narrative.isShared);
    setSaveStatus("Draft loaded from your account.");
  };

  const allowedExportTypes = useMemo(
    () => getAllowedNarrativeExportTypes(planStatus),
    [planStatus],
  );
  const audienceCustomizationEnabled = useMemo(
    () => canCustomizeNarrativeAudience(planStatus),
    [planStatus],
  );
  const expandedDateRangeEnabled = useMemo(
    () => canUseExpandedDateRanges(planStatus),
    [planStatus],
  );
  const narrativeTypeOptions = useMemo(() => getFMNarrativeTypeOptions(), []);
  const selectedSavedVersion = useMemo(
    () => versions.find((version) => version.id === selectedSavedVersionId) ?? null,
    [selectedSavedVersionId, versions],
  );

  const generatedVersion = useMemo<RecordContextVersion | null>(() => {
    if (!completion.isComplete || !canAccessFMNarrativeType(narrativeType, planStatus)) {
      return null;
    }

    const resolvedAudience =
      direction === "inward-facing"
        ? "inward-facing"
        : audienceCustomizationEnabled
          ? audience
          : getDefaultNarrativeSelection(narrativeType).audience;
    const resolvedExportType = allowedExportTypes.includes(exportType)
      ? exportType
      : allowedExportTypes[0];

    return {
      ...buildRecordContextVersion(recordContext, {
        narrativeType,
        direction,
        audience: resolvedAudience,
        exportType: resolvedExportType,
        tone,
      }),
      dateRangeLabel: getDateRangeLabel(dateRangeMode, startDate, endDate),
    };
  }, [
    allowedExportTypes,
    audience,
    audienceCustomizationEnabled,
    completion.isComplete,
    dateRangeMode,
    direction,
    endDate,
    exportType,
    narrativeType,
    planStatus,
    recordContext,
    startDate,
    tone,
  ]);

  useEffect(() => {
    if (!allowedExportTypes.includes(exportType)) {
      setExportType(allowedExportTypes[0]);
    }
  }, [allowedExportTypes, exportType]);

  useEffect(() => {
    if (!expandedDateRangeEnabled && dateRangeMode !== "all-records") {
      setDateRangeMode("all-records");
    }
  }, [dateRangeMode, expandedDateRangeEnabled]);

  const handleNarrativeTypeChange = (nextType: FMNarrativeType) => {
    if (!canAccessFMNarrativeType(nextType, planStatus)) {
      return;
    }

    const defaults = getDefaultNarrativeSelection(nextType);
    setNarrativeType(nextType);
    setDirection(defaults.direction);
    setAudience(defaults.audience);
    setExportType(
      allowedExportTypes.includes(defaults.exportType)
        ? defaults.exportType
        : allowedExportTypes[0],
    );
    setTone(defaults.tone);
  };

  const handleSaveVersion = async () => {
    if (!generatedVersion) {
      return;
    }

    const saved = saveRecordContextGeneratedVersion(generatedVersion);
    const nextVersions = loadRecordContextVersions();
    setVersions(nextVersions);
    setSelectedSavedVersionId(saved.id ?? null);
    setSaveStatus("Saved on this device. Saving to your account…");

    const finished = await saveFinishedNarrative({
      generatedText: generatedVersion.content,
      title: generatedVersion.title,
      share: shareEnabled,
    });

    if (!finished.ok) {
      setSaveStatus(`Saved on this device. Account save failed: ${finished.error}`);
      return;
    }

    setActiveNarrativeId(finished.id);
    setSaveStatus(
      shareEnabled
        ? "Saved to your account. Sharing is on because you turned it on."
        : "Saved to your account. Your narrative stays private.",
    );
    void refreshAccountDrafts();
  };

  const handleToggleShare = async () => {
    if (!activeNarrativeId) {
      setSaveStatus("Save the version to your account first, then you can control sharing.");
      return;
    }

    const nextValue = !shareEnabled;
    const result = await setNarrativeShared(activeNarrativeId, nextValue);

    if (!result.ok) {
      setSaveStatus(`Could not change sharing: ${result.error}`);
      return;
    }

    setShareEnabled(nextValue);
    setSaveStatus(
      nextValue
        ? "Sharing is on. You chose to share this narrative."
        : "Sharing is off. Your narrative is private.",
    );
  };

  const handleCopyVersion = async () => {
    if (!generatedVersion || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(generatedVersion.content);
    setSaveStatus("Copied.");
  };

  const handleDownloadVersion = () => {
    if (!generatedVersion || typeof window === "undefined") {
      return;
    }

    const slug = (generatedVersion.title || "narrative")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([generatedVersion.content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slug || "narrative"}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    setSaveStatus("Downloaded.");
  };

  const handleRefreshPreview = () => {
    setSaveStatus("Preview refreshed.");
    window.setTimeout(() => setSaveStatus(""), 1200);
  };

  const refineToMoreFormal = () => {
    setTone("legal-formal");
  };

  const refineToMoreWarm = () => {
    setTone("human-heartfelt");
  };

  const refineToMoreTight = () => {
    setTone("professional-concise");
    setExportType("one-page-summary");
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.16),_transparent_30%),linear-gradient(180deg,_#090909_0%,_#050505_100%)] px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="rounded-[2rem] border border-white/10 bg-[#0d0d0d]/95 p-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-4xl">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#e8c96d]">
                Narrative Workspace
              </p>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
                Generate, compare, and save narrative versions.
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-8 text-white/68">
                This is where the same proof-backed record turns into different outward-facing
                or inward-facing narratives without confusion. The output stays readable,
                accountable, and transparent about its source.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Plan: {planStatus.toUpperCase()}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Narrative module: {completion.isComplete ? "Ready" : "Incomplete"}
                </span>
                <Link
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 transition hover:border-white/30"
                  href="/record-context"
                >
                  Edit source context
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
                Your account drafts
              </p>
              <h2 className="mt-3 text-2xl font-black text-white">
                Leave and come back without losing it.
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/60">{NARRATIVE_PRIVACY_COPY}</p>
            </div>
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => void refreshAccountDrafts()}
              type="button"
            >
              Refresh
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {accountDrafts.length ? (
              accountDrafts.map((draft) => (
                <button
                  className={`rounded-2xl border p-4 text-left transition ${
                    activeNarrativeId === draft.id
                      ? "border-[#00ff41] bg-[#181c22] text-white"
                      : "border-white/10 bg-black/35 text-white/75"
                  }`}
                  key={draft.id}
                  onClick={() => void handleOpenAccountDraft(draft.id)}
                  type="button"
                >
                  <p className="text-sm font-semibold text-white">{draft.title}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-white/45">
                    {draft.status} · rev {draft.currentRevision}
                  </p>
                  <p className="mt-2 text-xs text-white/50">
                    Updated {new Date(draft.updatedAt).toLocaleString()}
                  </p>
                  <p
                    className={`mt-2 text-xs font-semibold ${
                      draft.isShared ? "text-[#e8c96d]" : "text-white/40"
                    }`}
                  >
                    {draft.isShared ? "Shared by you" : "Private"}
                  </p>
                </button>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-black/35 p-4 text-sm text-white/60">
                No account drafts yet. Fill in the record context fields and they autosave
                here once you are signed in.
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]">
          <div className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
            <p className="text-sm font-semibold text-white">Narrative controls</p>
            <div className="mt-5 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-white/45">Narrative type</p>
                <div className="mt-3 grid gap-3">
                  {narrativeTypeOptions.map((option) => {
                    const selected = narrativeType === option.id;
                    const locked = !canAccessFMNarrativeType(option.id, planStatus);

                    return (
                      <button
                        className={`rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-[#00ff41] bg-[#181c22] text-white"
                            : "border-white/10 bg-black/30 text-white/80"
                        } ${locked ? "opacity-60" : ""}`}
                        disabled={locked}
                        key={option.id}
                        onClick={() => handleNarrativeTypeChange(option.id)}
                        type="button"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold">{option.label}</p>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-white/60">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {planStatus !== "pro" ? (
                  <div className="mt-3">
                    <PlanFeatureCallout compact feature="multiple-narrative-variants" />
                  </div>
                ) : null}
              </div>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">Audience</span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  disabled={direction === "inward-facing" || !audienceCustomizationEnabled}
                  onChange={(event) => setAudience(event.currentTarget.value as NarrativeAudience)}
                  value={direction === "inward-facing" ? "inward-facing" : audience}
                >
                  <option value="inward-facing">Inward Facing</option>
                  {OUTWARD_AUDIENCES.map((option) => (
                    <option key={option} value={option}>
                      {getAudienceLabel(option)}
                    </option>
                  ))}
                </select>
              </label>
              {!audienceCustomizationEnabled && direction === "outward-facing" ? (
                <PlanFeatureCallout compact feature="advanced-audience-targeting" />
              ) : null}

              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">Direction</span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) => setDirection(event.currentTarget.value as NarrativeDirection)}
                  value={direction}
                >
                  <option value="outward-facing">Outward facing</option>
                  <option value="inward-facing">Inward facing</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">Date range</span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) =>
                    setDateRangeMode(event.currentTarget.value as NarrativeDateRangeMode)
                  }
                  value={dateRangeMode}
                >
                  {DATE_RANGE_OPTIONS.map((option) => (
                    <option
                      disabled={!expandedDateRangeEnabled && option.id !== "all-records"}
                      key={option.id}
                      value={option.id}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {!expandedDateRangeEnabled ? (
                <PlanFeatureCallout compact feature="expanded-date-ranges" />
              ) : null}

              {dateRangeMode === "custom" && expandedDateRangeEnabled ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs uppercase tracking-[0.18em] text-white/45">Start</span>
                    <input
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                      onChange={(event) => setStartDate(event.currentTarget.value)}
                      type="date"
                      value={startDate}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs uppercase tracking-[0.18em] text-white/45">End</span>
                    <input
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                      onChange={(event) => setEndDate(event.currentTarget.value)}
                      type="date"
                      value={endDate}
                    />
                  </label>
                </div>
              ) : null}

              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">Style control</span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) => setTone(event.currentTarget.value as NarrativeTonePreset)}
                  value={tone}
                >
                  {TONE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {getTonePresetLabel(option)}
                    </option>
                  ))}
                </select>
              </label>
              {planStatus !== "pro" ? (
                <PlanFeatureCallout compact feature="narrative-polish-controls" />
              ) : null}

              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">Export style</span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) =>
                    setExportType(event.currentTarget.value as NarrativeExportType)
                  }
                  value={exportType}
                >
                  {allowedExportTypes.map((option) => (
                    <option key={option} value={option}>
                      {getExportLabel(option)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                  onClick={refineToMoreFormal}
                  type="button"
                >
                  More formal
                </button>
                <button
                  className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                  onClick={refineToMoreWarm}
                  type="button"
                >
                  More human
                </button>
                <button
                  className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                  onClick={refineToMoreTight}
                  type="button"
                >
                  Tighter
                </button>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  className="rounded-2xl bg-[#00ff41] px-5 py-3 font-semibold text-black disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
                  disabled={!completion.isComplete}
                  onClick={handleRefreshPreview}
                  type="button"
                >
                  Regenerate
                </button>
                <button
                  className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
                  disabled={!generatedVersion}
                  onClick={handleSaveVersion}
                  type="button"
                >
                  Save version
                </button>
              </div>
              {saveStatus ? <p className="text-sm text-white/55">{saveStatus}</p> : null}
              <p className="text-xs leading-6 text-white/45">{NARRATIVE_PRIVACY_COPY}</p>
            </div>
          </div>

          <div className="space-y-6">
            <section className="rounded-[1.9rem] border border-white/10 bg-[#f7f2ea] p-6 text-black">
              {generatedVersion ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
                        Current Preview
                      </p>
                      <h2 className="mt-3 text-3xl font-black">{generatedVersion.title}</h2>
                      <p className="mt-2 text-sm text-black/60">
                        {(generatedVersion.narrativeType ?? narrativeType).replaceAll("_", " ")} |{" "}
                        {getTonePresetLabel(generatedVersion.tone)}
                      </p>
                      <p className="mt-2 text-sm text-black/55">
                        {generatedVersion.metadata.label}: {generatedVersion.metadata.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
                        {generatedVersion.direction === "inward-facing"
                          ? "Inward Facing"
                          : getAudienceLabel(generatedVersion.audience)}
                      </span>
                      <span className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
                        {generatedVersion.dateRangeLabel ?? getDateRangeLabel(dateRangeMode, startDate, endDate)}
                      </span>
                      <button
                        className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${
                          shareEnabled
                            ? "bg-[#e8c96d]/25 text-black"
                            : "bg-black/[0.05] text-black/60"
                        }`}
                        onClick={() => void handleToggleShare()}
                        type="button"
                      >
                        {shareEnabled ? "Shared · turn off" : "Private · share"}
                      </button>
                      <button
                        className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black/60"
                        onClick={() => void handleCopyVersion()}
                        type="button"
                      >
                        Copy
                      </button>
                      <button
                        className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black/60"
                        onClick={handleDownloadVersion}
                        type="button"
                      >
                        Download .txt
                      </button>
                    </div>
                  </div>

                  <GenerationSourceNotice
                    metadata={generatedVersion.metadata}
                    title="Source transparency"
                    tone="light"
                  />

                  <div className="space-y-4">
                    {generatedVersion.sections.map((section) => (
                      <div key={section.heading}>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6f24]">
                          {section.heading}
                        </p>
                        <p className="mt-2 text-sm leading-7 text-black/80">{section.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex min-h-72 items-center justify-center text-center text-sm leading-7 text-black/60">
                  {completion.isComplete
                    ? "Pick a narrative type and controls to generate a preview."
                    : "Finish Record Context first to unlock the narrative workspace."}
                </div>
              )}
            </section>

            <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
                    Saved Versions
                  </p>
                  <h2 className="mt-3 text-2xl font-black text-white">
                    Compare without confusion
                  </h2>
                </div>
                <Link
                  className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                  href="/record-context"
                >
                  Edit source
                </Link>
              </div>

              <div className="mt-6 grid gap-4 xl:grid-cols-[0.78fr_1.22fr]">
                <div className="space-y-3">
                  {versions.length ? (
                    versions.map((version) => (
                      <button
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          selectedSavedVersionId === version.id
                            ? "border-[#00ff41] bg-[#181c22] text-white"
                            : "border-white/10 bg-black/35 text-white/75"
                        }`}
                        key={version.id}
                        onClick={() => setSelectedSavedVersionId(version.id ?? null)}
                        type="button"
                      >
                        <p className="text-sm font-semibold">{version.title}</p>
                        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-white/45">
                          {(version.narrativeType ?? "general").replaceAll("_", " ")}
                        </p>
                        <p className="mt-2 text-sm text-white/55">
                          {version.createdAt
                            ? new Date(version.createdAt).toLocaleString()
                            : "Saved version"}
                        </p>
                      </button>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-4 text-sm text-white/60">
                      No saved versions yet. Generate and save one to compare later.
                    </div>
                  )}
                </div>

                <div className="rounded-[1.5rem] border border-white/10 bg-black/35 p-5">
                  {selectedSavedVersion ? (
                    <div className="space-y-4">
                      <div className="border-b border-white/10 pb-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
                          Comparison preview
                        </p>
                        <h3 className="mt-3 text-xl font-black text-white">
                          {selectedSavedVersion.title}
                        </h3>
                      </div>
                      <GenerationSourceNotice
                        compact
                        metadata={selectedSavedVersion.metadata}
                        title="Saved version source"
                        tone="dark"
                      />
                      {selectedSavedVersion.sections.map((section) => (
                        <div key={section.heading}>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
                            {section.heading}
                          </p>
                          <p className="mt-2 text-sm leading-7 text-white/75">{section.body}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-60 items-center justify-center text-center text-sm leading-7 text-white/60">
                      Select a saved version to compare it against your current preview.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
