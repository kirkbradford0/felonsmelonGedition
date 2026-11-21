const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  KINLOA_STAGING_ACCOUNT,
  KIRK_PRIMARY_PLACEMENT_FOLDER,
  buildKinloaStagingManifest,
  promoteKinloaStagingToPrimaryDrive,
  verifyWhiteLabelLetterAgainstLegwork,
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

test("3. PinsForCons & White-Label Mail Pre-Send Legwork Gate roots out fabricated claims and #4937 no-contact violations before sending", () => {
  const manifest = buildKinloaStagingManifest({
    manifestId: "ut-conviction-legwork",
    userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
    rateLimitMs: 1200,
    respectRobots: true,
    commercialUseAllowedBySourceTos: true,
    scrapedAtIso: "2026-11-21T12:00:00Z",
    items: [
      {
        itemId: "rec-conv-1",
        sourceId: "src-utah-courts-24-cr-00814",
        sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
        jurisdiction: "UT",
        docketOrCitationRef: "24-CR-00814",
        extractedTitle: "State v. Subject",
        extractedDispositionText: "Plea Guilty — Judgment of Conviction",
        eventDateIso: "2024-02-19",
        offenseClassText: "Class A Misdemeanor",
        rawHtmlSnippet: "<div>Plea Guilty</div>",
        containsHarvestedThirdPartyEmail: false,
        recommendedFreeKitCode: "FK1",
        placementTarget: "COLUMN_2_PUBLIC_SCAN_INDEX",
      },
    ],
  });
  const promoted = promoteKinloaStagingToPrimaryDrive(manifest);

  // A. Someone tries to make shit up ("all charges were dismissed / never convicted") -> HOLD_FABRICATION_DETECTED
  const fabricatedLetter = verifyWhiteLabelLetterAgainstLegwork({
    letter: {
      msgId: "msg-fab-01",
      channel: "white_label_print_mail",
      senderUserId: "user-1",
      recipientName: "Hiring Manager",
      recipientRelationship: "employer",
      subject: "Background Disclosure",
      bodyText:
        "I am writing to confirm that all charges were dismissed and I was never convicted.",
    },
    verifiedPlacementBundle: promoted.placementBundle,
  });

  assert.equal(fabricatedLetter.allowWhiteLabelSend, false);
  assert.equal(fabricatedLetter.status, "HOLD_FABRICATION_DETECTED");
  assert.equal(fabricatedLetter.discrepanciesRootedOut.length, 2);

  // B. Someone tries to mail a PinsForCons card or white-label letter to a spouse under #4937 active no-contact order -> BLOCKED
  const prohibitedContactMail = verifyWhiteLabelLetterAgainstLegwork({
    letter: {
      msgId: "msg-nco-01",
      channel: "pins_for_cons_card",
      senderUserId: "user-1",
      recipientName: "Protected Spouse",
      recipientRelationship: "spouse_or_ex",
      subject: "Thinking of you",
      bodyText: "Please forgive me, I want to come home.",
    },
    verifiedPlacementBundle: promoted.placementBundle,
  });

  assert.equal(prohibitedContactMail.allowWhiteLabelSend, false);
  assert.equal(prohibitedContactMail.status, "BLOCKED_NO_CONTACT_ORDER_4937");

  // C. Honest, accountable letter matching the legwork -> CLEARED_BY_LEGWORK
  const honestLetter = verifyWhiteLabelLetterAgainstLegwork({
    letter: {
      msgId: "msg-clean-01",
      channel: "white_label_print_mail",
      senderUserId: "user-1",
      recipientName: "Hiring Manager",
      recipientRelationship: "employer",
      subject: "Accountability & Work Readiness Packet",
      bodyText:
        "In February 2024 I entered a guilty plea to an amended misdemeanor, completed my supervision requirements, and have maintained 100% shift attendance.",
    },
    verifiedPlacementBundle: promoted.placementBundle,
  });

  assert.equal(honestLetter.allowWhiteLabelSend, true);
  assert.equal(honestLetter.status, "CLEARED_BY_LEGWORK");
  assert.equal(honestLetter.discrepanciesRootedOut.length, 0);
});
