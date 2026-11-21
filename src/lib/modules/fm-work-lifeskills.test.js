const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  FM_WORK_MODULES,
  FM_WORK_TRACKS,
  FM_WORK_MOTIVATION_MODES,
  getFMWorkModuleById,
  resolveFMWorkLookupPayload,
  evaluateFMWorkModuleSubmission,
} = loadTypeScriptModule("./fm-work-lifeskills.ts", __dirname);

test("1. All 14 FM Work Life Skills & Hacks modules and 2 Triage Tracks load with 4 motivational modes", () => {
  assert.equal(FM_WORK_MODULES.length, 14);
  assert.ok(FM_WORK_TRACKS.FINANCIAL_BALLAST);
  assert.ok(FM_WORK_TRACKS.FM_WORK_STABILITY);
  assert.equal(
    FM_WORK_TRACKS.FINANCIAL_BALLAST.signatureModel.breakdown.length,
    5,
  );
  assert.equal(Object.keys(FM_WORK_MOTIVATION_MODES).length, 4);

  const expectedSlugs = [
    "relationships",
    "communication",
    "integrity",
    "accountability",
    "responsibility",
    "love",
    "learning",
    "life-balance",
    "relapse",
    "apology-and-amends",
    "managing-stress",
    "manipulation",
    "apathy",
    "resentments",
  ];

  assert.deepEqual(
    FM_WORK_MODULES.map((m) => m.slug),
    expectedSlugs,
  );

  for (const mod of FM_WORK_MODULES) {
    assert.ok(mod.part1.hackSteps.length >= 3);
    assert.ok(mod.part2.hackSteps.length >= 3);
    assert.ok(mod.part3.motivationLookups.CHANGE_THE_WORLD.length > 20);
    assert.ok(mod.part3.motivationLookups.BUILD_AN_EMPIRE.length > 20);
    assert.ok(mod.part3.motivationLookups.CONQUER_YESTERDAY.length > 20);
    assert.ok(mod.part3.motivationLookups.DARKCROWN.length > 20);
    assert.match(mod.part3.citation.url, /^https:\/\//);
  }
});

test("2. Lightweight Lookup Payload Router resolves motivation mode and triggers 90s High-Gravity Grounding Interrupt on red/black or threatDial >= 8", () => {
  const calmResolution = resolveFMWorkLookupPayload({
    userId: "user-101",
    track: "FINANCIAL_BALLAST",
    urgencyBand: "green",
    threatDial: 3,
    motivationMode: "BUILD_AN_EMPIRE",
    activeModuleId: "fm-work-05-responsibility",
    partIndex: 3,
    quarantineFlag: false,
  });

  assert.equal(calmResolution.highGravityInterrupt, null);
  assert.equal(calmResolution.module.moduleNumber, 5);
  assert.match(calmResolution.selectedMotivationCopy, /Sovereignty is built/i);
  assert.equal(calmResolution.activePartContent.partIndex, 3);

  const highGravityResolution = resolveFMWorkLookupPayload({
    userId: "user-101",
    track: "FM_WORK_STABILITY",
    urgencyBand: "red",
    threatDial: 9,
    motivationMode: "DARKCROWN",
    activeModuleId: "fm-work-11-managing-stress",
    partIndex: 1,
    quarantineFlag: true,
  });

  assert.ok(highGravityResolution.highGravityInterrupt);
  assert.equal(highGravityResolution.highGravityInterrupt.active, true);
  assert.equal(highGravityResolution.highGravityInterrupt.durationSeconds, 90);
  assert.equal(highGravityResolution.highGravityInterrupt.steps.length, 3);
  assert.match(
    highGravityResolution.highGravityInterrupt.corruptedStateQuarantineNote,
    /frozen and protected/i,
  );
});

test("3. INV-MEMBRANE-ISOLATION & INV-WARRANT-SAFE-FLUSH: open-case reflections flush immediately and raw reflections never cross membrane", () => {
  const openCaseEval = evaluateFMWorkModuleSubmission({
    userId: "user-open-case",
    moduleId: "fm-work-09-relapse",
    motivationMode: "CONQUER_YESTERDAY",
    rawReflectionText:
      "I have an open case and detectives are asking about an active investigation before trial.",
    shareProofExternally: true,
    userCopyDeliveredFirst: true,
    artifactConsentId: "consent-open-case",
  });

  assert.equal(openCaseEval.warrantSafeFlush.flushed, true);
  assert.match(
    openCaseEval.warrantSafeFlush.persistedReflectionText,
    /FLUSHED BY FM WARRANT-SAFE POLICY/,
  );
  assert.ok(openCaseEval.pendingChargePlaceholder);
  assert.equal(openCaseEval.pendingChargePlaceholder.storedFactsCount, 0);
  assert.equal(openCaseEval.PendingChargePlaceholder, undefined);
  // Even though shareProofExternally was true, flushing blocks external export and publication
  assert.equal(
    openCaseEval.membraneBoundary.approvedForExternalExport.length,
    0,
  );
  assert.equal(openCaseEval.publicationReceipt, null);
});

test("4. INV-USER-COPY-FIRST & INV-CONSENT-PER-ARTIFACT: clean module proof share enforces user copy delivery and single-artifact consent while keeping raw reflection in recovery_core", () => {
  const mod = getFMWorkModuleById("fm-work-14-resentments");
  assert.equal(mod.slug, "resentments");

  // Missing userCopyDeliveredFirst must throw H2
  assert.throws(() => {
    evaluateFMWorkModuleSubmission({
      userId: "user-clean",
      moduleId: "fm-work-14-resentments",
      motivationMode: "CHANGE_THE_WORLD",
      rawReflectionText:
        "I am cutting off the grudge and putting 2 hours into my trade study tonight.",
      shareProofExternally: true,
      userCopyDeliveredFirst: false,
      artifactConsentId: "consent-14",
    });
  }, /sent their own copy/i);

  // Valid userCopyDeliveredFirst + artifactConsentId succeeds, exports only the neutral proof blurb, and blocks raw reflection
  const validEval = evaluateFMWorkModuleSubmission({
    userId: "user-clean",
    moduleId: "fm-work-14-resentments",
    motivationMode: "CHANGE_THE_WORLD",
    rawReflectionText:
      "I am cutting off the grudge and putting 2 hours into my trade study tonight.",
    shareProofExternally: true,
    userCopyDeliveredFirst: true,
    artifactConsentId: "consent-14-valid",
  });

  assert.equal(validEval.warrantSafeFlush.flushed, false);
  assert.equal(validEval.membraneBoundary.approvedForExternalExport.length, 1);
  assert.equal(
    validEval.membraneBoundary.approvedForExternalExport[0].id,
    "fm-work-14-resentments-proof-blurb",
  );
  assert.equal(validEval.membraneBoundary.blockedSignals.length, 1);
  assert.equal(
    validEval.membraneBoundary.blockedSignals[0].id,
    "fm-work-14-resentments-raw-reflection",
  );
  assert.equal(
    validEval.membraneBoundary.blockedSignals[0].reason,
    "RECOVERY_CORE_VAULT_LOCKED",
  );
  assert.ok(validEval.publicationReceipt);
  assert.equal(validEval.publicationReceipt.status, "approved");
});
