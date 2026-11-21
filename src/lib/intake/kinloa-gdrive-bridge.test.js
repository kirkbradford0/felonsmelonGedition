const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  KINLOA_STAGING_ACCOUNT,
  KIRK_PRIMARY_PLACEMENT_FOLDER,
  buildKinloaStagingManifest,
  promoteKinloaStagingToPrimaryDrive,
} = loadTypeScriptModule("./kinloa-gdrive-bridge.ts", __dirname);

test("1. Hop 1 -> Hop 2 promotes valid BS4 manifest from kinloaslate@gmail.com GDrive to Kirk Primary GDrive with SHA-256 verification", () => {
  const manifest = buildKinloaStagingManifest({
    manifestId: "ut-docket-batch-2026-11-21",
    userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
    rateLimitMs: 1500,
    respectRobots: true,
    commercialUseAllowedBySourceTos: true,
    scrapedAtIso: "2026-11-21T12:00:00Z",
    items: [
      {
        itemId: "ut-cit-001",
        sourceId: "src-utah-public-calendar",
        sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
        jurisdiction: "UT",
        docketOrCitationRef: "UT-26-CT-1042",
        extractedTitle: "Public Citation Calendar Entry",
        extractedDispositionText: "Pending Initial Appearance",
        eventDateIso: "2026-11-18",
        offenseClassText: "Class B Misdemeanor Citation",
        rawHtmlSnippet: "<tr class='docket-row'><td>UT-26-CT-1042</td></tr>",
        containsHarvestedThirdPartyEmail: false,
        recommendedFreeKitCode: "FK2",
        placementTarget: "STEP_1_FREE_KIT_OUTREACH_QUEUE",
      },
    ],
  });

  assert.equal(manifest.stagingAccount, KINLOA_STAGING_ACCOUNT);
  assert.match(manifest.payloadSha256, /^[a-f0-9]{64}$/);

  const promoted = promoteKinloaStagingToPrimaryDrive(manifest, "2026-11-21T12:05:00Z");
  assert.equal(promoted.ok, true);
  assert.equal(promoted.status, "PROMOTED_TO_PRIMARY_GDRIVE");
  assert.equal(
    promoted.placementBundle.destinationDriveFolder,
    KIRK_PRIMARY_PLACEMENT_FOLDER,
  );
  assert.equal(promoted.placementBundle.requiresKirkOutreachApproval, true);
  assert.equal(promoted.placementBundle.approvedItems.length, 1);
  assert.equal(promoted.placementBundle.quarantinedItems.length, 0);
});

test("2. Hop 2 quarantines manifests that violate rateLimitMs < 1000, robots.txt, denylist, or 15 U.S.C. 7704 email harvesting", () => {
  const aggressiveManifest = buildKinloaStagingManifest({
    manifestId: "bad-batch",
    userAgent: "FelonsMelonPublicRecordBot/2.0",
    rateLimitMs: 200, // violation: < 1000ms
    respectRobots: false, // violation
    commercialUseAllowedBySourceTos: false, // violation
    scrapedAtIso: "2026-11-21T12:00:00Z",
    items: [],
  });

  const blocked = promoteKinloaStagingToPrimaryDrive(aggressiveManifest);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, "QUARANTINED_IN_KINLOA_GDRIVE");
  assert.equal(blocked.rejectionReasons.length, 3);

  // Valid manifest header, but one item contains harvested third-party email -> item is quarantined while clean item promotes
  const mixedManifest = buildKinloaStagingManifest({
    manifestId: "mixed-batch",
    userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
    rateLimitMs: 1200,
    respectRobots: true,
    commercialUseAllowedBySourceTos: true,
    scrapedAtIso: "2026-11-21T12:00:00Z",
    items: [
      {
        itemId: "clean-item",
        sourceId: "src-utah-courts",
        sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
        jurisdiction: "UT",
        docketOrCitationRef: "UT-26-CR-01",
        extractedTitle: "Clean Docket Item",
        extractedDispositionText: "Dismissed",
        eventDateIso: "2018-04-01",
        offenseClassText: "Misdemeanor",
        rawHtmlSnippet: "<div>Dismissed</div>",
        containsHarvestedThirdPartyEmail: false,
        recommendedFreeKitCode: "FK1",
        placementTarget: "COLUMN_2_PUBLIC_SCAN_INDEX",
      },
      {
        itemId: "harvested-email-item",
        sourceId: "src-utah-courts",
        sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
        jurisdiction: "UT",
        docketOrCitationRef: "UT-26-CR-02",
        extractedTitle: "Harvested Contact Item",
        extractedDispositionText: null,
        eventDateIso: null,
        offenseClassText: null,
        rawHtmlSnippet: "<div>person@example.com</div>",
        containsHarvestedThirdPartyEmail: true,
        recommendedFreeKitCode: "FK2",
        placementTarget: "STEP_1_FREE_KIT_OUTREACH_QUEUE",
      },
    ],
  });

  const mixedResult = promoteKinloaStagingToPrimaryDrive(mixedManifest);
  assert.equal(mixedResult.ok, true);
  assert.equal(mixedResult.placementBundle.approvedItems.length, 1);
  assert.equal(mixedResult.placementBundle.approvedItems[0].itemId, "clean-item");
  assert.equal(mixedResult.placementBundle.quarantinedItems.length, 1);
  assert.equal(
    mixedResult.placementBundle.quarantinedItems[0].itemId,
    "harvested-email-item",
  );
});
