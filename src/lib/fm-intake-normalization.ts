import type { FMInferenceInput } from "../types/fm-inference-input";
import type { FMStructuredIntake } from "../types/fm-structured-intake";

function firstFilled(...values: Array<string | undefined>) {
  return values.find((value) => value?.trim())?.trim() ?? "";
}

function joinStatements(parts: string[]) {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

function mapSignalUrgency(value: string, fallback: FMStructuredIntake["urgencyLevel"]) {
  const normalized = value.trim().toLowerCase();

  if (!normalized) {
    return fallback;
  }

  if (
    normalized.includes("urgent") ||
    normalized.includes("right now") ||
    normalized.includes("overdue") ||
    normalized.includes("scared")
  ) {
    return "high";
  }

  if (
    normalized.includes("this month") ||
    normalized.includes("this year") ||
    normalized.includes("whenever") ||
    normalized.includes("one day")
  ) {
    return "low";
  }

  return "medium";
}

export function mapIntakeToInferenceInput(
  intake: FMStructuredIntake,
): FMInferenceInput {
  const { signalCapture } = intake;
  const signalUrgency = mapSignalUrgency(
    signalCapture.identityEngine.urgency,
    intake.urgencyLevel,
  );
  const fallbackWhyNow = joinStatements([
    signalCapture.identityEngine.urgency
      ? `Urgency feels ${signalCapture.identityEngine.urgency.toLowerCase()}.`
      : "",
    signalCapture.identityEngine.coreProtection
      ? `The main thing being protected is ${signalCapture.identityEngine.coreProtection.toLowerCase()}.`
      : "",
  ]);
  const fallbackPressure = joinStatements([
    signalCapture.stressSignature.firstFailureDomain
      ? `Pressure usually hits ${signalCapture.stressSignature.firstFailureDomain.toLowerCase()} first.`
      : "",
    signalCapture.lifePressure.incomeSource
      ? `Money is moving through ${signalCapture.lifePressure.incomeSource.toLowerCase()}.`
      : "",
    signalCapture.lifePressure.housingStability
      ? `Housing is ${signalCapture.lifePressure.housingStability.toLowerCase()}.`
      : "",
    signalCapture.lifePressure.legalStatus
      ? `Legal status is ${signalCapture.lifePressure.legalStatus.toLowerCase()}.`
      : "",
  ]);
  const fallbackSupport = joinStatements([
    signalCapture.supportTopology.trustedContactType
      ? `Trusted contact: ${signalCapture.supportTopology.trustedContactType.toLowerCase()}.`
      : "",
    signalCapture.supportTopology.helpSeekingPattern
      ? `Help pattern: ${signalCapture.supportTopology.helpSeekingPattern.toLowerCase()}.`
      : "",
  ]);
  const fallbackDesiredUnderstanding = joinStatements([
    signalCapture.stressSignature.firstFailureDomain
      ? `When pressure rises, ${signalCapture.stressSignature.firstFailureDomain.toLowerCase()} usually breaks first.`
      : "",
    signalCapture.stressSignature.fastestStabilizer
      ? `${signalCapture.stressSignature.fastestStabilizer} helps fastest.`
      : "",
  ]);
  const fallbackPride = signalCapture.stressSignature.preservedFunction
    ? `Still holding together: ${signalCapture.stressSignature.preservedFunction}.`
    : "";
  const fallbackVoice = joinStatements([
    signalCapture.identityEngine.coreProtection
      ? `I am protecting ${signalCapture.identityEngine.coreProtection.toLowerCase()}.`
      : "",
    signalCapture.identityEngine.futureIdentity
      ? `I am working toward being ${signalCapture.identityEngine.futureIdentity.toLowerCase()}.`
      : "",
  ]);

  return {
    goals: {
      main: intake.mainGoal,
      shortTermProgressMarker: firstFilled(
        intake.progressIn30Days,
        signalCapture.identityEngine.successDefinition,
      ),
      futureDirection: firstFilled(
        intake.futureDirection,
        signalCapture.identityEngine.futureIdentity,
      ),
    },
    pressures: {
      whyNow: firstFilled(intake.whyNow, fallbackWhyNow),
      biggestCurrentPressure: firstFilled(
        intake.biggestCurrentPressure,
        fallbackPressure,
      ),
      urgencyLevel:
        intake.urgencyLevel === "medium" ? signalUrgency : intake.urgencyLevel,
    },
    stability: {
      housing: firstFilled(
        intake.housingStatus,
        signalCapture.lifePressure.housingStability,
      ),
      employment: intake.employmentStatus,
      transportation: firstFilled(
        intake.transportationStatus,
        signalCapture.supportTopology.transportationAccess,
      ),
      legal: firstFilled(
        intake.legalStatus,
        signalCapture.lifePressure.legalStatus,
      ),
      support: firstFilled(intake.supportLevel, fallbackSupport),
      dailyStructure: firstFilled(
        intake.dailyStructureLevel,
        signalCapture.lifePressure.dailyBandwidth,
      ),
    },
    momentumSignals: {
      recentChanges: intake.recentChanges,
      doingDifferently: intake.doingDifferently,
      patternsToBuild: intake.patternsToBuild,
      measurableImprovements: intake.measurableImprovements,
    },
    accountabilitySignals: {
      responsibilitiesManaged: intake.responsibilitiesManaged,
      commitmentsKept: intake.commitmentsKept,
      obligationsAttended: intake.obligationsAttended,
    },
    proofSignals: {
      recentActionsTaken: intake.recentActionsTaken,
      documentsAvailable: intake.documentsAvailable,
      verificationSources: intake.verificationSources,
    },
    riskSignals: {
      patternsToBreak: intake.patternsToBreak,
      misunderstoodContext: intake.misunderstoodContext,
      biggestCurrentPressure: firstFilled(
        intake.biggestCurrentPressure,
        fallbackPressure,
      ),
    },
    narrativeSignals: {
      desiredUnderstanding: firstFilled(
        intake.desiredUnderstanding,
        fallbackDesiredUnderstanding,
      ),
      currentPride: firstFilled(intake.currentPride, fallbackPride),
      shortPersonalStatement: firstFilled(
        intake.shortPersonalStatement,
        fallbackVoice,
      ),
      emphasisPreference: intake.emphasisPreference,
    },
    audienceContext: {
      primaryAudience: intake.primaryAudience,
      desiredTone: intake.desiredTone,
    },
    userVoice: {
      personalStatement: firstFilled(
        intake.shortPersonalStatement,
        fallbackVoice,
      ),
    },
  };
}
