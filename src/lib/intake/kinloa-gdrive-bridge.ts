/**
 * KINLOA -> PRIMARY GDRIVE TWO-HOP AIR-GAPPED SCRAPER & PLACEMENT BRIDGE
 *
 * Architecture:
 *   Hop 1 (BS4 Python Scraper -> kinloaslate@gmail.com Staging GDrive):
 *     - Collects public docket, citation, or reentry resource pages using Beautiful Soup 4
 *       (`scripts/bs4_kinloa_gdrive_stage.py`).
 *     - Enforces fm-fetch.ts rules: rateLimitMs >= 1000, explicit userAgent, respectRobots === true,
 *       and SHA-256 content addressing.
 *     - Writes raw staged bundles ONLY to the isolated `kinloaslate@gmail.com` Google Drive staging
 *       folder (`KINLOA_STAGING_GDRIVE`).
 *
 *   Hop 2 (kinloaslate@gmail.com GDrive -> Validation Gate -> Kirk Primary GDrive -> FM Placement):
 *     - Verifies SHA-256 digest integrity, robots.txt clearance, and commercial-use denylist rules.
 *     - Strips any unverified or prohibited contact harvesting (15 U.S.C. 7704(b)(1)(A)(i)).
 *     - Promotes verified records to Kirk's Primary Google Drive (`KIRK_PRIMARY_GDRIVE_PLACEMENT`)
 *       and maps them into:
 *         (a) Step 1 Direct-to-User Free Kit Outreach Queue (`FK1-FK4` in `fm-outreach-queue.ts`,
 *             gated by `Needs Kirk` human review), or
 *         (b) Column 2 ("What's Out There") Public Scraper Comparison in `ThreeColumnMembraneDashboard`.
 */

import { createHash } from "node:crypto";
import { MIN_RATE_LIMIT_MS, type RawFetch } from "../fm-fetch";
import { classifyDisposition, type RawRecord } from "../fm-record-filter";
import { detectOpenCaseOrInvestigation } from "../membrane-boundary";
import {
  DEFAULT_SPARKY_CONTEXT_INDEX,
  type SparkyContextIndexEntry,
} from "../coaches/sparky-goal-alignment";

export const KINLOA_STAGING_ACCOUNT = "kinloaslate@gmail.com";
export const KINLOA_STAGING_FOLDER = "FM_01_KINLOA_BS4_STAGING_INBOX";
export const KIRK_PRIMARY_PLACEMENT_FOLDER = "FM_02_KIRK_VERIFIED_PLACEMENT_READY";
export const KINLOA_QUARANTINE_FOLDER = "FM_99_KINLOA_QUARANTINED_DROPS";

export type PlacementTarget =
  | "STEP_1_FREE_KIT_OUTREACH_QUEUE"
  | "COLUMN_2_PUBLIC_SCAN_INDEX"
  | "UTAH_REENTRY_RESOURCE_DIRECTORY";

export interface BS4ScrapedItem {
  itemId: string;
  sourceId: string;
  sourceUrl: string;
  jurisdiction: string;
  docketOrCitationRef: string;
  extractedTitle: string;
  extractedDispositionText: string | null;
  eventDateIso: string | null;
  offenseClassText: string | null;
  rawHtmlSnippet: string;
  /** Must be false: 15 U.S.C. 7704(b)(1)(A)(i) prohibits automated third-party email harvesting */
  containsHarvestedThirdPartyEmail?: boolean;
  recommendedFreeKitCode: "FK1" | "FK2" | "FK3" | "FK4";
  placementTarget: PlacementTarget;
}

export interface KinloaStagingManifest {
  manifestId: string;
  stagingAccount: typeof KINLOA_STAGING_ACCOUNT;
  stagingDriveFolder: string;
  scraperEngine: "beautifulsoup4-python";
  userAgent: string;
  rateLimitMs: number;
  respectRobots: boolean;
  commercialUseAllowedBySourceTos: boolean;
  scrapedAtIso: string;
  payloadSha256: string;
  items: BS4ScrapedItem[];
}

export interface PrimaryDrivePlacementBundle {
  placementId: string;
  sourceManifestId: string;
  promotedFromAccount: typeof KINLOA_STAGING_ACCOUNT;
  destinationDriveFolder: typeof KIRK_PRIMARY_PLACEMENT_FOLDER;
  promotedAtIso: string;
  verifiedSha256: string;
  requiresKirkOutreachApproval: true;
  approvedItems: BS4ScrapedItem[];
  quarantinedItems: Array<{ itemId: string; reason: string }>;
  column3CompatibleRecords: RawRecord[];
  rawFetchReceipt: RawFetch;
}

export function computeCanonicalItemsSha256(items: BS4ScrapedItem[]): string {
  const canonical = JSON.stringify(
    items.map((item) => ({
      itemId: item.itemId,
      sourceId: item.sourceId,
      sourceUrl: item.sourceUrl,
      docketOrCitationRef: item.docketOrCitationRef,
      extractedDispositionText: item.extractedDispositionText,
      eventDateIso: item.eventDateIso,
    })),
  );
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

/**
 * Hop 1 Builder: Creates a content-addressed staging manifest ready for
 * the `kinloaslate@gmail.com` Google Drive staging folder.
 */
export function buildKinloaStagingManifest(input: {
  manifestId: string;
  userAgent: string;
  rateLimitMs: number;
  respectRobots: boolean;
  commercialUseAllowedBySourceTos: boolean;
  scrapedAtIso: string;
  items: BS4ScrapedItem[];
}): KinloaStagingManifest {
  return {
    manifestId: input.manifestId,
    stagingAccount: KINLOA_STAGING_ACCOUNT,
    stagingDriveFolder: KINLOA_STAGING_FOLDER,
    scraperEngine: "beautifulsoup4-python",
    userAgent: input.userAgent,
    rateLimitMs: input.rateLimitMs,
    respectRobots: input.respectRobots,
    commercialUseAllowedBySourceTos: input.commercialUseAllowedBySourceTos,
    scrapedAtIso: input.scrapedAtIso,
    payloadSha256: computeCanonicalItemsSha256(input.items),
    items: input.items,
  };
}

/**
 * Hop 2 Air-Gap Gate: Validates a manifest sitting in `kinloaslate@gmail.com` Google Drive
 * before promoting it into Kirk's Primary Google Drive (`FM_02_KIRK_VERIFIED_PLACEMENT_READY`)
 * for app/marketing placement.
 */
export function promoteKinloaStagingToPrimaryDrive(
  manifest: KinloaStagingManifest,
  promotedAtIso: string = new Date().toISOString(),
): {
  ok: boolean;
  status: "PROMOTED_TO_PRIMARY_GDRIVE" | "QUARANTINED_IN_KINLOA_GDRIVE";
  rejectionReasons: string[];
  placementBundle: PrimaryDrivePlacementBundle | null;
} {
  const rejectionReasons: string[] = [];

  if (manifest.stagingAccount !== KINLOA_STAGING_ACCOUNT) {
    rejectionReasons.push(
      `Staging account must be ${KINLOA_STAGING_ACCOUNT} (received '${manifest.stagingAccount}')`,
    );
  }
  if (!manifest.userAgent || manifest.userAgent.trim().length < 8) {
    rejectionReasons.push("BS4 scraper userAgent is missing or anonymous (< 8 chars)");
  }
  if (typeof manifest.rateLimitMs !== "number" || manifest.rateLimitMs < MIN_RATE_LIMIT_MS) {
    rejectionReasons.push(
      `BS4 scraper rateLimitMs (${manifest.rateLimitMs}) is below the ${MIN_RATE_LIMIT_MS}ms polite floor`,
    );
  }
  if (manifest.respectRobots !== true) {
    rejectionReasons.push("BS4 scraper respectRobots must be literally true");
  }
  if (!manifest.commercialUseAllowedBySourceTos) {
    rejectionReasons.push(
      "Source is on the commercial-use denylist (ROSTER_COMMERCIAL_USE_DENYLIST); barred from marketing outreach",
    );
  }

  const expectedSha = computeCanonicalItemsSha256(manifest.items);
  if (manifest.payloadSha256 !== expectedSha) {
    rejectionReasons.push(
      `SHA-256 integrity mismatch between Kinloa staging manifest (${manifest.payloadSha256}) and payload (${expectedSha})`,
    );
  }

  if (rejectionReasons.length > 0) {
    return {
      ok: false,
      status: "QUARANTINED_IN_KINLOA_GDRIVE",
      rejectionReasons,
      placementBundle: null,
    };
  }

  const approvedItems: BS4ScrapedItem[] = [];
  const quarantinedItems: Array<{ itemId: string; reason: string }> = [];

  for (const item of manifest.items) {
    if (item.containsHarvestedThirdPartyEmail) {
      quarantinedItems.push({
        itemId: item.itemId,
        reason:
          "Blocked under 15 U.S.C. 7704(b)(1)(A)(i): scraped third-party email harvesting is never promoted to Primary GDrive.",
      });
      continue;
    }
    if (!item.sourceId || !/^https?:\/\//i.test(item.sourceUrl)) {
      quarantinedItems.push({
        itemId: item.itemId,
        reason: "Missing verifiable sourceId or https:// sourceUrl (war plan B5).",
      });
      continue;
    }
    approvedItems.push(item);
  }

  const column3CompatibleRecords: RawRecord[] = approvedItems.map((item) => ({
    id: item.itemId,
    sourceId: item.sourceId,
    jurisdiction: item.jurisdiction,
    eventDate: item.eventDateIso,
    disposition: item.extractedDispositionText,
    offenseClass: item.offenseClassText,
    matchConfidence: 0.9,
    sealed: false,
  }));

  const rawFetchReceipt: RawFetch = {
    sha256: expectedSha,
    sourceId: approvedItems[0]?.sourceId ?? "kinloa-bs4-batch",
    url: approvedItems[0]?.sourceUrl ?? "https://gdrive.google.com/kinloa-staging",
    fetchedAt: manifest.scrapedAtIso,
    httpStatus: 200,
    bytes: Buffer.byteLength(JSON.stringify(approvedItems), "utf8"),
    payloadPath: `gdrive://${KIRK_PRIMARY_PLACEMENT_FOLDER}/${manifest.manifestId}/${expectedSha}.json`,
  };

  return {
    ok: true,
    status: "PROMOTED_TO_PRIMARY_GDRIVE",
    rejectionReasons: [],
    placementBundle: {
      placementId: `place-${manifest.manifestId}`,
      sourceManifestId: manifest.manifestId,
      promotedFromAccount: KINLOA_STAGING_ACCOUNT,
      destinationDriveFolder: KIRK_PRIMARY_PLACEMENT_FOLDER,
      promotedAtIso,
      verifiedSha256: expectedSha,
      requiresKirkOutreachApproval: true,
      approvedItems,
      quarantinedItems,
      column3CompatibleRecords,
      rawFetchReceipt,
    },
  };
}

export function buildDefaultVerifiedPlacementBundle(): PrimaryDrivePlacementBundle {
  const manifest = buildKinloaStagingManifest({
    manifestId: "kinloa-verified-baseline-20261122",
    userAgent: "FelonsMelonKinloaBS4/2.0 (+https://felonsmelon.com/robots)",
    rateLimitMs: 1500,
    respectRobots: true,
    commercialUseAllowedBySourceTos: true,
    scrapedAtIso: "2026-11-22T00:00:00.000Z",
    items: [
      {
        itemId: "docket-utah-001",
        sourceId: "utah-district-court-public-index",
        sourceUrl: "https://www.utcourts.gov/records/docket-utah-001",
        jurisdiction: "UT",
        docketOrCitationRef: "CASE-2022-UT-4410",
        extractedTitle: "State of Utah v. Applicant",
        extractedDispositionText: "Convicted - Guilty Plea",
        eventDateIso: "2022-04-15",
        offenseClassText: "Class A Misdemeanor",
        rawHtmlSnippet: "<tr><td>Disposition: Convicted - Guilty Plea</td></tr>",
        containsHarvestedThirdPartyEmail: false,
        recommendedFreeKitCode: "FK3",
        placementTarget: "COLUMN_2_PUBLIC_SCAN_INDEX",
      },
    ],
  });
  const promoted = promoteKinloaStagingToPrimaryDrive(
    manifest,
    "2026-11-22T00:05:00.000Z",
  );
  if (!promoted.placementBundle) {
    throw new Error("Default verified placement bundle failed promotion.");
  }
  return promoted.placementBundle;
}

/* ------------------------------------------------------------------ *
 * PINSFORCONS & WHITE-LABEL MAIL PRE-SEND LEGWORK VERIFICATION GATE
 *
 * "When someone tries to make shit up, I don't send because the legwork
 *  roots it out."
 *
 * Cross-checks any outbound white-label physical letter / PinsForCons mail
 * against:
 *   1. Verified docket dispositions from the Kinloa -> Primary GDrive legwork
 *      (blocks fabricated "charges were dismissed / never convicted" claims when
 *      the verified docket disposition is a conviction).
 *   2. Context Index #4937 Active No-Contact Order (blocks physical mail to a
 *      protected person before Lob/Click2Mail ever prints a single page).
 *   3. Warrant-Safe Open-Case Flush (blocks mailing unadjudicated confessions).
 * ------------------------------------------------------------------ */

export interface WhiteLabelLetterCandidate {
  msgId: string;
  channel: "white_label_print_mail" | "pins_for_cons_card" | "court_or_employer_letter";
  senderUserId: string;
  recipientName: string;
  recipientRelationship?: "employer" | "court" | "spouse_or_ex" | "inmate" | "family" | "other";
  subject: string;
  bodyText: string;
}

export interface LegworkVerificationResult {
  allowWhiteLabelSend: boolean;
  status:
    | "CLEARED_BY_LEGWORK"
    | "HOLD_FABRICATION_DETECTED"
    | "UNCERTAINTY_PRESERVED_PENDING_REVIEW"
    | "BLOCKED_NO_CONTACT_ORDER_4937"
    | "BLOCKED_OPEN_CASE_FLUSH";
  discrepanciesRootedOut: string[];
  verifiedDocketCount: number;
  uncertaintyPreserved?: boolean;
}

const FALSE_EXONERATION_CLAIM_PATTERNS: RegExp[] = [
  /\b(all charges were dismissed|everything was dismissed|completely dismissed)\b/i,
  /\b(never convicted|no convictions? on my record|clean criminal record|zero convictions)\b/i,
  /\b(fully expunged and sealed by the court)\b/i,
];

export function verifyWhiteLabelLetterAgainstLegwork(input: {
  letter: WhiteLabelLetterCandidate;
  verifiedPlacementBundle: PrimaryDrivePlacementBundle;
  contextIndex?: SparkyContextIndexEntry[];
  recordDisputedOrUnconfirmed?: boolean;
}): LegworkVerificationResult {
  const discrepancies: string[] = [];
  const combinedText = `${input.letter.subject}\n${input.letter.bodyText}`;
  const catalog = input.contextIndex ?? DEFAULT_SPARKY_CONTEXT_INDEX;

  // 1. Check Context Index #4937 (Active No-Contact Order — never print/mail to a protected person)
  const activeNoContact = catalog.find(
    (c) => c.context_id === "4937" && c.isAdjudicatedLegalFact,
  );
  if (
    activeNoContact &&
    (input.letter.recipientRelationship === "spouse_or_ex" ||
      /\b(my wife|my ex|forgive me|take me back)\b/i.test(combinedText))
  ) {
    discrepancies.push(
      `Context #4937 Violation: Active court no-contact restriction prohibits mailing via ${input.letter.channel} (${activeNoContact.statute_reference?.citation ?? "protective order statute"}).`,
    );
    return {
      allowWhiteLabelSend: false,
      status: "BLOCKED_NO_CONTACT_ORDER_4937",
      discrepanciesRootedOut: discrepancies,
      verifiedDocketCount: input.verifiedPlacementBundle.column3CompatibleRecords.length,
    };
  }

  // 2. Check Warrant-Safe Open-Case Flush (never put unadjudicated open-case confessions in physical mail)
  const openCase = detectOpenCaseOrInvestigation(combinedText);
  if (openCase.detected) {
    discrepancies.push(
      "Warrant-Safe Open-Case Rule: Letter contains unadjudicated open-case or active-investigation admissions. Refusing to print or mail.",
    );
    return {
      allowWhiteLabelSend: false,
      status: "BLOCKED_OPEN_CASE_FLUSH",
      discrepanciesRootedOut: discrepancies,
      verifiedDocketCount: input.verifiedPlacementBundle.column3CompatibleRecords.length,
    };
  }

  // 3. Cross-check claims in letter against verified docket dispositions from Kinloa -> Primary GDrive legwork
  const verifiedRecords = input.verifiedPlacementBundle.column3CompatibleRecords;
  const hasVerifiedConviction = verifiedRecords.some(
    (rec) => classifyDisposition(rec.disposition) === "conviction",
  );

  if (hasVerifiedConviction) {
    for (const pattern of FALSE_EXONERATION_CLAIM_PATTERNS) {
      const match = combinedText.match(pattern);
      if (match) {
        if (input.recordDisputedOrUnconfirmed) {
          discrepancies.push(
            `Contradictory Evidence (Uncertainty Preserved): Member statement "${match[0]}" conflicts with public record (${input.verifiedPlacementBundle.sourceManifestId}), which is marked disputed/unconfirmed. Holding outbound letter for human review without penalizing member score.`,
          );
        } else {
          discrepancies.push(
            `Legwork Fact-Check Mismatch: Letter claims "${match[0]}", but verified docket legwork (${input.verifiedPlacementBundle.sourceManifestId}) contains an adjudicated conviction. Do not send fabricated claims.`,
          );
        }
      }
    }
  }

  if (discrepancies.length > 0) {
    if (input.recordDisputedOrUnconfirmed) {
      return {
        allowWhiteLabelSend: false,
        status: "UNCERTAINTY_PRESERVED_PENDING_REVIEW",
        discrepanciesRootedOut: discrepancies,
        verifiedDocketCount: verifiedRecords.length,
        uncertaintyPreserved: true,
      };
    }

    return {
      allowWhiteLabelSend: false,
      status: "HOLD_FABRICATION_DETECTED",
      discrepanciesRootedOut: discrepancies,
      verifiedDocketCount: verifiedRecords.length,
      uncertaintyPreserved: false,
    };
  }

  return {
    allowWhiteLabelSend: true,
    status: "CLEARED_BY_LEGWORK",
    discrepanciesRootedOut: [],
    verifiedDocketCount: verifiedRecords.length,
    uncertaintyPreserved: false,
  };
}
