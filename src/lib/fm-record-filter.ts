/**
 * fm-record-filter — deterministic classification of criminal record items.
 *
 * WAR PLAN AREA B. Pure functions. No network, no LLM, no side effects.
 * Every decision is reproducible and every output carries its reason.
 *
 * WHY THIS FILE EXISTS
 * --------------------
 * The FCRA at 15 U.S.C. 1681c(a) forbids a consumer reporting agency from
 * reporting certain items. That statute is the strongest fact in FelonsMelon's
 * entire argument, and it is also the thing every background check company
 * gets wrong at volume. This module encodes it once, in testable form, so the
 * product can show a person what may and may not legally be said about them.
 *
 * WHAT THIS FILE IS NOT
 * ---------------------
 * This is not legal advice and it is not a legal conclusion about any person.
 * It is a conservative screen that marks items for review. Where the law is
 * uncertain, it flags rather than decides. A human approves everything before
 * a user sees it. The `requiresReview` flag is not decoration.
 *
 * STATUTORY BASIS (verified 2026-10-03 against 15 U.S.C. 1681c)
 * -------------------------------------------------------------
 * 1681c(a)(2)  Civil suits, civil judgments, and records of ARREST that, from
 *              date of entry, antedate the report by more than seven years
 *              OR until the governing statute of limitations has expired,
 *              WHICHEVER IS THE LONGER PERIOD.
 * 1681c(a)(5)  Any other adverse item of information, OTHER THAN RECORDS OF
 *              CONVICTIONS of crimes, which antedates the report by more than
 *              seven years.  ->  Convictions have no federal time limit.
 * 1681c(b)     Paragraphs (1)-(5) do not apply to employment at an annual
 *              salary which equals or may reasonably be expected to equal
 *              $75,000 or more.  ->  The seven-year shield does not protect
 *              a person applying for a $75k+ job.
 */

export const SEVEN_YEARS_MS = 7 * 365.25 * 24 * 60 * 60 * 1000;

/** 15 U.S.C. 1681c(b)(3) — the employment salary threshold, in dollars. */
export const FCRA_HIGH_SALARY_THRESHOLD = 75_000;

/**
 * Minimum match confidence before an item may be shown to a user at all.
 * Below this we do not "show it with a caveat" — we route it to review.
 * A false match is the single most damaging output this system can produce.
 */
export const MIN_DISPLAY_CONFIDENCE = 0.6;

export type Disposition =
  | "conviction"
  | "nonconviction"
  | "unknown";

export type Bucket =
  | "PUBLIC_CONVICTION"
  | "PUBLIC_NONCONVICTION"
  | "NONPUBLIC"
  | "WRONG_PERSON";

export type Visibility = "PUBLIC" | "NONPUBLIC" | "SEALED" | "UNKNOWN";

export type Flag =
  | "NO_SOURCE"
  | "NO_DATE"
  | "NO_DISPOSITION"
  | "STALE"
  | "LOW_CONFIDENCE"
  | "NAME_MISMATCH"
  | "DOB_MISMATCH"
  | "SEALED"
  | "SOL_OUTLASTS_SEVEN_YEARS"
  | "HIGH_SALARY_EXEMPTION"
  | "UNREPORTABLE";

export interface Subject {
  fullName: string;
  dateOfBirth?: string | null;
  jurisdiction?: string | null;
}

export interface RawRecord {
  id: string;
  /** Provenance. A record with no source is not storable. */
  sourceId?: string | null;
  fullName?: string | null;
  dateOfBirth?: string | null;
  jurisdiction?: string | null;
  /** ISO date of the event, or of entry where the source gives entry. */
  eventDate?: string | null;
  /** Free text as written by the source, e.g. "Dismissed", "Guilty". */
  disposition?: string | null;
  offenseClass?: string | null;
  /** 0..1 from the matcher. Absent means unknown, not zero. */
  matchConfidence?: number | null;
  /** Set when a source tells us the matter is sealed or expunged. */
  sealed?: boolean | null;
  /** When the governing statute of limitations expires, if known. */
  solExpiresAt?: string | null;
  /** True for civil suits and civil judgments (1681c(a)(2) first clause). */
  civil?: boolean | null;
}

export interface FilteredRecord {
  id: string;
  bucket: Bucket;
  visibility: Visibility;
  disposition: Disposition;
  confidence: number;
  /** Whether federal law permits reporting this item today. */
  reportable: boolean;
  /** Plain-English reason. Always populated. */
  reportableReason: string;
  flags: Flag[];
  requiresReview: boolean;
  /** Deterministic summary. No model is involved in this string. */
  summary: string;
}

/* ------------------------------------------------------------------ *
 * Normalisation helpers
 * ------------------------------------------------------------------ */

const CONVICTION_PATTERNS = [
  /\bconvict/i,
  /\bguilty\b/i,
  /\bplea(d)?\s+guilty/i,
  /\bno\s+contest\b/i,
  /\bnolo\s+contendere/i,
  /\bsentenced\b/i,
  /\bjudgment\s+of\s+conviction/i,
];

const NONCONVICTION_PATTERNS = [
  /\bdismiss/i,
  /\bacquit/i,
  /\bnot\s+guilty/i,
  /\bno\s+?bill/i,
  /\bnolle\s+pros/i,
  /\bdeclined/i,
  /\bno\s+charges?\s+filed/i,
  /\bcharge[s]?\s+dropped/i,
  /\bvacat/i,
  /\bexpung/i,
  /\bsealed/i,
];

/** Deterministic. Order matters: explicit non-conviction wins over loose "guilty" text. */
export function classifyDisposition(disposition?: string | null): Disposition {
  if (!disposition || !disposition.trim()) return "unknown";
  const d = disposition.trim();
  for (const p of NONCONVICTION_PATTERNS) if (p.test(d)) return "nonconviction";
  for (const p of CONVICTION_PATTERNS) if (p.test(d)) return "conviction";
  return "unknown";
}

/** Collapse case, punctuation, and whitespace so "SMITH, John A." == "john smith". */
export function normalizeName(name?: string | null): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/[.,''`-]/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv)\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .sort()
    .join(" ");
}

export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : new Date(t);
}

/** Name-similarity as a cheap deterministic signal. Not a matcher replacement. */
export function nameSimilarity(a?: string | null, b?: string | null): number {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const sa = new Set(na.split(" "));
  const sb = new Set(nb.split(" "));
  let shared = 0;
  for (const t of sa) if (sb.has(t)) shared++;
  return shared / Math.max(sa.size, sb.size);
}

/* ------------------------------------------------------------------ *
 * Reportability — the FCRA core
 * ------------------------------------------------------------------ */

export interface ReportabilityContext {
  /** The moment the report would be made. Passed in so results are reproducible. */
  now: Date;
  /**
   * Expected annual salary for the role this is being screened for.
   * At or above FCRA_HIGH_SALARY_THRESHOLD the seven-year shield does not apply.
   */
  expectedAnnualSalary?: number | null;
}

export interface Reportability {
  reportable: boolean;
  reason: string;
  flags: Flag[];
}

/**
 * Screen one item against 15 U.S.C. 1681c.
 *
 * Conservative by construction: when the date is unknown, the disposition is
 * unknown, or the statute-of-limitations interaction cannot be resolved, the
 * item is marked unreportable AND flagged for review. We would rather tell a
 * person "we are not sure, ask a lawyer" than tell them something false.
 */
export function assessReportability(
  record: RawRecord,
  ctx: ReportabilityContext
): Reportability {
  const flags: Flag[] = [];
  const disposition = classifyDisposition(record.disposition);

  // 1681c(b)(3) — the high-salary exemption lifts (a)(1)-(5) entirely.
  const salary = ctx.expectedAnnualSalary ?? 0;
  if (salary >= FCRA_HIGH_SALARY_THRESHOLD) {
    flags.push("HIGH_SALARY_EXEMPTION");
    return {
      reportable: true,
      reason:
        `Not shielded by the seven-year rule. Under 15 U.S.C. 1681c(b)(3) the ` +
        `limits in 1681c(a)(1)-(5) do not apply to employment at an annual ` +
        `salary of $${FCRA_HIGH_SALARY_THRESHOLD.toLocaleString("en-US")} or more.`,
      flags,
    };
  }

  // Sealed or expunged matters are not "reportable or not" — they should not
  // exist in a consumer report at all.
  if (record.sealed) {
    flags.push("SEALED", "UNREPORTABLE");
    return {
      reportable: false,
      reason:
        "This matter is recorded as sealed or expunged. It should not appear " +
        "in a consumer report regardless of its age.",
      flags,
    };
  }

  // Convictions are carved out of 1681c(a)(5) and have no federal time limit.
  if (disposition === "conviction" && !record.civil) {
    return {
      reportable: true,
      reason:
        "A record of conviction. 15 U.S.C. 1681c(a)(5) excludes convictions " +
        "from the seven-year limit, so no federal time limit applies. State " +
        "law may still restrict it.",
      flags,
    };
  }

  const eventDate = parseDate(record.eventDate);
  if (!eventDate) {
    flags.push("NO_DATE", "UNREPORTABLE");
    return {
      reportable: false,
      reason:
        "No usable date. The seven-year periods in 15 U.S.C. 1681c(a)(2) and " +
        "(a)(5) run from a date the source must supply. Without it we cannot " +
        "say this is reportable, so we do not.",
      flags,
    };
  }

  if (disposition === "unknown") flags.push("NO_DISPOSITION");

  // 1681c(a)(2): records of arrest run seven years from date of entry, OR
  // until the governing statute of limitations expires, WHICHEVER IS LONGER.
  const solDate = parseDate(record.solExpiresAt);
  const sevenYearDate = new Date(eventDate.getTime() + SEVEN_YEARS_MS);
  let windowEnd = sevenYearDate;

  if (solDate && solDate.getTime() > sevenYearDate.getTime()) {
    windowEnd = solDate;
    flags.push("SOL_OUTLASTS_SEVEN_YEARS");
  }

  const ageMs = ctx.now.getTime() - eventDate.getTime();
  const expired = ctx.now.getTime() > windowEnd.getTime();

  if (expired) {
    flags.push("STALE", "UNREPORTABLE");
    const basis = record.civil
      ? "a civil suit or civil judgment"
      : disposition === "conviction"
        ? "an adverse item"
        : "a record of arrest or a non-conviction";
    const extra = solDate && solDate.getTime() > sevenYearDate.getTime()
      ? ` The governing statute of limitations runs longer, to ${solDate.toISOString().slice(0, 10)}, and that longer period has now also passed.`
      : "";
    return {
      reportable: false,
      reason:
        `Outside the reporting window. As ${basis}, 15 U.S.C. 1681c(a)(2)/(a)(5) ` +
        `bar reporting it more than seven years after the date of entry. ` +
        `Age: ${(ageMs / SEVEN_YEARS_MS).toFixed(1)} years.${extra}`,
      flags,
    };
  }

  const remainingDays = Math.ceil(
    (windowEnd.getTime() - ctx.now.getTime()) / (24 * 60 * 60 * 1000)
  );

  if (disposition === "unknown") {
    // Inside the window the age does not decide it, but an unknown disposition
    // is exactly the case a human must look at.
    flags.push("UNREPORTABLE");
    return {
      reportable: false,
      reason:
        `The date is inside the seven-year window, but the disposition is not ` +
        `stated, so we cannot tell a conviction from a non-conviction. ` +
        `15 U.S.C. 1681c(a)(5) treats only convictions as exempt from the ` +
        `seven-year limit. Flagged for review.`,
      flags,
    };
  }

  return {
    reportable: true,
    reason:
      `Inside the seven-year window from the date of entry ` +
      `(${eventDate.toISOString().slice(0, 10)}). Reportable for roughly ` +
      `${remainingDays} more days under 15 U.S.C. 1681c(a)(2).`,
    flags,
  };
}

/* ------------------------------------------------------------------ *
 * Bucket + visibility
 * ------------------------------------------------------------------ */

export function classifyBucket(
  record: RawRecord,
  subject: Subject,
  confidence: number
): Bucket {
  if (confidence < MIN_DISPLAY_CONFIDENCE) return "WRONG_PERSON";
  const disposition = classifyDisposition(record.disposition);
  if (disposition === "conviction") return "PUBLIC_CONVICTION";
  return "PUBLIC_NONCONVICTION";
}

export function classifyVisibility(record: RawRecord): Visibility {
  if (record.sealed) return "SEALED";
  if (record.civil) return "PUBLIC";
  return "PUBLIC";
}

/** Confidence from whatever signals exist. Absent signal is not evidence. */
export function computeConfidence(record: RawRecord, subject: Subject): number {
  if (typeof record.matchConfidence === "number") {
    return Math.max(0, Math.min(1, record.matchConfidence));
  }
  const nameScore = nameSimilarity(record.fullName, subject.fullName);
  let score = nameScore * 0.7;
  if (record.dateOfBirth && subject.dateOfBirth) {
    score += record.dateOfBirth === subject.dateOfBirth ? 0.25 : -0.4;
  }
  if (record.jurisdiction && subject.jurisdiction) {
    score += record.jurisdiction === subject.jurisdiction ? 0.05 : -0.1;
  }
  return Math.max(0, Math.min(1, score));
}

/* ------------------------------------------------------------------ *
 * The filter
 * ------------------------------------------------------------------ */

export function filterRecord(
  record: RawRecord,
  subject: Subject,
  ctx: ReportabilityContext
): FilteredRecord {
  const flags: Flag[] = [];

  // B5: a record with no citation is not storable.
  if (!record.sourceId) {
    flags.push("NO_SOURCE");
  }

  const confidence = computeConfidence(record, subject);
  if (confidence < MIN_DISPLAY_CONFIDENCE) flags.push("LOW_CONFIDENCE");

  if (record.fullName && nameSimilarity(record.fullName, subject.fullName) < 0.5) {
    flags.push("NAME_MISMATCH");
  }
  if (
    record.dateOfBirth &&
    subject.dateOfBirth &&
    record.dateOfBirth !== subject.dateOfBirth
  ) {
    flags.push("DOB_MISMATCH");
  }

  const disposition = classifyDisposition(record.disposition);
  const assess = assessReportability(record, ctx);
  flags.push(...assess.flags);

  const bucket = classifyBucket(record, subject, confidence);
  const visibility = classifyVisibility(record);

  // Review is required whenever anything is uncertain or damaging.
  const requiresReview =
    flags.includes("NO_SOURCE") ||
    flags.includes("NO_DATE") ||
    flags.includes("NO_DISPOSITION") ||
    flags.includes("LOW_CONFIDENCE") ||
    flags.includes("NAME_MISMATCH") ||
    flags.includes("DOB_MISMATCH") ||
    bucket === "WRONG_PERSON";

  const summary = buildSummary(record, disposition, visibility, assess.reportable);

  return {
    id: record.id,
    bucket,
    visibility,
    disposition,
    confidence,
    reportable: assess.reportable && !requiresReview,
    reportableReason: assess.reason,
    flags: Array.from(new Set(flags)),
    requiresReview,
    summary,
  };
}

/**
 * Deterministic, plain-language line. No model. If a field is missing the
 * output says so with a REVIEW marker rather than smoothing over it —
 * the same rule the letter composer uses.
 */
export function buildSummary(
  record: RawRecord,
  disposition: Disposition,
  visibility: Visibility,
  reportable: boolean
): string {
  const what =
    record.offenseClass?.trim() ||
    (record.civil ? "[REVIEW: civil matter]" : "[REVIEW: offense]");
  const when = record.eventDate
    ? record.eventDate.slice(0, 10)
    : "[REVIEW: date]";
  const how =
    disposition === "conviction"
      ? "conviction"
      : disposition === "nonconviction"
        ? "non-conviction"
        : "[REVIEW: disposition]";
  const vis = visibility === "SEALED" ? "sealed" : "listed as public";
  const rep = reportable ? "within its reporting window" : "outside its reporting window";
  return `${what} — ${when} — ${how} — ${vis} — ${rep}`;
}

export function filterRecords(
  records: RawRecord[],
  subject: Subject,
  ctx: ReportabilityContext
): FilteredRecord[] {
  return records.map((r) => filterRecord(r, subject, ctx));
}

/**
 * Area C sort order: most damaging to the person first, so they can prepare.
 * NOT date order, NOT offense-severity order.
 */
const BUCKET_RANK: Record<Bucket, number> = {
  PUBLIC_CONVICTION: 0,
  PUBLIC_NONCONVICTION: 1,
  WRONG_PERSON: 2,
  NONPUBLIC: 3,
};

const VISIBILITY_RANK: Record<Visibility, number> = {
  PUBLIC: 0,
  UNKNOWN: 1,
  SEALED: 2,
  NONPUBLIC: 3,
};

export function sortByImpact(records: FilteredRecord[]): FilteredRecord[] {
  return [...records].sort((a, b) => {
    const bd = BUCKET_RANK[a.bucket] - BUCKET_RANK[b.bucket];
    if (bd !== 0) return bd;
    const vd = VISIBILITY_RANK[a.visibility] - VISIBILITY_RANK[b.visibility];
    if (vd !== 0) return vd;
    return b.confidence - a.confidence;
  });
}

/** Everything a human must look at before anything reaches a user. */
export function reviewQueue(records: FilteredRecord[]): FilteredRecord[] {
  return records.filter((r) => r.requiresReview);
}

/** The count that belongs in the UI: how many items are not public. */
export function nonPublicCount(records: FilteredRecord[]): number {
  return records.filter((r) => r.visibility !== "PUBLIC").length;
}
