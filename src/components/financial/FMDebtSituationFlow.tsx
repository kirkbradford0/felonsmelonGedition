"use client";

import { useMemo, useState } from "react";
import { saveDebtProfile, updateDebtProfile } from "../../lib/fm-debt-api";
import {
  FM_DEBT_IMPACT_LABELS,
  FM_DEBT_PRESSURE_LABELS,
  FM_DEBT_RANGE_LABELS,
  FM_DEBT_SITUATION_LABELS,
  FM_DEBT_TYPE_LABELS,
} from "../../lib/fm-debt-summary";
import type {
  FMDebtImpactArea,
  FMDebtPressureLevel,
  FMDebtRange,
  FMDebtSituationInput,
  FMDebtSituationLevel,
  FMDebtSituationRecord,
  FMDebtType,
} from "../../types/fm-financial";

type FMDebtSituationFlowProps = {
  initialRecord?: FMDebtSituationRecord | null;
  onCancel: () => void;
  onSaved: (record: FMDebtSituationRecord) => void;
};

const SITUATION_OPTIONS: FMDebtSituationLevel[] = [
  "none",
  "manageable",
  "regular_stress",
  "overwhelming",
  "unsure",
];

const RANGE_OPTIONS: FMDebtRange[] = [
  "under_1000",
  "1000_5000",
  "5000_10000",
  "10000_25000",
  "25000_plus",
  "prefer_not_to_say",
];

const TYPE_OPTIONS: FMDebtType[] = [
  "credit_cards",
  "medical",
  "court_fines_fees",
  "child_support",
  "car_loan",
  "personal_loans",
  "collections",
  "housing_utilities",
  "other",
];

const PRESSURE_OPTIONS: FMDebtPressureLevel[] = ["low", "medium", "high", "severe"];

const IMPACT_OPTIONS: FMDebtImpactArea[] = [
  "housing",
  "transportation",
  "employment",
  "family",
  "credit_applications",
  "daily_bills",
  "stress_peace_of_mind",
  "other",
];

const STEP_TITLES = [
  "Debt situation",
  "Debt range",
  "Debt types",
  "Monthly pressure",
  "Real-life impact",
  "Hardest part",
  "Story context",
  "Current effort",
  "Near-term progress",
  "FM usage",
];

function createInitialInput(record?: FMDebtSituationRecord | null): FMDebtSituationInput {
  if (record) {
    return {
      situationLevel: record.situationLevel,
      debtRange: record.debtRange,
      debtTypes: record.debtTypes,
      debtTypeOtherText: record.debtTypeOtherText,
      monthlyPressure: record.monthlyPressure,
      impactAreas: record.impactAreas,
      impactAreaOtherText: record.impactAreaOtherText,
      hardestPart: record.hardestPart,
      storyContext: record.storyContext,
      currentEffort: record.currentEffort,
      progress90Days: record.progress90Days,
      permissions: record.permissions,
    };
  }

  return {
    situationLevel: "unsure",
    debtRange: "prefer_not_to_say",
    debtTypes: [],
    debtTypeOtherText: null,
    monthlyPressure: "medium",
    impactAreas: [],
    impactAreaOtherText: null,
    hardestPart: null,
    storyContext: null,
    currentEffort: null,
    progress90Days: null,
    permissions: {
      useInPlan: true,
      useInNarrative: false,
      useInProof: false,
      privatePlanningOnly: false,
    },
  };
}

function toggleArrayValue<Value extends string>(values: Value[], value: Value) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export default function FMDebtSituationFlow({
  initialRecord,
  onCancel,
  onSaved,
}: FMDebtSituationFlowProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState<FMDebtSituationInput>(() =>
    createInitialInput(initialRecord),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const isNoDebt = input.situationLevel === "none";
  const progress = useMemo(
    () => Math.round(((stepIndex + 1) / STEP_TITLES.length) * 100),
    [stepIndex],
  );

  const updateInput = (patch: Partial<FMDebtSituationInput>) => {
    setInput((current) => ({ ...current, ...patch }));
    setError("");
  };

  const validateStep = (targetStep = stepIndex) => {
    if (targetStep === 2 && !isNoDebt && input.debtTypes.length === 0) {
      return "Choose at least one debt type.";
    }

    if (targetStep === 2 && input.debtTypes.includes("other") && !input.debtTypeOtherText?.trim()) {
      return "Add a short note for the other debt type.";
    }

    if (targetStep === 4 && !isNoDebt && input.impactAreas.length === 0) {
      return "Choose at least one impact area.";
    }

    if (targetStep === 4 && input.impactAreas.includes("other") && !input.impactAreaOtherText?.trim()) {
      return "Add a short note for the other impact area.";
    }

    if (targetStep === 9) {
      const permissions = input.permissions;
      const hasUsage =
        permissions.useInPlan ||
        permissions.useInNarrative ||
        permissions.useInProof ||
        permissions.privatePlanningOnly;

      if (!hasUsage) {
        return "Choose at least one place FM can use this information.";
      }
    }

    return "";
  };

  const handleNext = () => {
    const validation = validateStep();

    if (validation) {
      setError(validation);
      return;
    }

    setStepIndex((current) => Math.min(current + 1, STEP_TITLES.length - 1));
  };

  const handleBack = () => {
    setError("");
    setStepIndex((current) => Math.max(current - 1, 0));
  };

  const handleSubmit = async () => {
    const validation = validateStep(9);

    if (validation) {
      setError(validation);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const savedRecord = initialRecord
        ? await updateDebtProfile(input)
        : await saveDebtProfile(input);

      if (!savedRecord) {
        throw new Error("Debt profile was not returned.");
      }

      setSaved(true);
      onSaved(savedRecord);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to save debt profile.");
    } finally {
      setSaving(false);
    }
  };

  const setPrivatePlanningOnly = (checked: boolean) => {
    setInput((current) => ({
      ...current,
      permissions: checked
        ? {
            useInPlan: true,
            useInNarrative: false,
            useInProof: false,
            privatePlanningOnly: true,
          }
        : {
            ...current.permissions,
            privatePlanningOnly: false,
          },
    }));
    setError("");
  };

  const togglePermission = (key: "useInPlan" | "useInNarrative" | "useInProof") => {
    setInput((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [key]: !current.permissions[key],
        privatePlanningOnly: false,
      },
    }));
    setError("");
  };

  const renderSingleChoice = <Value extends string>(
    values: Value[],
    selected: Value,
    labels: Record<Value, string>,
    onSelect: (value: Value) => void,
  ) => (
    <div className="grid gap-2">
      {values.map((value) => (
        <button
          aria-pressed={selected === value}
          className={`rounded-md border px-4 py-3 text-left text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#e8c96d] ${
            selected === value
              ? "border-[#00ff41] bg-[#111318] text-white"
              : "border-white/10 bg-black/35 text-white/70 hover:border-white/25"
          }`}
          key={value}
          onClick={() => onSelect(value)}
          type="button"
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );

  const renderMultiChoice = <Value extends string>(
    values: Value[],
    selected: Value[],
    labels: Record<Value, string>,
    onToggle: (value: Value) => void,
  ) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {values.map((value) => (
        <button
          aria-pressed={selected.includes(value)}
          className={`rounded-md border px-4 py-3 text-left text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#e8c96d] ${
            selected.includes(value)
              ? "border-[#00ff41] bg-[#111318] text-white"
              : "border-white/10 bg-black/35 text-white/70 hover:border-white/25"
          }`}
          key={value}
          onClick={() => onToggle(value)}
          type="button"
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );

  const renderTextarea = (
    label: string,
    value: string | null | undefined,
    onChange: (value: string) => void,
    placeholder: string,
  ) => (
    <label className="block">
      <span className="text-sm font-semibold text-white">{label}</span>
      <textarea
        className="mt-2 min-h-32 w-full resize-y rounded-md border border-white/10 bg-black px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-white/30 focus:border-[#00ff41] focus:ring-2 focus:ring-[#e8c96d]"
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        value={value ?? ""}
      />
    </label>
  );

  const renderStep = () => {
    switch (stepIndex) {
      case 0:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              Which of these best describes your debt situation right now?
            </h3>
            <div className="mt-4">
              {renderSingleChoice(
                SITUATION_OPTIONS,
                input.situationLevel,
                FM_DEBT_SITUATION_LABELS,
                (situationLevel) => updateInput({ situationLevel }),
              )}
            </div>
          </>
        );
      case 1:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              About how much debt are you carrying?
            </h3>
            <div className="mt-4">
              {renderSingleChoice(RANGE_OPTIONS, input.debtRange, FM_DEBT_RANGE_LABELS, (debtRange) =>
                updateInput({ debtRange }),
              )}
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              What kind of debt is affecting you right now?
            </h3>
            <p className="mt-2 text-sm leading-6 text-white/60">
              Choose all that apply. If you selected no current debt, you can leave this blank.
            </p>
            <div className="mt-4">
              {renderMultiChoice(TYPE_OPTIONS, input.debtTypes, FM_DEBT_TYPE_LABELS, (value) =>
                updateInput({ debtTypes: toggleArrayValue(input.debtTypes, value) }),
              )}
            </div>
            {input.debtTypes.includes("other") ? (
              <label className="mt-4 block">
                <span className="text-sm font-semibold text-white">Other debt type</span>
                <input
                  className="mt-2 w-full rounded-md border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => updateInput({ debtTypeOtherText: event.currentTarget.value })}
                  value={input.debtTypeOtherText ?? ""}
                />
              </label>
            ) : null}
          </>
        );
      case 3:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              How much pressure does this create each month?
            </h3>
            <div className="mt-4">
              {renderSingleChoice(
                PRESSURE_OPTIONS,
                input.monthlyPressure,
                FM_DEBT_PRESSURE_LABELS,
                (monthlyPressure) => updateInput({ monthlyPressure }),
              )}
            </div>
          </>
        );
      case 4:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              What does this affect most right now?
            </h3>
            <p className="mt-2 text-sm leading-6 text-white/60">
              Choose all that apply. If debt is not affecting life right now, you can leave this blank.
            </p>
            <div className="mt-4">
              {renderMultiChoice(IMPACT_OPTIONS, input.impactAreas, FM_DEBT_IMPACT_LABELS, (value) =>
                updateInput({ impactAreas: toggleArrayValue(input.impactAreas, value) }),
              )}
            </div>
            {input.impactAreas.includes("other") ? (
              <label className="mt-4 block">
                <span className="text-sm font-semibold text-white">Other impact area</span>
                <input
                  className="mt-2 w-full rounded-md border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => updateInput({ impactAreaOtherText: event.currentTarget.value })}
                  value={input.impactAreaOtherText ?? ""}
                />
              </label>
            ) : null}
          </>
        );
      case 5:
        return renderTextarea(
          "What is the hardest part of your debt situation right now?",
          input.hardestPart,
          (hardestPart) => updateInput({ hardestPart }),
          "Say it plainly. You can keep it vague.",
        );
      case 6:
        return renderTextarea(
          "What should people understand about how this debt happened?",
          input.storyContext,
          (storyContext) => updateInput({ storyContext }),
          "Only share what you want FM to remember privately.",
        );
      case 7:
        return renderTextarea(
          "What are you doing now to improve it?",
          input.currentEffort,
          (currentEffort) => updateInput({ currentEffort }),
          "Payment plan, calls, budgeting, looking for work, staying current, or anything else.",
        );
      case 8:
        return renderTextarea(
          "What would progress look like over the next 30-90 days?",
          input.progress90Days,
          (progress90Days) => updateInput({ progress90Days }),
          "Name a realistic sign that things are moving in the right direction.",
        );
      default:
        return (
          <>
            <h3 className="text-xl font-black text-white">
              Where should Felon's Melon use this information?
            </h3>
            <div className="mt-4 grid gap-3">
              {[
                ["useInPlan", "Use in my plan"],
                ["useInNarrative", "Use in my narrative"],
                ["useInProof", "Use in my proof"],
              ].map(([key, label]) => (
                <label
                  className="flex items-start gap-3 rounded-md border border-white/10 bg-black/35 p-4 text-sm text-white/75"
                  key={key}
                >
                  <input
                    checked={input.permissions[key as "useInPlan" | "useInNarrative" | "useInProof"]}
                    className="mt-1 h-4 w-4 accent-[#00ff41]"
                    onChange={() => togglePermission(key as "useInPlan" | "useInNarrative" | "useInProof")}
                    type="checkbox"
                  />
                  <span>{label}</span>
                </label>
              ))}
              <label className="flex items-start gap-3 rounded-md border border-[#00ff41]/25 bg-[#111318] p-4 text-sm text-white/80">
                <input
                  checked={input.permissions.privatePlanningOnly}
                  className="mt-1 h-4 w-4 accent-[#00ff41]"
                  onChange={(event) => setPrivatePlanningOnly(event.currentTarget.checked)}
                  type="checkbox"
                />
                <span>Keep private for planning only</span>
              </label>
            </div>
          </>
        );
    }
  };

  if (saved) {
    return (
      <div className="rounded-lg border border-[#22c55e]/25 bg-[#052e16]/40 p-5">
        <p className="text-xl font-black text-white">Debt situation added</p>
        <p className="mt-2 text-sm leading-6 text-white/70">
          You can update this any time.
        </p>
        <button
          className="mt-4 rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white"
          onClick={onCancel}
          type="button"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <section className="rounded-lg border border-white/10 bg-[#080808] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
            Step {stepIndex + 1} of {STEP_TITLES.length}
          </p>
          <h2 className="mt-2 text-2xl font-black text-white">{STEP_TITLES[stepIndex]}</h2>
        </div>
        <button
          className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white/65 transition hover:border-white/25 hover:text-white"
          onClick={onCancel}
          type="button"
        >
          Close
        </button>
      </div>

      <div className="mt-4 h-2 rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[#00ff41]"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-6">{renderStep()}</div>

      {error ? (
        <p className="mt-4 rounded-md border border-red-400/25 bg-red-950/35 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          className="rounded-md border border-white/10 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:text-white/30"
          disabled={stepIndex === 0 || saving}
          onClick={handleBack}
          type="button"
        >
          Back
        </button>
        {stepIndex < STEP_TITLES.length - 1 ? (
          <button
            className="rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black"
            onClick={handleNext}
            type="button"
          >
            Next
          </button>
        ) : (
          <button
            className="rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/40"
            disabled={saving}
            onClick={handleSubmit}
            type="button"
          >
            {saving ? "Saving..." : "Save debt situation"}
          </button>
        )}
      </div>
    </section>
  );
}
