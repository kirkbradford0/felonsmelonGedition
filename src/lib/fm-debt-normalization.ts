import type {
  FMDebtImpactArea,
  FMDebtPressureLevel,
  FMDebtRange,
  FMDebtSituationInput,
  FMDebtSituationLevel,
  FMDebtType,
  FMDebtUsagePermissions,
} from "../types/fm-financial";

export const FM_DEBT_SITUATION_LEVELS: FMDebtSituationLevel[] = [
  "none",
  "manageable",
  "regular_stress",
  "overwhelming",
  "unsure",
];

export const FM_DEBT_RANGES: FMDebtRange[] = [
  "under_1000",
  "1000_5000",
  "5000_10000",
  "10000_25000",
  "25000_plus",
  "prefer_not_to_say",
];

export const FM_DEBT_TYPES: FMDebtType[] = [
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

export const FM_DEBT_PRESSURE_LEVELS: FMDebtPressureLevel[] = [
  "low",
  "medium",
  "high",
  "severe",
];

export const FM_DEBT_IMPACT_AREAS: FMDebtImpactArea[] = [
  "housing",
  "transportation",
  "employment",
  "family",
  "credit_applications",
  "daily_bills",
  "stress_peace_of_mind",
  "other",
];

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeOptionalText(value: unknown, maxLength = 1200) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    })
    .join("")
    .replace(/\s+\n/g, "\n")
    .trim();

  if (!normalized) {
    return null;
  }

  return normalized.slice(0, maxLength);
}

function requireEnum<Value extends string>(
  value: unknown,
  allowed: readonly Value[],
  label: string,
) {
  if (typeof value === "string" && allowed.includes(value as Value)) {
    return value as Value;
  }

  throw new Error(`${label} is invalid.`);
}

function normalizeStringArray<Value extends string>(
  value: unknown,
  allowed: readonly Value[],
  label: string,
) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be a list.`);
  }

  const unique = new Set<Value>();

  value.forEach((item) => {
    if (typeof item !== "string" || !allowed.includes(item as Value)) {
      throw new Error(`${label} contains an invalid value.`);
    }

    unique.add(item as Value);
  });

  return Array.from(unique);
}

export function normalizeDebtPermissions(value: unknown): FMDebtUsagePermissions {
  if (!isRecord(value)) {
    throw new Error("Usage permissions are required.");
  }

  const privatePlanningOnly = value.privatePlanningOnly === true;
  const permissions: FMDebtUsagePermissions = privatePlanningOnly
    ? {
        useInPlan: true,
        useInNarrative: false,
        useInProof: false,
        privatePlanningOnly: true,
      }
    : {
        useInPlan: value.useInPlan === true,
        useInNarrative: value.useInNarrative === true,
        useInProof: value.useInProof === true,
        privatePlanningOnly: false,
      };

  if (
    !permissions.useInPlan &&
    !permissions.useInNarrative &&
    !permissions.useInProof &&
    !permissions.privatePlanningOnly
  ) {
    throw new Error("Choose at least one place FM can use this information.");
  }

  return permissions;
}

export function normalizeDebtSituationInput(value: unknown): FMDebtSituationInput {
  if (!isRecord(value)) {
    throw new Error("Debt profile data is required.");
  }

  const situationLevel = requireEnum(
    value.situationLevel,
    FM_DEBT_SITUATION_LEVELS,
    "Debt situation",
  );
  const debtRange = requireEnum(value.debtRange, FM_DEBT_RANGES, "Debt range");
  const debtTypes = normalizeStringArray(
    value.debtTypes,
    FM_DEBT_TYPES,
    "Debt types",
  );
  const monthlyPressure = requireEnum(
    value.monthlyPressure,
    FM_DEBT_PRESSURE_LEVELS,
    "Monthly pressure",
  );
  const impactAreas = normalizeStringArray(
    value.impactAreas,
    FM_DEBT_IMPACT_AREAS,
    "Impact areas",
  );
  const debtTypeOtherText = normalizeOptionalText(value.debtTypeOtherText, 160);
  const impactAreaOtherText = normalizeOptionalText(value.impactAreaOtherText, 160);

  if (situationLevel !== "none" && debtTypes.length === 0) {
    throw new Error("Choose at least one debt type, or choose no current debt.");
  }

  if (situationLevel !== "none" && impactAreas.length === 0) {
    throw new Error("Choose at least one impact area.");
  }

  if (debtTypes.includes("other") && !debtTypeOtherText) {
    throw new Error("Add a short note for the other debt type.");
  }

  if (impactAreas.includes("other") && !impactAreaOtherText) {
    throw new Error("Add a short note for the other impact area.");
  }

  return {
    situationLevel,
    debtRange,
    debtTypes,
    debtTypeOtherText: debtTypes.includes("other") ? debtTypeOtherText : null,
    monthlyPressure,
    impactAreas,
    impactAreaOtherText: impactAreas.includes("other") ? impactAreaOtherText : null,
    hardestPart: normalizeOptionalText(value.hardestPart),
    storyContext: normalizeOptionalText(value.storyContext),
    currentEffort: normalizeOptionalText(value.currentEffort),
    progress90Days: normalizeOptionalText(value.progress90Days),
    permissions: normalizeDebtPermissions(value.permissions),
  };
}
