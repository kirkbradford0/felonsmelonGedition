export type FMAudienceTarget =
  | "employer"
  | "landlord"
  | "court_probation"
  | "case_worker"
  | "family"
  | "personal_record";

export type FMTonePreference =
  | "professional"
  | "honest_direct"
  | "formal"
  | "encouraging";

export type FMUrgencyLevel = "low" | "medium" | "high";

export type FMEmphasisPreference = "facts" | "growth" | "both";

export type FMSignalCaptureDomainId =
  | "stressSignature"
  | "lifePressure"
  | "identityEngine"
  | "supportTopology";

export interface FMSignalCapture {
  stressSignature: {
    firstFailureDomain: string;
    fastestStabilizer: string;
    earlyWarningObserver: string;
    preservedFunction: string;
  };
  lifePressure: {
    housingStability: string;
    incomeSource: string;
    legalStatus: string;
    dailyBandwidth: string;
  };
  identityEngine: {
    coreProtection: string;
    futureIdentity: string;
    successDefinition: string;
    urgency: string;
  };
  supportTopology: {
    trustedContactType: string;
    transportationAccess: string;
    deviceStability: string;
    helpSeekingPattern: string;
  };
}

export interface FMSignalAuditRecord {
  id: string;
  questionId: FMSignalCaptureDomainId;
  fieldKey: string;
  oldValue: string | null;
  newValue: string;
  changedBy: "user" | "sparky" | "system";
  changeNote: string;
  changedAt: string;
  version: number;
}

export interface FMStructuredIntake {
  mainGoal: string;
  whyNow: string;
  biggestCurrentPressure: string;
  progressIn30Days: string;
  housingStatus: string;
  employmentStatus: string;
  transportationStatus: string;
  legalStatus: string;
  supportLevel: string;
  dailyStructureLevel: string;
  recentActionsTaken: string[];
  responsibilitiesManaged: string[];
  commitmentsKept: string[];
  obligationsAttended: string[];
  measurableImprovements: string[];
  documentsAvailable: string[];
  verificationSources: string[];
  recentChanges: string;
  doingDifferently: string;
  patternsToBreak: string[];
  patternsToBuild: string[];
  misunderstoodContext: string;
  desiredUnderstanding: string;
  currentPride: string;
  futureDirection: string;
  shortPersonalStatement: string;
  primaryAudience: FMAudienceTarget;
  desiredTone: FMTonePreference;
  urgencyLevel: FMUrgencyLevel;
  emphasisPreference: FMEmphasisPreference;
  signalCapture: FMSignalCapture;
  signalAuditLog: FMSignalAuditRecord[];
}
