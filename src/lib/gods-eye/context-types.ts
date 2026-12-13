import type { LivingInterviewContextState } from "../fm-living-interview-context";
import {
  DEFAULT_USER_SESSION_CONTEXT,
  type UserOperatingMode,
  type UserSessionContext,
} from "../fm-master-flow";
import { sanitizeOutcomeMetadata, type FMOutcomeMetadata } from "../fm-outcome-events-core";
import { detectImmediateAttorneyUrgency } from "../membrane-boundary";

export type GodsEyeFactCategory =
  | "identity"
  | "goal"
  | "obstacle"
  | "resource"
  | "achievement"
  | "schedule"
  | "action";

export type GodsEyeFactProvenance =
  | "self_reported"
  | "uploaded_evidence"
  | "verified"
  | "inferred";

export type GodsEyeConfirmationStatus =
  | "pending_review"
  | "user_confirmed"
  | "user_corrected"
  | "declined"
  | "deleted";

export type GodsEyePrivacyScope =
  | "general_reentry"
  | "employment"
  | "benefits"
  | "housing"
  | "recovery_core"
  | "private";

export type GodsEyeConsentScope =
  | "sensitive_collection"
  | "public_discovery"
  | "formal_background_check"
  | "proof_packet_export"
  | "external_share";

export type GodsEyeConsentMap = Record<GodsEyeConsentScope, boolean>;

export interface GodsEyeFact {
  id: string;
  factKey: string;
  category: GodsEyeFactCategory;
  label: string;
  valueJson: Record<string, unknown>;
  provenance: GodsEyeFactProvenance;
  confirmationStatus: GodsEyeConfirmationStatus;
  privacyScope: GodsEyePrivacyScope;
  confidence: number;
  inferenceBasis: string | null;
  isPrivate: boolean;
  isOpenLegalMatter: false;
  retentionPolicy: "user_controlled" | "session_only" | "auto_flush_open_case";
  updatedAtIso: string;
}

export interface GodsEyeLifeRadarScores {
  employment: number;
  recovery: number;
  housing: number;
  legalSupervision: number;
  supportNetwork: number;
  finances: number;
}

export interface GodsEyeContextSnapshot {
  version: 1;
  userId: string;
  storageMode: "supabase_rls" | "local_pilot_fallback";
  subjectDisplayName: string;
  regionLabel: string;
  missionStatement: string;
  operatingMode: UserOperatingMode | "grounding_crisis";
  supportNeedLevel: number; // 0-10 self-reported support & grounding dial
  isCrisis: boolean;
  isBadDay: boolean;
  onboardingComplete: boolean;
  consentGranted: boolean;
  consents: GodsEyeConsentMap;
  facts: GodsEyeFact[];
  goals: string[];
  obstacles: string[];
  radar: GodsEyeLifeRadarScores;
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
  updatedAtIso: string;
}

export type FactReviewAction = "confirm" | "correct" | "decline" | "delete";

export interface FactReviewDecision {
  factId: string;
  action: FactReviewAction;
  correctedLabel?: string;
  correctedPrivacyScope?: GodsEyePrivacyScope;
  correctedValueJson?: Record<string, unknown>;
}

export const GODS_EYE_CONTEXT_STORAGE_KEY = "fm_gods_eye_context_v1";

export const DEFAULT_GODS_EYE_CONSENTS: GodsEyeConsentMap = {
  sensitive_collection: false,
  public_discovery: false,
  formal_background_check: false,
  proof_packet_export: false,
  external_share: false,
};

const SENSITIVE_AUDIT_KEYS = new Set([
  "rawtext",
  "raw_text",
  "narrative",
  "officialrecord",
  "official_record",
  "letter",
  "email",
  "phone",
  "address",
  "ssn",
  "charge",
  "offense",
  "facttext",
  "fact_text",
  "label",
  "snippet",
  "resumetext",
]);

function clamp0to100(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function deriveFactPrivacyScope(
  category: GodsEyeFactCategory,
  label: string,
): GodsEyePrivacyScope {
  const lower = label.toLowerCase();
  if (
    lower.includes("treatment") ||
    lower.includes("iop") ||
    lower.includes("recovery") ||
    lower.includes("sober") ||
    category === "schedule"
  ) {
    return "recovery_core";
  }
  if (
    lower.includes("job") ||
    lower.includes("work") ||
    lower.includes("hire") ||
    lower.includes("resume") ||
    lower.includes("skill")
  ) {
    return "employment";
  }
  if (lower.includes("housing") || lower.includes("rent") || lower.includes("sober living")) {
    return "housing";
  }
  if (lower.includes("snap") || lower.includes("medicaid") || lower.includes("benefits")) {
    return "benefits";
  }
  return "general_reentry";
}

function makeFact(params: {
  id: string;
  factKey: string;
  category: GodsEyeFactCategory;
  label: string;
  provenance: GodsEyeFactProvenance;
  confirmationStatus: GodsEyeConfirmationStatus;
  confidence: number;
  inferenceBasis?: string | null;
  privacyScope?: GodsEyePrivacyScope;
  valueJson?: Record<string, unknown>;
  nowIso: string;
}): GodsEyeFact | null {
  const trimmed = params.label.trim();
  if (!trimmed) return null;

  // Hard open-case flush check: never persist unadjudicated open criminal matters
  const urgency = detectImmediateAttorneyUrgency(trimmed);
  if (urgency.requiresImmediateAttorney) {
    return null;
  }

  const scope = params.privacyScope ?? deriveFactPrivacyScope(params.category, trimmed);
  const isPrivate = scope === "recovery_core" || scope === "private";

  return {
    id: params.id,
    factKey: params.factKey,
    category: params.category,
    label: trimmed,
    valueJson: params.valueJson ?? { summary: trimmed },
    provenance: params.provenance,
    confirmationStatus: params.confirmationStatus,
    privacyScope: scope,
    confidence: Math.max(0, Math.min(1, Number(params.confidence.toFixed(2)))),
    inferenceBasis: params.inferenceBasis ?? null,
    isPrivate,
    isOpenLegalMatter: false,
    retentionPolicy: "user_controlled",
    updatedAtIso: params.nowIso,
  };
}

export function extractContextFromLivingInterview(
  living: LivingInterviewContextState | null | undefined,
  masterCtx: UserSessionContext = DEFAULT_USER_SESSION_CONTEXT,
  options?: {
    storageMode?: "supabase_rls" | "local_pilot_fallback";
    consents?: Partial<GodsEyeConsentMap>;
  },
): GodsEyeContextSnapshot {
  const nowIso = new Date().toISOString();
  const facts: GodsEyeFact[] = [];
  let openCaseFlushed = Boolean(living?.openCaseFlushed);
  let openCaseNotice = living?.openCaseNotice ?? null;

  const subjectDisplayName =
    living?.subjectName?.trim() || living?.rowdyMelonHandle?.trim() || "Member";
  const regionLabel = living?.cityState?.trim() || "Utah";
  const rawMission = living?.missionStatement?.trim() || "";
  let missionStatement = rawMission;
  if (rawMission) {
    const missionUrgency = detectImmediateAttorneyUrgency(rawMission);
    if (missionUrgency.requiresImmediateAttorney) {
      openCaseFlushed = true;
      openCaseNotice = missionUrgency.attorneyDirective;
      missionStatement = "";
    } else {
      const missionFact = makeFact({
        id: "fact-mission-primary",
        factKey: "mission.primary",
        category: "goal",
        label: missionStatement,
        provenance: "self_reported",
        confirmationStatus: "user_confirmed",
        confidence: 1,
        privacyScope: "general_reentry",
        nowIso,
      });
      if (missionFact) facts.push(missionFact);
    }
  }

  if (living?.cityState?.trim()) {
    const locFact = makeFact({
      id: "fact-region-1",
      factKey: "identity.region",
      category: "identity",
      label: living.cityState.trim(),
      provenance: "self_reported",
      confirmationStatus: "user_confirmed",
      confidence: 1,
      privacyScope: "general_reentry",
      nowIso,
    });
    if (locFact) facts.push(locFact);
  }

  const cleanGoals = (living?.goals ?? []).map((g) => g.trim()).filter(Boolean);
  cleanGoals.forEach((goal, index) => {
    const urgency = detectImmediateAttorneyUrgency(goal);
    if (urgency.requiresImmediateAttorney) {
      openCaseFlushed = true;
      openCaseNotice = urgency.attorneyDirective;
      return;
    }
    const f = makeFact({
      id: `fact-goal-${index + 1}`,
      factKey: `goal.slot_${index + 1}`,
      category: "goal",
      label: goal,
      provenance: "self_reported",
      confirmationStatus: living?.completed ? "user_confirmed" : "pending_review",
      confidence: 0.95,
      nowIso,
    });
    if (f) facts.push(f);
  });

  const cleanObstacles = (living?.frictions ?? []).map((o) => o.trim()).filter(Boolean);
  cleanObstacles.forEach((obstacle, index) => {
    const urgency = detectImmediateAttorneyUrgency(obstacle);
    if (urgency.requiresImmediateAttorney) {
      openCaseFlushed = true;
      openCaseNotice = urgency.attorneyDirective;
      return;
    }
    const f = makeFact({
      id: `fact-obstacle-${index + 1}`,
      factKey: `obstacle.slot_${index + 1}`,
      category: "obstacle",
      label: obstacle,
      provenance: "self_reported",
      confirmationStatus: living?.completed ? "user_confirmed" : "pending_review",
      confidence: 0.95,
      nowIso,
    });
    if (f) facts.push(f);
  });

  if (living?.topSkillProof?.trim()) {
    const achFact = makeFact({
      id: "fact-achievement-skill",
      factKey: "achievement.top_skill_proof",
      category: "achievement",
      label: living.topSkillProof.trim(),
      provenance: "self_reported",
      confirmationStatus: "pending_review",
      confidence: 0.9,
      privacyScope: "employment",
      nowIso,
    });
    if (achFact) facts.push(achFact);
  }

  if (living?.resume?.fileName) {
    const resFact = makeFact({
      id: "fact-resource-resume",
      factKey: "achievement.resume_uploaded",
      category: "achievement",
      label: `Uploaded resume draft: ${living.resume.fileName}`,
      provenance: "uploaded_evidence",
      confirmationStatus: "user_confirmed",
      confidence: 0.95,
      privacyScope: "employment",
      valueJson: { fileName: living.resume.fileName },
      nowIso,
    });
    if (resFact) facts.push(resFact);
  }

  // Transparent AI-inferred suggestion example: NEVER promoted without explicit user confirmation
  if (cleanGoals.length > 0 || cleanObstacles.length > 0) {
    const combinedText = `${cleanGoals.join(" ")} ${cleanObstacles.join(" ")}`.toLowerCase();
    const inferredLabel = combinedText.includes("gap") || combinedText.includes("mugshot")
      ? "Suggested priority: Pair clean-record narrative packet with fair-chance employer outreach"
      : "Suggested priority: Align weekly treatment blocks with daytime work or housing steps";
    const inferredFact = makeFact({
      id: "fact-inferred-next-move",
      factKey: "action.inferred_priority",
      category: "action",
      label: inferredLabel,
      provenance: "inferred",
      confirmationStatus: "pending_review",
      confidence: 0.72,
      inferenceBasis: "Derived from interview goals and stated obstacles; awaits user confirmation.",
      privacyScope: "general_reentry",
      nowIso,
    });
    if (inferredFact) facts.push(inferredFact);
  }

  const radar: GodsEyeLifeRadarScores = {
    employment: living?.resume ? 68 : cleanGoals.some((g) => /job|work|hire/i.test(g)) ? 45 : 30,
    recovery: masterCtx.userMode === "intensive_day_treatment" ? 72 : 60,
    housing: cleanObstacles.some((o) => /housing|homeless|evict/i.test(o)) ? 32 : 62,
    legalSupervision: openCaseFlushed ? 25 : living?.officialRecordInput?.trim() ? 65 : 48,
    supportNetwork: living?.completed ? 64 : 40,
    finances: living?.billingPromise?.todayChargeUsd === 0 ? 52 : 45,
  };

  const consents: GodsEyeConsentMap = {
    ...DEFAULT_GODS_EYE_CONSENTS,
    sensitive_collection: Boolean(masterCtx.consentGranted || living?.completed),
    ...options?.consents,
  };

  return {
    version: 1,
    userId: masterCtx.userId,
    storageMode: options?.storageMode ?? "local_pilot_fallback",
    subjectDisplayName,
    regionLabel,
    missionStatement,
    operatingMode: masterCtx.isCrisis || masterCtx.isBadDay ? "grounding_crisis" : (masterCtx.userMode ?? "intensive_day_treatment"),
    supportNeedLevel: clamp0to100(((masterCtx.riskScore ?? 0) * 10)) / 10,
    isCrisis: masterCtx.isCrisis,
    isBadDay: masterCtx.isBadDay,
    onboardingComplete: Boolean(masterCtx.onboardingComplete || living?.completed),
    consentGranted: Boolean(masterCtx.consentGranted || living?.completed),
    consents,
    facts,
    goals: facts
      .filter((f) => f.category === "goal" && f.factKey !== "mission.primary")
      .map((f) => f.label),
    obstacles: facts.filter((f) => f.category === "obstacle").map((f) => f.label),
    radar,
    openCaseFlushed,
    openCaseNotice,
    updatedAtIso: nowIso,
  };
}

export function applyFactReviewDecision(
  snapshot: GodsEyeContextSnapshot,
  decision: FactReviewDecision,
): GodsEyeContextSnapshot {
  const nowIso = new Date().toISOString();

  if (decision.action === "delete") {
    const nextFacts = snapshot.facts.filter((f) => f.id !== decision.factId);
    return {
      ...snapshot,
      facts: nextFacts,
      goals: nextFacts
        .filter((f) => f.category === "goal" && f.confirmationStatus !== "declined")
        .map((f) => f.label),
      obstacles: nextFacts
        .filter((f) => f.category === "obstacle" && f.confirmationStatus !== "declined")
        .map((f) => f.label),
      updatedAtIso: nowIso,
    };
  }

  const nextFacts = snapshot.facts
    .map((fact) => {
      if (fact.id !== decision.factId) return fact;

      if (decision.action === "decline") {
        return {
          ...fact,
          confirmationStatus: "declined" as const,
          updatedAtIso: nowIso,
        };
      }

      if (decision.action === "correct") {
        const nextLabel = (decision.correctedLabel ?? fact.label).trim();
        const urgency = detectImmediateAttorneyUrgency(nextLabel);
        if (urgency.requiresImmediateAttorney) {
          return null;
        }
        const nextScope = decision.correctedPrivacyScope ?? fact.privacyScope;
        return {
          ...fact,
          label: nextLabel || fact.label,
          privacyScope: nextScope,
          isPrivate: nextScope === "recovery_core" || nextScope === "private",
          valueJson: decision.correctedValueJson ?? { summary: nextLabel || fact.label },
          confirmationStatus: "user_corrected" as const,
          confidence: 1,
          updatedAtIso: nowIso,
        };
      }

      // action === "confirm"
      return {
        ...fact,
        privacyScope: decision.correctedPrivacyScope ?? fact.privacyScope,
        isPrivate:
          (decision.correctedPrivacyScope ?? fact.privacyScope) === "recovery_core" ||
          (decision.correctedPrivacyScope ?? fact.privacyScope) === "private",
        confirmationStatus: "user_confirmed" as const,
        updatedAtIso: nowIso,
      };
    })
    .filter((f): f is GodsEyeFact => f !== null);

  return {
    ...snapshot,
    facts: nextFacts,
    goals: nextFacts
      .filter((f) => f.category === "goal" && f.confirmationStatus !== "declined")
      .map((f) => f.label),
    obstacles: nextFacts
      .filter((f) => f.category === "obstacle" && f.confirmationStatus !== "declined")
      .map((f) => f.label),
    updatedAtIso: nowIso,
  };
}

/**
 * Membrane-safe check before any fact is eligible for Proof Packet or external export:
 * - Never exports `recovery_core` or `private`
 * - Never exports `declined` or `deleted`
 * - Never exports `isOpenLegalMatter`
 * - Never silently exports `inferred` facts while `pending_review`
 */
export function isFactExportable(fact: GodsEyeFact): boolean {
  if (fact.isOpenLegalMatter) return false;
  if (fact.privacyScope === "recovery_core" || fact.privacyScope === "private" || fact.isPrivate) {
    return false;
  }
  if (fact.confirmationStatus === "declined" || fact.confirmationStatus === "deleted") {
    return false;
  }
  if (fact.provenance === "inferred" && fact.confirmationStatus === "pending_review") {
    return false;
  }
  return true;
}

export function buildPrivacyAuditMetadata(
  rawMetadata: Record<string, unknown> = {},
): FMOutcomeMetadata {
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(rawMetadata)) {
    const normalized = key.toLowerCase();
    if (SENSITIVE_AUDIT_KEYS.has(normalized)) {
      continue;
    }
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      cleaned[key] = value;
    }
  }
  return sanitizeOutcomeMetadata(cleaned);
}
