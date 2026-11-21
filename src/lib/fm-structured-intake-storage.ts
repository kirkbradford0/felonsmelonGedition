import { mapIntakeToInferenceInput } from "./fm-intake-normalization";
import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";
import type { FMInferenceInput } from "../types/fm-inference-input";
import type { FMInferenceResult } from "../types/fm-inference";
import type { FMStructuredIntake } from "../types/fm-structured-intake";

export const FM_STRUCTURED_INTAKE_STORAGE_KEY = "fm-structured-intake";
export const FM_INFERENCE_INPUT_STORAGE_KEY = "fm-inference-input";
export const FM_INFERENCE_RESULT_STORAGE_KEY = "fm-inference-result";

export function createEmptyStructuredIntake(): FMStructuredIntake {
  return {
    mainGoal: "",
    whyNow: "",
    biggestCurrentPressure: "",
    progressIn30Days: "",
    housingStatus: "",
    employmentStatus: "",
    transportationStatus: "",
    legalStatus: "",
    supportLevel: "",
    dailyStructureLevel: "",
    recentActionsTaken: [],
    responsibilitiesManaged: [],
    commitmentsKept: [],
    obligationsAttended: [],
    measurableImprovements: [],
    documentsAvailable: [],
    verificationSources: [],
    recentChanges: "",
    doingDifferently: "",
    patternsToBreak: [],
    patternsToBuild: [],
    misunderstoodContext: "",
    desiredUnderstanding: "",
    currentPride: "",
    futureDirection: "",
    shortPersonalStatement: "",
    primaryAudience: "personal_record",
    desiredTone: "honest_direct",
    urgencyLevel: "medium",
    emphasisPreference: "both",
    signalCapture: {
      stressSignature: {
        firstFailureDomain: "",
        fastestStabilizer: "",
        earlyWarningObserver: "",
        preservedFunction: "",
      },
      lifePressure: {
        housingStability: "",
        incomeSource: "",
        legalStatus: "",
        dailyBandwidth: "",
      },
      identityEngine: {
        coreProtection: "",
        futureIdentity: "",
        successDefinition: "",
        urgency: "",
      },
      supportTopology: {
        trustedContactType: "",
        transportationAccess: "",
        deviceStability: "",
        helpSeekingPattern: "",
      },
    },
    signalAuditLog: [],
  };
}

function safeParseStructuredIntake(raw: string | null) {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FMStructuredIntake>;

    return {
      ...createEmptyStructuredIntake(),
      ...parsed,
    } satisfies FMStructuredIntake;
  } catch {
    return null;
  }
}

export function loadStructuredIntakeDraft() {
  return (
    safeParseStructuredIntake(
      loadScopedStorageValue(FM_STRUCTURED_INTAKE_STORAGE_KEY),
    ) ?? createEmptyStructuredIntake()
  );
}

export function saveStructuredIntakeDraft(intake: FMStructuredIntake) {
  saveScopedStorageValue(FM_STRUCTURED_INTAKE_STORAGE_KEY, JSON.stringify(intake));

  return intake;
}

export function saveInferenceInputDraft(
  inferenceInput: FMInferenceInput,
) {
  saveScopedStorageValue(
    FM_INFERENCE_INPUT_STORAGE_KEY,
    JSON.stringify(inferenceInput),
  );
}

export function saveInferenceResult(result: FMInferenceResult) {
  saveScopedStorageValue(FM_INFERENCE_RESULT_STORAGE_KEY, JSON.stringify(result));
}

export function loadInferenceResult(): FMInferenceResult | null {
  const raw = loadScopedStorageValue(FM_INFERENCE_RESULT_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as FMInferenceResult;
  } catch {
    return null;
  }
}

export function saveStructuredIntakeAndInferenceInput(intake: FMStructuredIntake) {
  const updated = saveStructuredIntakeDraft(intake);
  const inferenceInput = mapIntakeToInferenceInput(updated);

  saveInferenceInputDraft(inferenceInput);

  return {
    intake: updated,
    inferenceInput,
  };
}
