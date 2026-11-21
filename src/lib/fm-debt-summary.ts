import {
  canUseDebtInNarrative,
  canUseDebtInPlan,
  canUseDebtInProof,
} from "./fm-debt-permissions";
import type {
  FMDebtContextForOutputs,
  FMDebtImpactArea,
  FMDebtPressureLevel,
  FMDebtRange,
  FMDebtSituationLevel,
  FMDebtSituationRecord,
  FMDebtType,
} from "../types/fm-financial";

export const FM_DEBT_SITUATION_LABELS: Record<FMDebtSituationLevel, string> = {
  none: "No current debt",
  manageable: "Manageable debt",
  regular_stress: "Regular stress",
  overwhelming: "Heavy or overwhelming",
  unsure: "Not sure yet",
};

export const FM_DEBT_RANGE_LABELS: Record<FMDebtRange, string> = {
  under_1000: "Under $1,000",
  "1000_5000": "$1,000-$5,000",
  "5000_10000": "$5,000-$10,000",
  "10000_25000": "$10,000-$25,000",
  "25000_plus": "$25,000+",
  prefer_not_to_say: "Prefer not to say",
};

export const FM_DEBT_TYPE_LABELS: Record<FMDebtType, string> = {
  credit_cards: "Credit cards",
  medical: "Medical",
  court_fines_fees: "Court fines / fees",
  child_support: "Child support",
  car_loan: "Car loan",
  personal_loans: "Personal loans",
  collections: "Collections",
  housing_utilities: "Housing / utilities",
  other: "Other",
};

export const FM_DEBT_PRESSURE_LABELS: Record<FMDebtPressureLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  severe: "Severe",
};

export const FM_DEBT_IMPACT_LABELS: Record<FMDebtImpactArea, string> = {
  housing: "Housing",
  transportation: "Transportation",
  employment: "Employment",
  family: "Family",
  credit_applications: "Credit / applications",
  daily_bills: "Daily bills",
  stress_peace_of_mind: "Stress / peace of mind",
  other: "Other",
};

function listLabels<Value extends string>(
  values: Value[],
  labels: Record<Value, string>,
  otherText?: string | null,
) {
  return values.map((value) =>
    value === "other" && otherText ? `Other: ${otherText}` : labels[value],
  );
}

export function getDebtSummaryRows(record: FMDebtSituationRecord) {
  return [
    {
      label: "Situation",
      value: FM_DEBT_SITUATION_LABELS[record.situationLevel],
    },
    {
      label: "Range",
      value: FM_DEBT_RANGE_LABELS[record.debtRange],
    },
    {
      label: "Pressure",
      value: FM_DEBT_PRESSURE_LABELS[record.monthlyPressure],
    },
    {
      label: "Impact",
      value:
        listLabels(record.impactAreas, FM_DEBT_IMPACT_LABELS, record.impactAreaOtherText).join(", ") ||
        "Not added",
    },
  ];
}

export function getDebtPermissionSummary(record: FMDebtSituationRecord) {
  if (record.permissions.privatePlanningOnly) {
    return "Private planning only";
  }

  const labels = [
    record.permissions.useInPlan ? "Plan" : null,
    record.permissions.useInNarrative ? "Narrative" : null,
    record.permissions.useInProof ? "Proof" : null,
  ].filter(Boolean);

  return labels.length ? labels.join(", ") : "Not enabled";
}

export function buildDebtPressurePhrase(record: FMDebtSituationRecord) {
  const pressure = FM_DEBT_PRESSURE_LABELS[record.monthlyPressure].toLowerCase();
  const impacts = listLabels(record.impactAreas, FM_DEBT_IMPACT_LABELS, record.impactAreaOtherText)
    .slice(0, 4)
    .join(", ");

  if (record.situationLevel === "none") {
    return "The user has identified no current debt pressure.";
  }

  return `The user has identified ${pressure} debt-related pressure${
    impacts ? ` affecting ${impacts.toLowerCase()}` : ""
  }.`;
}

export function buildDebtContextForOutputs(
  record: FMDebtSituationRecord | null | undefined,
): FMDebtContextForOutputs {
  if (!record) {
    return {
      planningSummary: null,
      narrativeSummary: null,
      proofSummary: null,
    };
  }

  return {
    planningSummary: canUseDebtInPlan(record)
      ? "The user has identified financial pressure and debt as part of their current stability picture. This may be affecting flexibility around housing, transportation, work, and stress."
      : null,
    narrativeSummary: canUseDebtInNarrative(record)
      ? "The user has chosen to include debt pressure as part of their story context, showing that current financial strain is part of the environment they are actively working to improve."
      : null,
    proofSummary: canUseDebtInProof(record)
      ? "User documented debt-related pressure, identified its main impact areas, and added financial context to support structured planning and progress tracking."
      : null,
  };
}
