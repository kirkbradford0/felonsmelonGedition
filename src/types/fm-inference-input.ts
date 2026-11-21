import type {
  FMAudienceTarget,
  FMEmphasisPreference,
  FMTonePreference,
  FMUrgencyLevel,
} from "./fm-structured-intake";

export interface FMInferenceInput {
  goals: {
    main: string;
    shortTermProgressMarker: string;
    futureDirection: string;
  };
  pressures: {
    whyNow: string;
    biggestCurrentPressure: string;
    urgencyLevel: FMUrgencyLevel;
  };
  stability: {
    housing: string;
    employment: string;
    transportation: string;
    legal: string;
    support: string;
    dailyStructure: string;
  };
  momentumSignals: {
    recentChanges: string;
    doingDifferently: string;
    patternsToBuild: string[];
    measurableImprovements: string[];
  };
  accountabilitySignals: {
    responsibilitiesManaged: string[];
    commitmentsKept: string[];
    obligationsAttended: string[];
  };
  proofSignals: {
    recentActionsTaken: string[];
    documentsAvailable: string[];
    verificationSources: string[];
  };
  riskSignals: {
    patternsToBreak: string[];
    misunderstoodContext: string;
    biggestCurrentPressure: string;
  };
  narrativeSignals: {
    desiredUnderstanding: string;
    currentPride: string;
    shortPersonalStatement: string;
    emphasisPreference: FMEmphasisPreference;
  };
  audienceContext: {
    primaryAudience: FMAudienceTarget;
    desiredTone: FMTonePreference;
  };
  userVoice: {
    personalStatement: string;
  };
}
