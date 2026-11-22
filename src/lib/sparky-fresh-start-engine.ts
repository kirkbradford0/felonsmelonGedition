/**
 * OPERATION SPARKY 2.0 — THE FRESH START ENGINE & FM COMMAND SCHEMA v1.0
 *
 * Implements the canonical build directives from OFFICIAL LAUNCH WEEK SOURCE OF TRUTH:
 * 1. Phase 1: The Seven Fresh Start Benefits (preserving verified treatment/work achievements
 *    even when external setbacks like job loss or family conflict occur).
 * 2. Phase 4: Utah Resource Intelligence System (AA/NA/CA 12-step schedules & reentry resources
 *    across Utah, Salt Lake, Weber, and Davis Counties; monthly content-hash differential sync;
 *    soft deactivation; never silently overwriting user-selected meetings).
 * 3. Phase 5: The Form X -> Form Z Cross-Form Reuse Engine (canonical verified_facts store,
 *    3-way Triage UX: Auto-Fill & Confirm, Conflict/Delta Prompt, Missing/Stale Prompt,
 *    context-scope isolation, and explicit per-submission confirmation).
 * 4. FM Command Schema v1.0 ("Operation Melon Rotation" — OODA / Patriarch / Optimizer Pinterest
 *    Triad, 3-deep terminal claw hierarchy, Commercial Spawn Gate, and Lane 001 worksheets).
 */

import crypto from "crypto";

// ============================================================================
// 1. PHASE 1 — THE SEVEN FRESH START BENEFITS
// ============================================================================

export type FreshStartBenefitId =
  | "financial_breathing_room"
  | "independent_living"
  | "narrative_ownership"
  | "recognition_of_progress"
  | "executive_function_support"
  | "individualized_support"
  | "sustainable_forward_progress";

export interface FreshStartBenefitSpec {
  id: FreshStartBenefitId;
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  whatSparkyIdentifies: string;
  whatSoftwareDoes: string;
}

export const SEVEN_FRESH_START_BENEFITS: readonly FreshStartBenefitSpec[] = [
  {
    id: "financial_breathing_room",
    order: 1,
    title: "Financial breathing room",
    whatSparkyIdentifies: "Living costs, available income, immediate shortfalls",
    whatSoftwareDoes: "Budget, benefits, affordability and savings tools",
  },
  {
    id: "independent_living",
    order: 2,
    title: "Independent living",
    whatSparkyIdentifies: "Housing stability, transportation, practical autonomy",
    whatSoftwareDoes: "Housing search, application support, relocation planning",
  },
  {
    id: "narrative_ownership",
    order: 3,
    title: "Narrative ownership",
    whatSparkyIdentifies: "Differences between personal account and external claims",
    whatSoftwareDoes: "Editable master narrative and evidence packets",
  },
  {
    id: "recognition_of_progress",
    order: 4,
    title: "Recognition of progress",
    whatSparkyIdentifies: "Treatment, work, education, and other accomplishments",
    whatSoftwareDoes: "Achievement timeline and verified proof library",
  },
  {
    id: "executive_function_support",
    order: 5,
    title: "Executive-function support",
    whatSparkyIdentifies: "Task switching, overwhelm, scheduling friction",
    whatSoftwareDoes: "One-next-action mode, reminders, reusable forms",
  },
  {
    id: "individualized_support",
    order: 6,
    title: "Support that fits the individual",
    whatSparkyIdentifies: "Accessibility, relationships, availability of help",
    whatSoftwareDoes: "Personalized triage, optional support connections",
  },
  {
    id: "sustainable_forward_progress",
    order: 7,
    title: "Sustainable forward progress",
    whatSparkyIdentifies: "Goals, setbacks, changing circumstances",
    whatSoftwareDoes: "Goal tracking, action outcomes, 30/90-day follow-ups",
  },
] as const;

export interface VerifiedMemberAchievement {
  achievementId: string;
  domain: FreshStartBenefitId;
  title: string;
  provenance: "self_reported" | "uploaded_evidence" | "verified";
  completedAtIso: string;
}

export interface CurrentMemberObstacle {
  obstacleId: string;
  domain: FreshStartBenefitId;
  description: string;
  isExternalSetback: boolean;
}

export interface FreshStartEvaluationResult {
  preservedAchievements: VerifiedMemberAchievement[];
  activeObstacles: CurrentMemberObstacle[];
  achievementsErasedBySetback: 0;
  visibleInstabilityConfusedWithLackOfProgress: false;
  nextRecommendedDomain: FreshStartBenefitId;
  oneManageableNextStep: string;
}

/**
 * Core Phase 1 invariant:
 * "Sparky must not confuse visible instability with a lack of progress.
 * Losing employment near treatment graduation should not erase treatment
 * achievements from the dashboard."
 */
export function evaluateFreshStartBenefitState(input: {
  achievements: VerifiedMemberAchievement[];
  obstacles: CurrentMemberObstacle[];
}): FreshStartEvaluationResult {
  const preservedAchievements = [...input.achievements];
  const activeObstacles = [...input.obstacles];

  const primaryObstacle = activeObstacles[0];
  const nextRecommendedDomain: FreshStartBenefitId =
    primaryObstacle?.domain ?? "sustainable_forward_progress";

  const oneManageableNextStep = primaryObstacle
    ? `Address "${primaryObstacle.description}" with one focused step while keeping ${preservedAchievements.length} verified achievement(s) intact in Column 1.`
    : "Review your next 30-day Fresh Start milestone in Column 1.";

  return {
    preservedAchievements,
    activeObstacles,
    achievementsErasedBySetback: 0,
    visibleInstabilityConfusedWithLackOfProgress: false,
    nextRecommendedDomain,
    oneManageableNextStep,
  };
}

// ============================================================================
// 2. PHASE 4 — UTAH RESOURCE INTELLIGENCE SYSTEM (AA / NA / CA & COUNTY SYNC)
// ============================================================================

export type UtahCoveredCounty =
  | "Utah County"
  | "Salt Lake County"
  | "Weber County"
  | "Davis County"
  | "Statewide Utah";

export const UTAH_COVERED_COUNTIES: readonly UtahCoveredCounty[] = [
  "Utah County",
  "Salt Lake County",
  "Weber County",
  "Davis County",
  "Statewide Utah",
] as const;

export type UtahResourceDomain =
  | "AA_MEETING"
  | "NA_MEETING"
  | "CA_MEETING"
  | "PEER_RECOVERY"
  | "HOUSING_SHELTER"
  | "WORKFORCE_EMPLOYMENT"
  | "TRANSPORTATION"
  | "BENEFITS_ENROLLMENT"
  | "LEGAL_AID_REENTRY";

export interface UtahResourceRecord {
  source_id: string;
  organization: string;
  resource_type: UtahResourceDomain;
  county: UtahCoveredCounty;
  city: string;
  address: string;
  timezone: "America/Denver";
  day: string;
  start_time: string;
  end_time: string;
  eligibility: string;
  accessibility: string;
  cost: string;
  source_url: string;
  last_checked_at: string;
  last_confirmed_at: string;
  content_hash?: string;
  record_status: "ACTIVE" | "SOFT_DEACTIVATED" | "NEEDS_VERIFICATION";
  is_active: boolean;
}

export interface UserSavedResourceSelection {
  userId: string;
  source_id: string;
  savedDay: string;
  savedStartTime: string;
  savedAddress: string;
}

export interface SavedResourceChangeAlert {
  userId: string;
  source_id: string;
  previousSchedule: string;
  updatedSchedule: string;
  requiresUserConfirmation: true;
  silentlyOverwritten: false;
}

export interface MonthlyUtahResourceSyncReport {
  added: UtahResourceRecord[];
  updated: UtahResourceRecord[];
  unchangedCount: number;
  softDeactivated: UtahResourceRecord[];
  hardDeletedCount: 0;
  userChangeAlerts: SavedResourceChangeAlert[];
  column2PublicDiscoveryIsolated: true;
}

export function computeUtahResourceContentHash(
  record: Omit<UtahResourceRecord, "content_hash" | "last_checked_at" | "last_confirmed_at" | "record_status" | "is_active">,
): string {
  const canonical = [
    record.source_id,
    record.organization,
    record.resource_type,
    record.county,
    record.city,
    record.address,
    record.day,
    record.start_time,
    record.end_time,
    record.eligibility,
    record.accessibility,
    record.cost,
    record.source_url,
  ]
    .map((v) => String(v ?? "").trim())
    .join("|");

  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

/**
 * Executes a monthly differential refresh of Utah AA/NA/CA and reentry resources:
 * - Computes SHA-256 content_hash per record
 * - Only updates changed or newly added rows
 * - Soft-deactivates missing rows (is_active = false) instead of hard-deleting
 * - Never silently overwrites a user's saved meeting choice; generates a confirmation alert
 */
export function runMonthlyUtahResourceDifferentialSync(input: {
  existingRecords: UtahResourceRecord[];
  incomingScrapedRecords: UtahResourceRecord[];
  userSavedSelections?: UserSavedResourceSelection[];
  syncedAtIso?: string;
}): MonthlyUtahResourceSyncReport {
  const syncedAt = input.syncedAtIso ?? new Date().toISOString();
  const existingById = new Map<string, UtahResourceRecord>();
  for (const existing of input.existingRecords) {
    existingById.set(existing.source_id, existing);
  }

  const incomingIds = new Set<string>();
  const added: UtahResourceRecord[] = [];
  const updated: UtahResourceRecord[] = [];
  let unchangedCount = 0;

  for (const incoming of input.incomingScrapedRecords) {
    incomingIds.add(incoming.source_id);
    const nextHash = computeUtahResourceContentHash(incoming);
    const normalizedIncoming: UtahResourceRecord = {
      ...incoming,
      content_hash: nextHash,
      last_checked_at: syncedAt,
      last_confirmed_at: syncedAt,
      record_status: "ACTIVE",
      is_active: true,
    };

    const prev = existingById.get(incoming.source_id);
    if (!prev) {
      added.push(normalizedIncoming);
      continue;
    }

    const prevHash = prev.content_hash ?? computeUtahResourceContentHash(prev);
    if (prevHash !== nextHash || !prev.is_active) {
      updated.push(normalizedIncoming);
    } else {
      unchangedCount += 1;
    }
  }

  const softDeactivated: UtahResourceRecord[] = [];
  for (const prev of input.existingRecords) {
    if (!incomingIds.has(prev.source_id) && prev.is_active) {
      softDeactivated.push({
        ...prev,
        last_checked_at: syncedAt,
        record_status: "SOFT_DEACTIVATED",
        is_active: false,
      });
    }
  }

  const userChangeAlerts: SavedResourceChangeAlert[] = [];
  const updatedById = new Map(updated.map((r) => [r.source_id, r]));
  const deactivatedById = new Map(softDeactivated.map((r) => [r.source_id, r]));

  for (const sel of input.userSavedSelections ?? []) {
    const changed = updatedById.get(sel.source_id);
    if (
      changed &&
      (changed.day !== sel.savedDay ||
        changed.start_time !== sel.savedStartTime ||
        changed.address !== sel.savedAddress)
    ) {
      userChangeAlerts.push({
        userId: sel.userId,
        source_id: sel.source_id,
        previousSchedule: `${sel.savedDay} ${sel.savedStartTime} @ ${sel.savedAddress}`,
        updatedSchedule: `${changed.day} ${changed.start_time} @ ${changed.address}`,
        requiresUserConfirmation: true,
        silentlyOverwritten: false,
      });
    }

    const deact = deactivatedById.get(sel.source_id);
    if (deact) {
      userChangeAlerts.push({
        userId: sel.userId,
        source_id: sel.source_id,
        previousSchedule: `${sel.savedDay} ${sel.savedStartTime} @ ${sel.savedAddress}`,
        updatedSchedule: "SOFT_DEACTIVATED — schedule no longer listed at source",
        requiresUserConfirmation: true,
        silentlyOverwritten: false,
      });
    }
  }

  return {
    added,
    updated,
    unchangedCount,
    softDeactivated,
    hardDeletedCount: 0,
    userChangeAlerts,
    column2PublicDiscoveryIsolated: true,
  };
}

// ============================================================================
// 3. PHASE 5 — THE FORM X -> FORM Z CROSS-FORM REUSE ENGINE
// ============================================================================

export type CanonicalPrivacyScope =
  | "general_reentry"
  | "employment"
  | "benefits"
  | "housing"
  | "recovery_core"
  | "private";

export interface CanonicalVerifiedFact {
  user_id: string;
  fact_id: string;
  fact_key: string;
  fact_type: string;
  value: string;
  source_form: string; // e.g. "Form X"
  context_tag: string; // e.g. "Utah Workforce Application"
  verification_status: "self_reported" | "user_confirmed" | "verified_document";
  confidence: number;
  created_at: string;
  verified_at: string;
  expires_at: string | null;
  privacy_scope: CanonicalPrivacyScope;
  permitted_uses: CanonicalPrivacyScope[];
  consent_reference: string;
  related_goal_ids: string[];
  related_obstacle_ids: string[];
}

export interface TargetFormFieldRequest {
  target_form_id: string; // e.g. "Form Z"
  target_context_scope: CanonicalPrivacyScope;
  field_key: string;
  proposed_override_value?: string;
}

export type ThreeWayFieldTriageAction =
  | "AUTO_FILL_AND_CONFIRM"
  | "CONFLICT_DELTA_PROMPT"
  | "MISSING_OR_STALE_PROMPT"
  | "BLOCKED_BY_PRIVACY_MEMBRANE";

export interface CrossFormFieldEvaluation {
  field_key: string;
  target_form_id: string;
  triageAction: ThreeWayFieldTriageAction;
  prefilledValue: string | null;
  provenanceBadge: string | null;
  conflictDeltaDetail: string | null;
  requiresUserConfirmationBeforeSubmit: true;
  autoSubmitPermitted: false;
}

/**
 * Evaluates whether a canonical fact captured in Form X for context Y can be
 * offered to prefill Form Z tomorrow without re-asking the user from scratch.
 */
export function evaluateCrossFormFieldReuse(input: {
  existingFacts: CanonicalVerifiedFact[];
  targetField: TargetFormFieldRequest;
  nowIso?: string;
}): CrossFormFieldEvaluation {
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());
  const match = input.existingFacts.find((f) => f.fact_key === input.targetField.field_key);

  if (!match) {
    return {
      field_key: input.targetField.field_key,
      target_form_id: input.targetField.target_form_id,
      triageAction: "MISSING_OR_STALE_PROMPT",
      prefilledValue: null,
      provenanceBadge: null,
      conflictDeltaDetail: null,
      requiresUserConfirmationBeforeSubmit: true,
      autoSubmitPermitted: false,
    };
  }

  // Never reuse protected information across contexts merely because field names match
  if (
    match.privacy_scope === "recovery_core" ||
    match.privacy_scope === "private" ||
    !match.permitted_uses.includes(input.targetField.target_context_scope)
  ) {
    return {
      field_key: input.targetField.field_key,
      target_form_id: input.targetField.target_form_id,
      triageAction: "BLOCKED_BY_PRIVACY_MEMBRANE",
      prefilledValue: null,
      provenanceBadge: null,
      conflictDeltaDetail: `Field "${match.fact_key}" from ${match.source_form} is scoped to "${match.privacy_scope}" and cannot be auto-reused in "${input.targetField.target_context_scope}".`,
      requiresUserConfirmationBeforeSubmit: true,
      autoSubmitPermitted: false,
    };
  }

  // Check staleness / expiration
  if (match.expires_at) {
    const expMs = Date.parse(match.expires_at);
    if (Number.isFinite(expMs) && nowMs > expMs) {
      return {
        field_key: input.targetField.field_key,
        target_form_id: input.targetField.target_form_id,
        triageAction: "MISSING_OR_STALE_PROMPT",
        prefilledValue: null,
        provenanceBadge: `Expired fact from ${match.source_form} — please re-verify`,
        conflictDeltaDetail: null,
        requiresUserConfirmationBeforeSubmit: true,
        autoSubmitPermitted: false,
      };
    }
  }

  // Check if Form Z or the user implies a different value/scope delta
  if (
    typeof input.targetField.proposed_override_value === "string" &&
    input.targetField.proposed_override_value.trim().length > 0 &&
    input.targetField.proposed_override_value.trim() !== match.value.trim()
  ) {
    return {
      field_key: input.targetField.field_key,
      target_form_id: input.targetField.target_form_id,
      triageAction: "CONFLICT_DELTA_PROMPT",
      prefilledValue: input.targetField.proposed_override_value.trim(),
      provenanceBadge: `Carried from ${match.source_form} (${match.context_tag}) — delta detected`,
      conflictDeltaDetail: `${match.source_form} recorded "${match.value}", while ${input.targetField.target_form_id} has "${input.targetField.proposed_override_value.trim()}". Confirm whether to update canonical fact.`,
      requiresUserConfirmationBeforeSubmit: true,
      autoSubmitPermitted: false,
    };
  }

  return {
    field_key: input.targetField.field_key,
    target_form_id: input.targetField.target_form_id,
    triageAction: "AUTO_FILL_AND_CONFIRM",
    prefilledValue: match.value,
    provenanceBadge: `Carried from ${match.source_form} — verify still accurate`,
    conflictDeltaDetail: null,
    requiresUserConfirmationBeforeSubmit: true,
    autoSubmitPermitted: false,
  };
}

// ============================================================================
// 4. FM COMMAND SCHEMA v1.0 — OPERATION MELON ROTATION (PINTEREST TRIAD)
// ============================================================================

export type MelonClawRole =
  | "KIRK_GOVERNOR"
  | "SPARKY_ORCHESTRATOR"
  | "CLAW_1_SCOUT_OODA"
  | "CLAW_2_PATRIARCH_INTAKE"
  | "CLAW_3_OPTIMIZER_VERIFICATION";

export type MelonTaskStatus =
  | "QUEUED"
  | "RUNNING"
  | "BLOCKED"
  | "REVIEW_REQUIRED"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export interface MelonWorksheetConcept {
  id: string;
  laneId: "LANE_001_FAMILY_SUPPORT_WORKSHEETS";
  title: string;
  subtitle: string;
  pinDimensions: "1000x1500_2_3_VERTICAL";
}

export const LANE_001_FAMILY_WORKSHEETS: readonly MelonWorksheetConcept[] = [
  {
    id: "ws-first-72-hours-home",
    laneId: "LANE_001_FAMILY_SUPPORT_WORKSHEETS",
    title: "First 72 Hours Home",
    subtitle: "A practical reentry readiness checklist for families",
    pinDimensions: "1000x1500_2_3_VERTICAL",
  },
  {
    id: "ws-family-reentry-calendar",
    laneId: "LANE_001_FAMILY_SUPPORT_WORKSHEETS",
    title: "Our Family's Reentry Calendar",
    subtitle: "Appointments, transportation, deadlines, and support responsibilities",
    pinDimensions: "1000x1500_2_3_VERTICAL",
  },
  {
    id: "ws-fresh-start-budget",
    laneId: "LANE_001_FAMILY_SUPPORT_WORKSHEETS",
    title: "The Fresh Start Budget",
    subtitle: "Housing, food, transportation, documents, and essential expenses",
    pinDimensions: "1000x1500_2_3_VERTICAL",
  },
] as const;

export interface CommercialSpawnGateInput {
  currentDepth: number; // Depth 0 = Root, Depth 1 = Primary Claws, Depth 2 = Bounded Workers
  targetDepth: number;
  activeWorkerSlotsForParent: number;
  paidTransactionsRecorded: number;
  utmAttributionVerified: boolean;
  paymentSettledAndNotRefunded: boolean;
  isTestOrSelfPurchase: boolean;
  kirkExplicitlyApproved: boolean;
}

export interface CommercialSpawnGateDecision {
  allowedToSpawn: boolean;
  blockingReasons: string[];
  terminalDepthLimitEnforced: true;
  membraneIsolatedFromMarketingClaws: true;
}

/**
 * Enforces Article II & Article V of FM Command Schema v1.0 ("Operation Melon Rotation"):
 * - Max depth is Depth 2 (Depth 3 autonomous spawning is strictly forbidden).
 * - Each primary Claw has at most 3 bounded worker slots.
 * - No lane can spawn to depth +1 until Optimizer verifies at least 1 genuine, settled,
 *   non-refunded attributed sale via UTM AND Kirk explicitly approves.
 */
export function evaluateCommercialSpawnGate(
  input: CommercialSpawnGateInput,
): CommercialSpawnGateDecision {
  const blockingReasons: string[] = [];

  if (input.targetDepth >= 3) {
    blockingReasons.push(
      "ARTICLE_II_DEPTH_3_FORBIDDEN: Autonomous spawning terminates at Depth 2.",
    );
  }

  if (input.activeWorkerSlotsForParent >= 3) {
    blockingReasons.push(
      "ARTICLE_II_MAX_3_WORKER_SLOTS: Every primary Claw is capped at 3 bounded worker slots.",
    );
  }

  if (input.paidTransactionsRecorded < 1) {
    blockingReasons.push(
      "ARTICLE_V_NO_PAID_TRANSACTION: At least 1 genuine paid transaction is required before expansion.",
    );
  }

  if (!input.utmAttributionVerified) {
    blockingReasons.push(
      "ARTICLE_V_UNCERTAIN_ATTRIBUTION: Spawn gate fails closed when UTM attribution is unverified.",
    );
  }

  if (!input.paymentSettledAndNotRefunded) {
    blockingReasons.push(
      "ARTICLE_V_UNSETTLED_OR_REFUNDED: Payment settlement and non-refund status must be verified.",
    );
  }

  if (input.isTestOrSelfPurchase) {
    blockingReasons.push(
      "ARTICLE_V_TEST_OR_SELF_PURCHASE: Test transactions and self-purchases cannot unlock a spawn gate.",
    );
  }

  if (!input.kirkExplicitlyApproved) {
    blockingReasons.push(
      "ARTICLE_I_KIRK_AUTHORITY_REQUIRED: Only Kirk can authorize a lane expansion or account spawn.",
    );
  }

  return {
    allowedToSpawn: blockingReasons.length === 0,
    blockingReasons,
    terminalDepthLimitEnforced: true,
    membraneIsolatedFromMarketingClaws: true,
  };
}
