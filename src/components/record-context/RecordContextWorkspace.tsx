"use client";

import Link from "next/link";
import GenerationSourceNotice from "../fm/GenerationSourceNotice";
import PlanFeatureCallout from "../fm/PlanFeatureCallout";
import RecordContextPrintShell from "./RecordContextPrintShell";
import {
  canAccessFMNarrativeType,
  getDefaultNarrativeSelection,
  getFMNarrativeTypeOptions,
} from "../../lib/fm-narrative-engine";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../lib/fmkb-subscription";
import {
  canCustomizeNarrativeAudience,
  getAllowedNarrativeExportTypes,
} from "../../lib/fm-plan-features";
import {
  assembleRecordContextFromFm,
  buildRecordContextVersion,
  getAudienceLabel,
  getDefaultRecordContextData,
  getExportLabel,
  getRecordContextCompletion,
  getRecordContextPublicLabel,
  getRecordContextStepOrder,
  getTonePresetLabel,
  loadRecordContextData,
  markRecordContextIntroduced,
  markRecordContextMaybeLater,
  saveRecordContextData,
} from "../../lib/record-context-storage";
import {
  flushNarrativeDraftSave,
  loadOrRestoreNarrativeDraft,
  queueNarrativeDraftSave,
  subscribeNarrativeSync,
  type NarrativeSyncState,
} from "../../lib/member-workflows/narrative-sync";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
  RecordContextStepId,
  RecordContextVersion,
} from "../../types/record-context";
import type { FMNarrativeType } from "../../types/fm-narrative-engine";
import { useEffect, useEffectEvent, useMemo, useState } from "react";

const STEP_LABELS: Record<RecordContextStepId, string> = {
  "what-happened": "1. What happened",
  "what-was-going-on": "2. What was going on then",
  accountability: "3. Accountability",
  "what-changed": "4. What changed",
  "what-is-true-now": "5. What is true now",
  "proof-and-export": "6. Proof + export readiness",
};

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

const EXPORT_TYPES: NarrativeExportType[] = [
  "print-letter",
  "email-ready",
  "text-only",
  "packet-addendum",
  "one-page-summary",
  "pdf-ready",
];

const WHY_THIS_MATTERS = [
  "A background check rarely tells your full story. This module helps you explain what happened without sounding evasive, defensive, or vague.",
  "It gives you a reusable master narrative you can adapt for employers, landlords, programs, support staff, or your own reflection.",
  "Proof handles progress. Record Context handles explanation. Together they become a complete packet built around accountability, stability, and evidence.",
];

type RecordContextWorkspaceProps = {
  initialShowPrompt?: boolean;
};

function NarrativeSyncBadge({ state }: { state: NarrativeSyncState }) {
  if (state.state === "idle") {
    return null;
  }

  if (state.state === "saving") {
    return (
      <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/70">
        Saving to your account…
      </p>
    );
  }

  if (state.state === "saved") {
    return (
      <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-100">
        Saved to your account
        {state.at ? ` · ${new Date(state.at).toLocaleTimeString()}` : ""}
      </p>
    );
  }

  if (state.state === "offline") {
    return (
      <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#e8c96d]/30 bg-[#e8c96d]/10 px-3 py-1 text-xs font-semibold text-[#f2e0a8]">
        Saved on this device only — sign in to sync.
      </p>
    );
  }

  return (
    <p className="mt-3 inline-flex flex-wrap items-center gap-3 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-100">
      Save failed: {state.message}
      <button
        className="rounded-full border border-rose-200/40 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]"
        onClick={() => void flushNarrativeDraftSave()}
        type="button"
      >
        Retry
      </button>
    </p>
  );
}


function renderInput(
  label: string,
  value: string,
  onChange: (value: string) => void,
  placeholder: string,
  multiline = true,
) {
  const className =
    "mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-[#00ff41]";

  return (
    <label className="block">
      <span className="text-sm font-semibold text-white">{label}</span>
      {multiline ? (
        <textarea
          className={className}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          rows={4}
          value={value}
        />
      ) : (
        <input
          className={className}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          value={value}
        />
      )}
    </label>
  );
}

function getExportBadgeTone(exportType: NarrativeExportType) {
  switch (exportType) {
    case "one-page-summary":
      return "bg-[#fff4eb] text-[#8a6f24]";
    case "packet-addendum":
      return "bg-[#eef6ff] text-[#1d4ed8]";
    case "email-ready":
      return "bg-[#eefbf3] text-[#166534]";
    case "text-only":
      return "bg-[#f3f4f6] text-[#374151]";
    case "pdf-ready":
      return "bg-[#f5f3ff] text-[#6d28d9]";
    case "print-letter":
    default:
      return "bg-[#f5eadc] text-[#8a6f24]";
  }
}

function getStepDescription(step: RecordContextStepId) {
  switch (step) {
    case "what-happened":
      return "Keep this direct and accurate. Enough context to orient the reader, not a blow-by-blow confession.";
    case "what-was-going-on":
      return "Name the life context honestly without using it as an excuse.";
    case "accountability":
      return "Show responsibility, impact awareness, and what you own.";
    case "what-changed":
      return "Call out the turning point and the concrete behavior changes since then.";
    case "what-is-true-now":
      return "Focus on current stability, support, structure, and the reality of today.";
    case "proof-and-export":
      return "List the proof that backs up your narrative and set your default tone for exports.";
    default:
      return "";
  }
}

function getStepFields(
  step: RecordContextStepId,
  data: RecordContextData,
  updateField: (field: keyof RecordContextData, value: string | string[]) => void,
) {
  switch (step) {
    case "what-happened":
      return (
        <div className="grid gap-4">
          {renderInput(
            "What happened",
            data.incidentSummary,
            (value) => updateField("incidentSummary", value),
            "Write a short, honest summary of the incident or conviction.",
          )}
          <div className="grid gap-4 md:grid-cols-3">
            {renderInput(
              "When was this",
              data.offenseTimeframe,
              (value) => updateField("offenseTimeframe", value),
              "2018 to 2019 / during my early 20s",
              false,
            )}
            {renderInput(
              "Age then",
              data.ageThen,
              (value) => updateField("ageThen", value),
              "24",
              false,
            )}
            {renderInput(
              "Age now",
              data.ageNow,
              (value) => updateField("ageNow", value),
              "31",
              false,
            )}
          </div>
        </div>
      );
    case "what-was-going-on":
      return (
        <div className="grid gap-4">
          {renderInput(
            "What was going on then",
            data.lifeContextThen,
            (value) => updateField("lifeContextThen", value),
            "Share the life context, instability, pressure, addiction, immaturity, or mindset that was present at that time.",
          )}
        </div>
      );
    case "accountability":
      return (
        <div className="grid gap-4">
          {renderInput(
            "What responsibility do you take",
            data.accountabilityStatement,
            (value) => updateField("accountabilityStatement", value),
            "Be direct about what you own and the impact of your choices.",
          )}
          {renderInput(
            "What lessons were learned",
            data.lessonsLearned,
            (value) => updateField("lessonsLearned", value),
            "Explain what you understand now that you did not understand then.",
          )}
        </div>
      );
    case "what-changed":
      return (
        <div className="grid gap-4">
          {renderInput(
            "Turning point",
            data.turningPoint,
            (value) => updateField("turningPoint", value),
            "What shifted your direction or forced you to deal with reality differently?",
          )}
          {renderInput(
            "What changed",
            data.whatChanged,
            (value) => updateField("whatChanged", value),
            "Name the habits, choices, routines, or relationships that are genuinely different now.",
          )}
        </div>
      );
    case "what-is-true-now":
      return (
        <div className="grid gap-4">
          {renderInput(
            "What is true now",
            data.currentStability,
            (value) => updateField("currentStability", value),
            "Describe current stability: work, sobriety, structure, housing, parenting, school, treatment, or consistency.",
          )}
          {renderInput(
            "Support system",
            data.supportSystem,
            (value) => updateField("supportSystem", value),
            "Who or what helps you stay stable and accountable today?",
          )}
          {renderInput(
            "Inward reflection",
            data.inwardReflection,
            (value) => updateField("inwardReflection", value),
            "Optional: what truth do you want to keep in front of yourself when this gets hard?",
          )}
        </div>
      );
    case "proof-and-export":
      return (
        <div className="grid gap-4">
          {renderInput(
            "Proof items",
            data.proofItems.join("\n"),
            (value) =>
              updateField(
                "proofItems",
                value
                  .split("\n")
                  .map((item) => item.trim())
                  .filter(Boolean),
              ),
            "One proof item per line: job history, program completion, support letter, check-ins, proof tasks, stable housing, treatment, resume, etc.",
          )}
          {renderInput(
            "Future commitment",
            data.futureCommitment,
            (value) => updateField("futureCommitment", value),
            "What are you committed to continuing from here?",
          )}
          {renderInput(
            "Audience notes",
            data.audienceNotes,
            (value) => updateField("audienceNotes", value),
            "Optional notes about a specific employer, landlord, board, or review setting.",
          )}
          {renderInput(
            "Export notes",
            data.exportNotes,
            (value) => updateField("exportNotes", value),
            "Optional notes you want included when exporting or attaching this to a packet.",
          )}
        </div>
      );
    default:
      return null;
  }
}

export default function RecordContextWorkspace({
  initialShowPrompt = true,
}: RecordContextWorkspaceProps) {
  const [loaded, setLoaded] = useState(false);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [data, setData] = useState<RecordContextData>(getDefaultRecordContextData());
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [showWhy, setShowWhy] = useState(false);
  const [narrativeType, setNarrativeType] = useState<FMNarrativeType>("general");
  const [direction, setDirection] = useState<NarrativeDirection>("outward-facing");
  const [audience, setAudience] = useState<NarrativeAudience>("employer");
  const [exportType, setExportType] = useState<NarrativeExportType>("print-letter");
  const [generatedVersion, setGeneratedVersion] = useState<RecordContextVersion | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [autoFocusPrint, setAutoFocusPrint] = useState(false);
  const [syncState, setSyncState] = useState<NarrativeSyncState>({ state: "idle" });

  const getNarrativeTypeLabel = (value?: FMNarrativeType) =>
    (value ?? "general").replaceAll("_", " ");

  useEffect(() => {
    let active = true;
    let next = loadRecordContextData();

    if (!next.updatedAt) {
      next = assembleRecordContextFromFm(next);
    }

    next = markRecordContextIntroduced(next);
    const localDraft = next;
    setData(localDraft);
    const completion = getRecordContextCompletion(localDraft);
    setActiveStepIndex(Math.min(completion.completed, getRecordContextStepOrder().length - 1));
    void fetchUserPlan().then(setPlanStatus);
    setLoaded(true);

    // Server-backed restore: if the account has a newer saved draft, it wins.
    // Otherwise push the local draft up so a return visit on another device works.
    void loadOrRestoreNarrativeDraft().then((result) => {
      if (!active || !result.restored) {
        return;
      }

      if (result.serverIsNewer) {
        setData(result.data);
        const restoredCompletion = getRecordContextCompletion(result.data);
        setActiveStepIndex(
          Math.min(restoredCompletion.completed, getRecordContextStepOrder().length - 1),
        );
        return;
      }

      queueNarrativeDraftSave(localDraft);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribeNarrativeSync(setSyncState);
  }, []);

  const completion = useMemo(() => getRecordContextCompletion(data), [data]);
  const steps = useMemo(() => getRecordContextStepOrder(), []);
  const narrativeTypeOptions = useMemo(() => getFMNarrativeTypeOptions(), []);
  const allowedExportTypes = useMemo(
    () => getAllowedNarrativeExportTypes(planStatus),
    [planStatus],
  );
  const audienceCustomizationEnabled = useMemo(
    () => canCustomizeNarrativeAudience(planStatus),
    [planStatus],
  );
  const activeStep = steps[activeStepIndex];

  const updateField = (field: keyof RecordContextData, value: string | string[]) => {
    const next = saveRecordContextData({
      ...data,
      [field]: value,
    });
    setData(next);
    queueNarrativeDraftSave(next);
  };

  const handleUseFmData = () => {
    const next = assembleRecordContextFromFm(data);
    setData(next);
  };

  const handleMaybeLater = () => {
    const next = markRecordContextMaybeLater(data);
    setData(next);
  };

  const handleGenerate = (
    nextNarrativeType = narrativeType,
    nextDirection = direction,
    nextAudience = audience,
    nextExportType = exportType,
  ) => {
    if (!canAccessFMNarrativeType(nextNarrativeType, planStatus)) {
      return;
    }

    const resolvedAudience =
      nextDirection === "inward-facing" ? "inward-facing" : nextAudience;
    const version = buildRecordContextVersion(data, {
      narrativeType: nextNarrativeType,
      direction: nextDirection,
      audience:
        nextDirection === "outward-facing" && !audienceCustomizationEnabled
          ? getDefaultNarrativeSelection(nextNarrativeType).audience
          : resolvedAudience,
      exportType: allowedExportTypes.includes(nextExportType)
        ? nextExportType
        : allowedExportTypes[0],
      tone: data.preferredTone,
    });

    setNarrativeType(nextNarrativeType);
    setDirection(nextDirection);
    setAudience(resolvedAudience);
    setExportType(nextExportType);
    setGeneratedVersion(version);
    setAutoFocusPrint(nextExportType === "pdf-ready" || nextExportType === "print-letter");
  };

  const syncGeneratedVersion = useEffectEvent(() => {
    handleGenerate(narrativeType, direction, audience, exportType);
  });

  const handleCopy = async () => {
    if (!generatedVersion || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(generatedVersion.content);
    setCopyStatus("Copied.");
    window.setTimeout(() => setCopyStatus(""), 1800);
  };

  const handleDownload = () => {
    if (!generatedVersion || typeof window === "undefined") {
      return;
    }

    const slug = getRecordContextPublicLabel(generatedVersion.audience)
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
    setCopyStatus("Downloaded.");
    window.setTimeout(() => setCopyStatus(""), 1800);
  };

  useEffect(() => {
    if (completion.isComplete) {
      syncGeneratedVersion();
    }
  }, [audience, completion.isComplete, direction, exportType, narrativeType]);

  useEffect(() => {
    if (!allowedExportTypes.includes(exportType)) {
      setExportType(allowedExportTypes[0]);
    }
  }, [allowedExportTypes, exportType]);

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
  };

  if (!loaded) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
        Loading your narrative workspace...
      </div>
    );
  }

  return (
    <RecordContextPrintShell
      autoFocusPrint={autoFocusPrint}
      updatedAt={data.updatedAt}
      version={generatedVersion}
    >
      <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
              Narrative Workspace
            </p>
            <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
              Build the explanation layer
            </h1>
            <p className="mt-4 text-base leading-7 text-white/70">
              This module turns the record into a usable explanation. It stays grounded in accountability, chronology, what changed, and what can now be trusted.
            </p>
            <NarrativeSyncBadge state={syncState} />
          </div>
          <div className="rounded-[1.5rem] border border-[#00ff41]/20 bg-[#111318] p-5 text-sm text-white/75">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
              Progress
            </p>
            <p className="mt-3 text-3xl font-black text-white">
              {completion.completed}/{completion.total}
            </p>
            <p className="mt-2">
              {completion.isComplete
                ? "Module complete and ready for audience versions."
                : `${completion.completed} of 6 complete. Keep going and we will assemble the full narrative.`}
            </p>
          </div>
        </div>

        {initialShowPrompt && !completion.isComplete ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="rounded-2xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
              onClick={() => setActiveStepIndex(Math.max(activeStepIndex, 0))}
              type="button"
            >
              Yes, let&apos;s do it
            </button>
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white"
              href="/dashboard"
              onClick={handleMaybeLater}
            >
              Maybe later
            </Link>
            <button
              className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white"
              onClick={() => setShowWhy((value) => !value)}
              type="button"
            >
              Why this matters
            </button>
          </div>
        ) : null}

        {showWhy ? (
          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
              Why this matters
            </p>
            <div className="mt-3 space-y-3 text-sm leading-7 text-white/75">
              {WHY_THIS_MATTERS.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
            Guided 6-Step Capture
          </p>
          <div className="mt-5 space-y-3">
            {steps.map((step, index) => {
              const isActive = index === activeStepIndex;
              const complete = data.completedSteps[step];

              return (
                <button
                  key={step}
                  className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                    isActive
                      ? "border-[#00ff41] bg-[#181c22] text-white"
                      : complete
                        ? "border-white/10 bg-black/40 text-white"
                        : "border-white/10 bg-black/20 text-white/70"
                  }`}
                  onClick={() => setActiveStepIndex(index)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{STEP_LABELS[step]}</p>
                    <span className="text-xs uppercase tracking-[0.2em] text-white/50">
                      {complete ? "Complete" : isActive ? "In progress" : "Open"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-black/40 p-5 text-sm leading-7 text-white/70">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
              Module relationship
            </p>
            <p className="mt-3">
              Proof is progress-focused. My Record Deep Dive is explanation-focused. Add proof and a support packet, and you have a complete packet instead of a vague story.
            </p>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
                {STEP_LABELS[activeStep]}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
                {getStepDescription(activeStep)}
              </p>
            </div>
            <button
              className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-white"
              onClick={handleUseFmData}
              type="button"
            >
              Use My FM Data
            </button>
          </div>

          <div className="mt-6">{getStepFields(activeStep, data, updateField)}</div>

          {activeStep === "proof-and-export" ? (
            <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-sm font-semibold text-white">Default tone preset</p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {TONE_OPTIONS.map((tone) => {
                  const selected = data.preferredTone === tone;
                  return (
                    <button
                      key={tone}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-[#00ff41] bg-[#181c22] text-white"
                          : "border-white/10 bg-black/20 text-white/75"
                      }`}
                      onClick={() => updateField("preferredTone", tone)}
                      type="button"
                    >
                      {getTonePresetLabel(tone)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex((value) => Math.max(value - 1, 0))}
              type="button"
            >
              Back
            </button>
            <button
              className="rounded-2xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
              onClick={() =>
                setActiveStepIndex((value) => Math.min(value + 1, steps.length - 1))
              }
              type="button"
            >
              {activeStepIndex === steps.length - 1 ? "Finish Module" : "Save and continue"}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
              Narrative Center
            </p>
            <h2 className="mt-3 text-2xl font-black text-white">
              {completion.isComplete
                ? "Your master narrative is ready to adapt."
                : "Finish the module to unlock audience-ready versions."}
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-white/65">
              Engine-first generation uses your saved narrative blocks, audience mapping, tone presets, and proof insertion logic. No repeated expensive AI loop required.
            </p>
            <p className="mt-3 inline-flex rounded-full border border-[#00ff41]/20 bg-[#111318] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8c96d]">
              FM narrative engine
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
              disabled={!completion.isComplete}
              onClick={() => handleGenerate(narrativeType, "inward-facing", "inward-facing", exportType)}
              type="button"
            >
              Inward Version
            </button>
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
              disabled={!completion.isComplete}
              onClick={() => handleGenerate(narrativeType, "outward-facing", audience, exportType)}
              type="button"
            >
              Outward Version
            </button>
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
              disabled={!completion.isComplete}
              onClick={() => handleGenerate(narrativeType, direction, audience, exportType)}
              type="button"
            >
              Generate for Audience
            </button>
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:text-white/35"
              disabled={!completion.isComplete}
              onClick={() => window.print()}
              type="button"
            >
              Export
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[1.5rem] border border-white/10 bg-black/30 p-5">
            <p className="text-sm font-semibold text-white">Version controls</p>
            <div className="mt-4 space-y-4">
              <div>
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                  Narrative type
                </span>
                <div className="mt-3 grid gap-2">
                  {narrativeTypeOptions.map((option) => {
                    const selected = narrativeType === option.id;
                    const locked = !canAccessFMNarrativeType(option.id, planStatus);

                    return (
                      <button
                        key={option.id}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                          selected
                            ? "border-[#00ff41] bg-[#181c22] text-white"
                            : "border-white/10 bg-black/20 text-white/75"
                        } ${locked ? "opacity-60" : ""}`}
                        disabled={locked}
                        onClick={() => handleNarrativeTypeChange(option.id)}
                        type="button"
                      >
                        <span className="text-sm font-semibold">{option.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                  Branch
                </span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) =>
                    setDirection(event.currentTarget.value as NarrativeDirection)
                  }
                  value={direction}
                >
                  <option value="inward-facing">Inward Facing</option>
                  <option value="outward-facing">Outward Facing</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                  Audience
                </span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  disabled={direction === "inward-facing" || !audienceCustomizationEnabled}
                  onChange={(event) =>
                    setAudience(event.currentTarget.value as NarrativeAudience)
                  }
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
              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                  Export type
                </span>
                <select
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  onChange={(event) =>
                    setExportType(event.currentTarget.value as NarrativeExportType)
                  }
                  value={exportType}
                >
                  {EXPORT_TYPES.map((option) => (
                    <option
                      key={option}
                      value={option}
                    >
                      {getExportLabel(option)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              className="mt-5 w-full rounded-2xl bg-[#00ff41] px-5 py-4 font-semibold text-black disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
              disabled={!completion.isComplete || !canAccessFMNarrativeType(narrativeType, planStatus)}
              onClick={() => handleGenerate(narrativeType, direction, audience, exportType)}
              type="button"
            >
              {canAccessFMNarrativeType(narrativeType, planStatus)
                ? "Generate Version"
                : "Pro required"}
            </button>
          </div>

          <div className="rounded-[1.5rem] border border-white/10 bg-[#f7f2ea] p-6 text-black">
            {generatedVersion ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
                      {generatedVersion.title}
                    </p>
                    <p className="mt-2 text-sm text-black/60">
                      {getTonePresetLabel(generatedVersion.tone)} | {getExportLabel(generatedVersion.exportType)}
                    </p>
                    <p className="mt-2 text-sm text-black/60">
                      {getNarrativeTypeLabel(generatedVersion.narrativeType ?? narrativeType)} | {generatedVersion.generationMode ?? generatedVersion.narrativeMetadata?.generationMode ?? "audience-adapted"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white"
                      onClick={handleCopy}
                      type="button"
                    >
                      Copy text
                    </button>
                    <button
                      className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold text-black"
                      onClick={handleDownload}
                      type="button"
                    >
                      Download .txt
                    </button>
                    <Link
                      className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold text-black"
                      href="/support-packet/preview"
                    >
                      Open packet
                    </Link>
                    <Link
                      className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold text-black"
                      href="/proof"
                    >
                      Open proof
                    </Link>
                    <Link
                      className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold text-black"
                      href="/pro/defense-letter"
                    >
                      Defense letter
                    </Link>
                  </div>
                </div>

                <GenerationSourceNotice
                  compact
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
                      <p className="mt-2 text-sm leading-7 text-black/80">
                        {section.body}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${getExportBadgeTone(generatedVersion.exportType)}`}
                  >
                    {getExportLabel(generatedVersion.exportType)}
                  </span>
                  <span className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
                    {generatedVersion.direction === "inward-facing"
                      ? "Inward Facing"
                      : getAudienceLabel(generatedVersion.audience)}
                  </span>
                </div>

                <div className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45">
                    Proof highlights
                  </p>
                  <div className="mt-3 space-y-2 text-sm leading-6 text-black/75">
                    {generatedVersion.proofHighlights.map((item) => (
                      <p key={item}>{item}</p>
                    ))}
                  </div>
                </div>

                {generatedVersion.guardrails.length ? (
                  <div className="rounded-[1.25rem] border border-[#8a6f24]/15 bg-[#fff4eb] p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6f24]">
                      Safety guardrails
                    </p>
                    <div className="mt-3 space-y-2 text-sm leading-6 text-black/75">
                      {generatedVersion.guardrails.map((item) => (
                        <p key={item}>{item}</p>
                      ))}
                    </div>
                  </div>
                ) : null}

                {copyStatus ? <p className="text-sm text-black/55">{copyStatus}</p> : null}
              </div>
            ) : (
              <div className="flex min-h-72 items-center justify-center text-center text-sm leading-7 text-black/60">
                {completion.isComplete
                  ? "Choose a branch, audience, and export type, then generate a version."
                  : "Finish all 6 steps to unlock the generated narrative center."}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4 text-sm text-white/70">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
              Proof
            </p>
            <p className="mt-2">
              Progress-focused. Therapeutic / support-oriented. &ldquo;Look how much I&apos;ve done.&rdquo;
            </p>
          </div>
          <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4 text-sm text-white/70">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
              Record Context Review
            </p>
            <p className="mt-2">
              Explanation-focused. Direct about the record. Built around accountability and what changed.
            </p>
          </div>
          <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4 text-sm text-white/70">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
              Complete packet
            </p>
            <p className="mt-2">
              Proof + Record Deep Dive + evidence = a stronger, fairer, more usable packet.
            </p>
          </div>
        </div>

        <p className="mt-5 text-xs uppercase tracking-[0.18em] text-white/40">
          Public-facing labels avoid &ldquo;criminal record&rdquo; unless needed. Current export label:{" "}
          {getRecordContextPublicLabel(direction === "inward-facing" ? "inward-facing" : audience)}
        </p>
      </section>
      </div>
    </RecordContextPrintShell>
  );
}
