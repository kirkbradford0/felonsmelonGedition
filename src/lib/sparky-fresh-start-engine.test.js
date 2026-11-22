const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const engine = loadTypeScriptModule("./sparky-fresh-start-engine.ts", __dirname);

test("Phase 1: Seven Fresh Start Benefits preserve verified treatment achievements across employment setbacks", () => {
  assert.equal(engine.SEVEN_FRESH_START_BENEFITS.length, 7);

  const result = engine.evaluateFreshStartBenefitState({
    achievements: [
      {
        achievementId: "ach-hope-21m",
        domain: "recognition_of_progress",
        title: "21 months HOPE inpatient + 3 months IOP + 3 months GOP completed",
        provenance: "verified",
        completedAtIso: "2026-11-01T00:00:00.000Z",
      },
    ],
    obstacles: [
      {
        obstacleId: "obs-job-loss",
        domain: "financial_breathing_room",
        description: "Employment disruption near treatment graduation",
        isExternalSetback: true,
      },
    ],
  });

  assert.equal(result.achievementsErasedBySetback, 0);
  assert.equal(result.visibleInstabilityConfusedWithLackOfProgress, false);
  assert.equal(result.preservedAchievements.length, 1);
  assert.equal(result.nextRecommendedDomain, "financial_breathing_room");
});

test("Phase 4: Utah Resource Intelligence System runs monthly content-hash diff, soft-deactivates removed meetings, and alerts on user-saved meeting changes without silent overwrite", () => {
  assert.deepEqual(engine.UTAH_COVERED_COUNTIES, [
    "Utah County",
    "Salt Lake County",
    "Weber County",
    "Davis County",
    "Statewide Utah",
  ]);

  const baseMeeting = {
    source_id: "utah-aa-provo-001",
    organization: "Provo Alano Club",
    resource_type: "AA_MEETING",
    county: "Utah County",
    city: "Provo",
    address: "155 W 200 N, Provo, UT",
    timezone: "America/Denver",
    day: "Monday",
    start_time: "19:00",
    end_time: "20:00",
    eligibility: "Open",
    accessibility: "Wheelchair accessible",
    cost: "Free",
    source_url: "https://utahaa.org/provo-001",
    last_checked_at: "2026-10-01T00:00:00.000Z",
    last_confirmed_at: "2026-10-01T00:00:00.000Z",
    record_status: "ACTIVE",
    is_active: true,
  };

  const slcMeeting = {
    ...baseMeeting,
    source_id: "slc-na-002",
    organization: "Salt Lake Fellowship Hall",
    resource_type: "NA_MEETING",
    county: "Salt Lake County",
    city: "Salt Lake City",
    address: "400 S State St, SLC, UT",
  };

  const report = engine.runMonthlyUtahResourceDifferentialSync({
    existingRecords: [baseMeeting, slcMeeting],
    incomingScrapedRecords: [
      {
        ...baseMeeting,
        start_time: "19:30", // Schedule shifted by 30 minutes
      },
      {
        ...baseMeeting,
        source_id: "weber-ca-003",
        organization: "Ogden Recovery Center",
        resource_type: "CA_MEETING",
        county: "Weber County",
        city: "Ogden",
        address: "2400 Washington Blvd, Ogden, UT",
      },
    ],
    userSavedSelections: [
      {
        userId: "user-kirk-001",
        source_id: "utah-aa-provo-001",
        savedDay: "Monday",
        savedStartTime: "19:00",
        savedAddress: "155 W 200 N, Provo, UT",
      },
    ],
    syncedAtIso: "2026-11-01T03:00:00.000Z",
  });

  assert.equal(report.added.length, 1);
  assert.equal(report.added[0].source_id, "weber-ca-003");
  assert.equal(report.updated.length, 1);
  assert.equal(report.updated[0].source_id, "utah-aa-provo-001");
  assert.equal(report.softDeactivated.length, 1);
  assert.equal(report.softDeactivated[0].source_id, "slc-na-002");
  assert.equal(report.softDeactivated[0].is_active, false);
  assert.equal(report.hardDeletedCount, 0);
  assert.equal(report.userChangeAlerts.length, 1);
  assert.equal(report.userChangeAlerts[0].silentlyOverwritten, false);
  assert.equal(report.userChangeAlerts[0].requiresUserConfirmation, true);
  assert.equal(report.column2PublicDiscoveryIsolated, true);
});

test("Phase 5: Form X -> Form Z Cross-Form Reuse Engine enforces 3-way triage UX and blocks protected recovery_core cross-context reuse", () => {
  const existingFacts = [
    {
      user_id: "user-kirk-001",
      fact_id: "fact-county-1",
      fact_key: "county_of_residence",
      fact_type: "geography",
      value: "Utah County",
      source_form: "Form X",
      context_tag: "Utah Benefits Intake",
      verification_status: "user_confirmed",
      confidence: 1.0,
      created_at: "2026-11-20T00:00:00.000Z",
      verified_at: "2026-11-20T00:00:00.000Z",
      expires_at: "2027-02-20T00:00:00.000Z",
      privacy_scope: "general_reentry",
      permitted_uses: ["general_reentry", "benefits", "employment", "housing"],
      consent_reference: "consent-001",
      related_goal_ids: ["goal-1"],
      related_obstacle_ids: ["obs-1"],
    },
    {
      user_id: "user-kirk-001",
      fact_id: "fact-recovery-1",
      fact_key: "treatment_notes",
      fact_type: "clinical",
      value: "IOP schedule notes",
      source_form: "Form X",
      context_tag: "Private Recovery",
      verification_status: "self_reported",
      confidence: 1.0,
      created_at: "2026-11-20T00:00:00.000Z",
      verified_at: "2026-11-20T00:00:00.000Z",
      expires_at: null,
      privacy_scope: "recovery_core",
      permitted_uses: ["recovery_core"],
      consent_reference: "consent-002",
      related_goal_ids: [],
      related_obstacle_ids: [],
    },
  ];

  // 1. Auto-Fill & Confirm
  const autoFill = engine.evaluateCrossFormFieldReuse({
    existingFacts,
    targetField: {
      target_form_id: "Form Z",
      target_context_scope: "employment",
      field_key: "county_of_residence",
    },
    nowIso: "2026-11-22T00:00:00.000Z",
  });
  assert.equal(autoFill.triageAction, "AUTO_FILL_AND_CONFIRM");
  assert.equal(autoFill.prefilledValue, "Utah County");
  assert.match(autoFill.provenanceBadge, /Carried from Form X — verify still accurate/);
  assert.equal(autoFill.autoSubmitPermitted, false);

  // 2. Conflict / Delta Prompt
  const delta = engine.evaluateCrossFormFieldReuse({
    existingFacts,
    targetField: {
      target_form_id: "Form Z",
      target_context_scope: "employment",
      field_key: "county_of_residence",
      proposed_override_value: "Salt Lake County",
    },
    nowIso: "2026-11-22T00:00:00.000Z",
  });
  assert.equal(delta.triageAction, "CONFLICT_DELTA_PROMPT");
  assert.equal(delta.prefilledValue, "Salt Lake County");

  // 3. Blocked by Privacy Membrane
  const blocked = engine.evaluateCrossFormFieldReuse({
    existingFacts,
    targetField: {
      target_form_id: "Form Z",
      target_context_scope: "employment",
      field_key: "treatment_notes",
    },
    nowIso: "2026-11-22T00:00:00.000Z",
  });
  assert.equal(blocked.triageAction, "BLOCKED_BY_PRIVACY_MEMBRANE");
  assert.equal(blocked.prefilledValue, null);
});

test("FM Command Schema v1.0: Operation Melon Rotation enforces 3-deep terminal spawn gate, UTM sale verification, and Kirk approval", () => {
  assert.equal(engine.LANE_001_FAMILY_WORKSHEETS.length, 3);

  const blockedDepth3 = engine.evaluateCommercialSpawnGate({
    currentDepth: 2,
    targetDepth: 3,
    activeWorkerSlotsForParent: 1,
    paidTransactionsRecorded: 5,
    utmAttributionVerified: true,
    paymentSettledAndNotRefunded: true,
    isTestOrSelfPurchase: false,
    kirkExplicitlyApproved: true,
  });
  assert.equal(blockedDepth3.allowedToSpawn, false);
  assert.ok(
    blockedDepth3.blockingReasons.some((r) => r.includes("ARTICLE_II_DEPTH_3_FORBIDDEN")),
  );

  const allowedDepth1To2 = engine.evaluateCommercialSpawnGate({
    currentDepth: 1,
    targetDepth: 2,
    activeWorkerSlotsForParent: 2,
    paidTransactionsRecorded: 1,
    utmAttributionVerified: true,
    paymentSettledAndNotRefunded: true,
    isTestOrSelfPurchase: false,
    kirkExplicitlyApproved: true,
  });
  assert.equal(allowedDepth1To2.allowedToSpawn, true);
  assert.equal(allowedDepth1To2.blockingReasons.length, 0);
});
