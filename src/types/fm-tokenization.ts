export type FMTokenStream =
  | "checkin"
  | "goal"
  | "budget"
  | "cbi"
  | "crisis"
  | "support_packet"
  | "state_resource"
  | "coach";

export type FMTokenBucket =
  | "stability"
  | "recovery"
  | "budgeting"
  | "cbi"
  | "goal"
  | "risk"
  | "proof"
  | "identity"
  | "resource_need"
  | "coach_insight";

export type FMTokenSeverity = "low" | "moderate" | "high";

export type FMConsentVisibility =
  | "private_only"
  | "include_support_packet"
  | "share_with_sponsor";

export type FMConsentAction = "delete_from_profile" | "export_my_data";

export type FMConsentControl = {
  visibility: FMConsentVisibility;
  allowRawVaultStorage: boolean;
};

export type FMRawInputEvent = {
  id: string;
  userId: string;
  stream: FMTokenStream;
  createdAt: string;
  text: string;
  metadata: Record<string, unknown>;
  consent: FMConsentControl;
};

export type FMCleanedEvent = {
  id: string;
  userId: string;
  stream: FMTokenStream;
  createdAt: string;
  normalizedText: string;
  tags: string[];
  metadata: Record<string, unknown>;
};

export type FMStructuredToken = {
  id: string;
  eventId: string;
  userId: string;
  createdAt: string;
  bucket: FMTokenBucket;
  type: string;
  label: string;
  severity: FMTokenSeverity;
  value: number;
  evidence: string[];
  supportPacketValue?: string;
  attributes: Record<string, string | number | boolean>;
};

export type FMBucketCounts = Record<FMTokenBucket, number>;

export type FMDailyTokenSummary = {
  date: string;
  totalTokens: number;
  bucketCounts: FMBucketCounts;
  highlights: string[];
};

export type FMWeeklyPatternSummary = {
  weeklyPatternText: string;
  proofTokensCollected: number;
  riskFlagsResolved: number;
  stabilityStreakDays: number;
  budgetProgress: number;
  cbiGrowthMarkers: number;
};

export type FMMonthlyPatternSummary = {
  month: string;
  summaryText: string;
  strongestBuckets: FMTokenBucket[];
};

export type FMRollingSummaries = {
  daily: FMDailyTokenSummary;
  weekly: FMWeeklyPatternSummary;
  monthly: FMMonthlyPatternSummary;
};

export type FMBehavioralProfile = {
  userId: string;
  updatedAt: string;
  stabilityIndex: number;
  riskIndex: number;
  recoveryIndex: number;
  budgetingIndex: number;
  cbiGrowthIndex: number;
  goalsIndex: number;
  supportStyle: "direct" | "encouraging" | "structured";
  strengths: string[];
  needs: string[];
};

export type FMProfileUpdate = {
  updatedAt: string;
  deltas: Record<string, number>;
  changedFields: string[];
  summary: string;
};

export type FMRouteTarget =
  | "local_rules"
  | "ai_coach"
  | "crisis_support_flow"
  | "safe_guidance_referral"
  | "proof_archive";

export type FMRouteDecision = {
  primary: FMRouteTarget;
  secondary: FMRouteTarget[];
  reason: string;
  requiresHumanReferral: boolean;
};

export type FMActionRecommendation = {
  id: string;
  createdAt: string;
  route: FMRouteTarget;
  title: string;
  body: string;
  urgency: "low" | "medium" | "high";
};

export type FMMemoryWritePlan = {
  storeRawInVault: boolean;
  storeStructuredEvents: boolean;
  storeRollingSummaries: boolean;
  storeProfileUpdate: boolean;
  retention: "daily" | "weekly" | "monthly" | "manual";
  explanation: string;
};

export type FMTokenizationPipelineOutput = {
  rawEvent: FMRawInputEvent;
  cleanedEvent: FMCleanedEvent;
  structuredTokens: FMStructuredToken[];
  routeDecision: FMRouteDecision;
  summaries: FMRollingSummaries;
  profileUpdate: FMProfileUpdate;
  recommendation: FMActionRecommendation;
  memoryWritePlan: FMMemoryWritePlan;
};

export type FMTokenizationDashboardModel = {
  todaysTokens: FMStructuredToken[];
  weeklyPatternSummary: string;
  proofTokensCollected: number;
  riskFlagsResolved: number;
  stabilityStreaks: number;
  budgetProgress: number;
  cbiGrowthMarkers: number;
};

export type FMTokenizationState = {
  userId: string;
  rawVault: FMRawInputEvent[];
  cleanedEvents: FMCleanedEvent[];
  tokens: FMStructuredToken[];
  summaries: FMRollingSummaries;
  profile: FMBehavioralProfile;
  recommendations: FMActionRecommendation[];
};
