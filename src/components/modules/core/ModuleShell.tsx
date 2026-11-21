"use client";

import { useEffect, useMemo, useState } from "react";
import type { ModuleDefinition, ModuleInteraction, ModuleJsonValue } from "../../../types/modules";
import type { ModuleProofEventRow } from "../../../types/modules";
import { getNextModuleNumber } from "../../../lib/modules/ModuleRegistry";
import { useAutosave } from "../../../hooks/useAutosave";
import { useModuleProgress } from "../../../hooks/useModuleProgress";
import PartRenderer from "../parts/PartRenderer";
import ProgressBar from "../ui/ProgressBar";
import ModuleGate from "./ModuleGate";
import BadgeReveal from "../badges/BadgeReveal";

function createDefaultValue(interaction: ModuleInteraction): ModuleJsonValue {
  switch (interaction.type) {
    case "textarea":
      return "";
    case "card-selection":
      return "";
    case "multi-select":
      return [];
    case "ranking":
      return interaction.options.map((option) => option.id);
    case "comparison":
      return { choiceId: "", note: "" };
    case "slider":
      return Math.round((interaction.min + interaction.max) / 2);
    case "branching":
      return { branchId: "", note: "" };
    case "structured-block":
      return {};
  }
}

function getStoredValue(
  responses: Array<{ part_number: number; response: ModuleJsonValue }>,
  partNumber: number,
) {
  return responses.find((row) => row.part_number === partNumber)?.response ?? null;
}

function isStringArray(value: ModuleJsonValue | null) {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function isRecord(value: ModuleJsonValue | null): value is Record<string, ModuleJsonValue> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPartComplete(interaction: ModuleInteraction, value: ModuleJsonValue | null) {
  switch (interaction.type) {
    case "textarea":
      return typeof value === "string" && value.trim().length >= (interaction.minLength ?? 1);
    case "card-selection":
      return typeof value === "string" && value.trim().length > 0;
    case "multi-select":
      return isStringArray(value) && value.length >= (interaction.minSelected ?? 1);
    case "ranking":
      return isStringArray(value) && value.length > 0;
    case "comparison":
      return isRecord(value) && typeof value.choiceId === "string" && value.choiceId.length > 0;
    case "slider":
      return typeof value === "number" && Number.isFinite(value);
    case "branching":
      return isRecord(value) && typeof value.branchId === "string" && value.branchId.length > 0;
    case "structured-block":
      return interaction.fields.every((field) => {
        const entry = isRecord(value) ? value[field.key] : null;
        if (!field.required) {
          return true;
        }

        if (field.kind === "number") {
          return typeof entry === "number" && Number.isFinite(entry);
        }

        return typeof entry === "string" && entry.trim().length > 0;
      });
  }
}

function summarizeValue(interaction: ModuleInteraction, value: ModuleJsonValue | null) {
  switch (interaction.type) {
    case "textarea":
    case "card-selection":
      return typeof value === "string" ? value : "";
    case "multi-select":
    case "ranking":
      return Array.isArray(value) ? value.join(", ") : "";
    case "comparison":
      return isRecord(value) ? [value.choiceId, value.note].filter(Boolean).join(" | ") : "";
    case "slider":
      return typeof value === "number" ? String(value) : "";
    case "branching":
      return isRecord(value) ? [value.branchId, value.note].filter(Boolean).join(" | ") : "";
    case "structured-block":
      return isRecord(value)
        ? Object.entries(value)
            .map(([key, entry]) => `${key}:${String(entry)}`)
            .join(" | ")
        : "";
  }
}

function buildProofPayload(
  moduleDefinition: ModuleDefinition,
  partNumber: number,
  responses: Array<{ part_number: number; question_key: string; response: ModuleJsonValue }>,
  currentValue: ModuleJsonValue,
) {
  const part = moduleDefinition.parts.find((entry) => entry.partNumber === partNumber) ?? null;
  const responseMap = responses.reduce<Record<string, ModuleJsonValue>>((accumulator, row) => {
    accumulator[row.question_key] = row.response;
    return accumulator;
  }, {});

  responseMap[part?.id ?? `part-${partNumber}`] = currentValue;

  return {
    moduleNumber: moduleDefinition.moduleNumber,
    moduleId: moduleDefinition.id,
    moduleTitle: moduleDefinition.title,
    partNumber,
    partHeading: part?.heading ?? null,
    badgeKey: moduleDefinition.badgeKey,
    badgeLabel: moduleDefinition.badgeLabel,
    summary: part ? summarizeValue(part.interaction, currentValue) : "",
    responses: responseMap,
    exportTags: moduleDefinition.exportTags,
  };
}

export default function ModuleShell({
  moduleDefinition,
}: {
  moduleDefinition: ModuleDefinition;
}) {
  const {
    snapshot,
    completion,
    sequential,
    responseRows,
    badgeRows,
    proofEvents,
    saveResponse,
    saveProgress,
    saveUnlock,
    saveBadge,
    saveProofEvent,
  } = useModuleProgress(moduleDefinition);
  const sequentialState = sequential.sequentialState;

  const [activePartNumber, setActivePartNumber] = useState(
    completion.complete
      ? moduleDefinition.parts[moduleDefinition.parts.length - 1]?.partNumber ?? 1
      : completion.nextPartNumber ?? moduleDefinition.parts[0]?.partNumber ?? 1,
  );
  const activePart = moduleDefinition.parts.find((part) => part.partNumber === activePartNumber) ?? moduleDefinition.parts[0];
  const storedResponse = getStoredValue(responseRows, activePart.partNumber);
  const [draftValue, setDraftValue] = useState<ModuleJsonValue>(
    storedResponse ?? createDefaultValue(activePart.interaction),
  );
  const [dirty, setDirty] = useState(false);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const [earnedBadgeKey, setEarnedBadgeKey] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (completion.complete) {
      return;
    }

    setActivePartNumber(completion.nextPartNumber ?? moduleDefinition.parts[0]?.partNumber ?? 1);
  }, [completion.complete, completion.nextPartNumber, moduleDefinition.parts]);

  useEffect(() => {
    const currentResponse = getStoredValue(responseRows, activePart.partNumber);
    setDraftValue(currentResponse ?? createDefaultValue(activePart.interaction));
    setDirty(false);
  }, [activePart.interaction, activePart.partNumber, responseRows]);

  const autosave = useAutosave({
    value: draftValue,
    enabled: dirty && sequentialState.phase !== "locked" && !sequentialState.softRecoveryGateActive,
    delayMs: 650,
    onSave: async (value) => {
      await saveResponse(activePart.partNumber, activePart.id, value);
    },
  });

  useEffect(() => {
    if (autosave.isSaved) {
      setDirty(false);
    }
  }, [autosave.isSaved]);

  const progressPercent = useMemo(() => {
    if (!completion.totalPartCount) {
      return 0;
    }

    return Math.round((completion.completedPartCount / completion.totalPartCount) * 100);
  }, [completion.completedPartCount, completion.totalPartCount]);

  const partUnlockedMap = useMemo(() => {
    const unlocked = new Set<number>();
    moduleDefinition.parts.forEach((part, index) => {
      if (part.partNumber === 1) {
        unlocked.add(part.partNumber);
        return;
      }

      const previous = completion.partStates[index - 1];
      if (previous?.completed) {
        unlocked.add(part.partNumber);
      }
    });
    return unlocked;
  }, [completion.partStates, moduleDefinition.parts]);

  const currentResponseValid = isPartComplete(activePart.interaction, draftValue);
  const completedBadge = badgeRows.find((row) => row.badge_key === moduleDefinition.badgeKey) ?? null;
  const newestBadge = badgeRows.at(-1) ?? null;
  const latestProofEvent = proofEvents.at(0) ?? null;

  useEffect(() => {
    if (!snapshot.hydrated) {
      return;
    }

    if (sequentialState.softRecoveryGateActive) {
      setLocalError(null);
      return;
    }

    if (sequentialState.phase === "locked") {
      setLocalError(sequentialState.reason);
      return;
    }

    setLocalError(null);
  }, [sequentialState.phase, sequentialState.reason, sequentialState.softRecoveryGateActive, snapshot.hydrated]);

  const commitPart = async () => {
    if (!currentResponseValid) {
      setLocalError("Fill the current part before moving on.");
      return;
    }

    setLocalError(null);
    await saveResponse(activePart.partNumber, activePart.id, draftValue);
    const proofPayload = buildProofPayload(
      moduleDefinition,
      activePart.partNumber,
      responseRows,
      draftValue,
    );

    if (activePart.partNumber < moduleDefinition.parts.length) {
      await saveProgress(activePart.partNumber, true, false);
      setCompletionMessage("Part saved. The next lane is open.");
      setActivePartNumber(activePart.partNumber + 1);
      return;
    }

    await saveProgress(activePart.partNumber, true, true);

    const completedAt = new Date().toISOString();
    const completionEvent: ModuleProofEventRow = {
      id: `${moduleDefinition.id}:module-completed:${completedAt}`,
      user_id: snapshot.userId ?? "local-user",
      event_type: "module_completed",
      module_number: moduleDefinition.moduleNumber,
      event_payload: {
        ...proofPayload,
        completedParts: completion.completedPartCount + 1,
        completedAt,
      },
      exportable: true,
      created_at: completedAt,
    };

    await saveProofEvent(completionEvent);
    await saveBadge(moduleDefinition.badgeKey);
    await saveUnlock(moduleDefinition.moduleNumber, true);

    const nextModuleNumber = getNextModuleNumber(moduleDefinition.moduleNumber);

    if (nextModuleNumber) {
      await saveUnlock(nextModuleNumber, true);
    }

    const badgeEvent: ModuleProofEventRow = {
      id: `${moduleDefinition.id}:badge-unlocked:${completedAt}`,
      user_id: snapshot.userId ?? "local-user",
      event_type: "badge_unlocked",
      module_number: moduleDefinition.moduleNumber,
      event_payload: {
        ...proofPayload,
        badgeKey: moduleDefinition.badgeKey,
        badgeLabel: moduleDefinition.badgeLabel,
      },
      exportable: true,
      created_at: completedAt,
    };

    await saveProofEvent(badgeEvent);
    setEarnedBadgeKey(moduleDefinition.badgeKey);
    setCompletionMessage("Module complete. The badge and proof event are saved.");
    setActivePartNumber(moduleDefinition.parts[moduleDefinition.parts.length - 1]?.partNumber ?? 1);
  };

  if (sequentialState.softRecoveryGateActive) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <ModuleGate
          reason={sequentialState.reason}
          softRecoveryGateActive
          title={moduleDefinition.title}
        />
      </div>
    );
  }

  if (sequentialState.phase === "locked") {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <ModuleGate
          reason={sequentialState.reason}
          softRecoveryGateActive={false}
          title={moduleDefinition.title}
        />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-melon)]">
              Module {String(moduleDefinition.moduleNumber).padStart(2, "0")}
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--fm-cream)]">
              {moduleDefinition.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
              {moduleDefinition.subtitle}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {completion.completedPartCount}/{completion.totalPartCount} parts complete
          </div>
        </div>

        <section className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
          <ProgressBar
            label="Module progress"
            max={100}
            tone="green"
            value={progressPercent}
          />

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {moduleDefinition.parts.map((part) => {
              const partState = completion.partStates.find((entry) => entry.partNumber === part.partNumber);
              const unlocked = partUnlockedMap.has(part.partNumber);

              return (
                <button
                  aria-pressed={activePartNumber === part.partNumber}
                  className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--fm-melon)] ${
                    activePartNumber === part.partNumber
                      ? "border-[var(--fm-melon)] bg-[rgba(0,255,65,0.08)]"
                      : unlocked
                        ? "border-white/10 bg-black/30 hover:border-white/20 hover:bg-black/45"
                        : "cursor-not-allowed border-white/5 bg-black/20 opacity-45"
                  }`}
                  disabled={!unlocked}
                  key={part.id}
                  onClick={() => setActivePartNumber(part.partNumber)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                      Part {part.partNumber}
                    </p>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--fm-gold-light)]">
                      {partState?.completed ? "Complete" : unlocked ? "Open" : "Locked"}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[var(--fm-cream)]">{part.heading}</p>
                </button>
              );
            })}
          </div>
        </section>

        {localError ? (
          <section className="rounded-2xl border border-[rgba(255,77,77,0.35)] bg-[rgba(255,77,77,0.08)] p-4 text-sm leading-6 text-[var(--fm-cream)]">
            {localError}
          </section>
        ) : null}

        <section className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
                Sparky state
              </p>
              <p className="mt-3 text-lg font-semibold text-[var(--fm-cream)]">
                {activePart.heading}
              </p>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
                {moduleDefinition.summary}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {snapshot.loading ? "Saving..." : autosave.isSaved ? "Saved" : autosave.isSaving ? "Autosaving..." : "Ready"}
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-melon)]">
                Narrative block
              </p>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--fm-cream)]">
                {activePart.narrative}
              </p>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
                  Sparky reflection
                </p>
                <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
                  {activePart.sparkyReflection}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
                  Transition bridge
                </p>
                <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
                  {activePart.transitionBridge}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
                AI tool moment
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
                {activePart.aiToolMoment}
              </p>
            </div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {moduleDefinition.aiToolMoment}
            </p>
          </div>
        </section>

        <section className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
          <PartRenderer
            disabled={false}
            interaction={activePart.interaction}
            onChange={(nextValue) => {
              setDraftValue(nextValue);
              setDirty(true);
            }}
            value={draftValue}
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {currentResponseValid ? "Ready to mark complete" : activePart.completionHint}
            </div>
            <button
              className="fm-button-primary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-45"
              disabled={!currentResponseValid || autosave.isSaving}
              onClick={() => void commitPart()}
              type="button"
            >
              {activePart.partNumber === moduleDefinition.parts.length ? "Complete module" : "Save and continue"}
            </button>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
              Completion summary
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
              {completionMessage ?? moduleDefinition.badgeDescription}
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {completion.complete ? "Module complete" : "In progress"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
              Badge status
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
              {completedBadge ? moduleDefinition.badgeLabel : "Badge will unlock on module completion."}
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {newestBadge ? newestBadge.badge_key : "No badge yet"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--fm-gold-light)]">
              Proof pipeline
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--fm-cream)]">
              {latestProofEvent?.event_type === "module_completed"
                ? "The completion proof event is already on record."
                : "The completion proof event will be written when the module is finished."}
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {proofEvents.length} module events
            </p>
          </div>
        </section>

        {earnedBadgeKey ? (
          <BadgeReveal
            badgeKey={earnedBadgeKey}
            description={moduleDefinition.badgeDescription}
            label={moduleDefinition.badgeLabel}
          />
        ) : null}

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[1.6rem] border border-white/10 bg-black/25 px-5 py-4">
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {snapshot.userId ? `User ${snapshot.userId.slice(0, 8)}` : "Local draft"}
          </div>
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {autosave.isSaving ? "Autosaving draft" : autosave.isSaved ? "Draft saved" : "Draft ready"}
          </div>
        </section>
      </div>
    </main>
  );
}
