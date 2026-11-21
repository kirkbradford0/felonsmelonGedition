/**
 * fm-record-columns — area C. The fixed column set and the view model.
 *
 * WAR PLAN AREA C. Turns filtered records into the shape a screen renders.
 * No network, no model. Deterministic.
 *
 * THE RULE THIS FILE ENFORCES
 * ---------------------------
 * A record's *classification* is area B's job and it is deterministic.
 * A record's *legal consequence* is not our job at all.
 *
 * So this module will never say "this can be expunged." It will say
 * `[REVIEW: consult counsel]` and hand over the statute citation, and it will
 * refuse even to render an expungement field that came from nowhere. That is
 * the UPL line from the war plan, enforced by a return type rather than by
 * someone remembering.
 */

export type Bucket =
  | "PUBLIC_CONVICTION"
  | "PUBLIC_NONCONVICTION"
  | "NONPUBLIC"
  | "WRONG_PERSON";

export type Visibility = "PUBLIC" | "NONPUBLIC" | "SEALED" | "UNKNOWN";

/** Structurally compatible with fm-record-filter's FilteredRecord. */
export interface FilteredRecordLike {
  id: string;
  bucket: Bucket;
  visibility: Visibility;
  disposition: "conviction" | "nonconviction" | "unknown";
  confidence: number;
  reportable: boolean;
  reportableReason: string;
  flags: string[];
  requiresReview: boolean;
  summary: string;
}

/** What we print instead of advice. Exact string; asserted in tests. */
export const REVIEW_COUNSEL = "[REVIEW: consult counsel]";

/* ------------------------------------------------------------------ *
 * C1 — the fixed column set
 *
 * Fix the spine before coding. Every column either comes from a source or it
 * does not exist. `requiresCitation` marks the ones that are worthless
 * without provenance attached.
 * ------------------------------------------------------------------ */

export interface RecordColumn {
  key: string;
  label: string;
  help: string;
  requiresCitation: boolean;
}

export const RECORD_COLUMNS: RecordColumn[] = [
  { key: "summary", label: "Item", help: "What the source says, in plain language", requiresCitation: true },
  { key: "bucket", label: "Bucket", help: "Conviction, non-conviction, non-public, or wrong person", requiresCitation: false },
  { key: "visibility", label: "Visibility", help: "Whether this is public knowledge or not", requiresCitation: false },
  { key: "jurisdiction", label: "Jurisdiction", help: "Which state or court", requiresCitation: true },
  { key: "eventDate", label: "Date", help: "Date of the event, as given by the source", requiresCitation: true },
  { key: "disposition", label: "Disposition", help: "How it ended, in the source's words", requiresCitation: true },
  { key: "confidence", label: "Match", help: "How sure we are this is the same person", requiresCitation: false },
  { key: "reportable", label: "Reportable", help: "Whether federal law permits reporting it today", requiresCitation: false },
  { key: "sourceId", label: "Source", help: "Where this came from. No source, no row.", requiresCitation: true },
];

export const COLUMN_KEYS = RECORD_COLUMNS.map((c) => c.key);

/* ------------------------------------------------------------------ *
 * C3 — expungement: cite, never conclude
 * ------------------------------------------------------------------ */

export interface ExpungementReference {
  jurisdiction: string | null;
  /** Must come from the registered source table. Null means we do not have it. */
  citation: string | null;
  url: string | null;
  /** Always either the verified citation's own words, or REVIEW_COUNSEL. */
  note: string;
  /** Always false from this module. Advice is not ours to give. */
  isAdvice: false;
}

/**
 * Build the expungement field for one jurisdiction.
 *
 * Pass a `verifiedCitation` ONLY when it came from a row in the sources table
 * with a URL you fetched and hashed. Anything else returns REVIEW_COUNSEL.
 *
 * This function has no branch that decides eligibility. That is deliberate.
 */
export function expungementReference(
  jurisdiction: string | null,
  verifiedCitation?: { text: string; url: string } | null
): ExpungementReference {
  if (verifiedCitation && verifiedCitation.text && verifiedCitation.url) {
    return {
      jurisdiction,
      citation: verifiedCitation.text,
      url: verifiedCitation.url,
      note: verifiedCitation.text,
      isAdvice: false,
    };
  }
  return {
    jurisdiction,
    citation: null,
    url: null,
    note: REVIEW_COUNSEL,
    isAdvice: false,
  };
}

/* ------------------------------------------------------------------ *
 * View model
 * ------------------------------------------------------------------ */

export interface RecordViewRow {
  index: number;
  id: string;
  summary: string;
  bucket: Bucket;
  visibility: Visibility;
  jurisdiction: string | null;
  eventDate: string | null;
  disposition: string;
  confidence: number;
  reportable: boolean;
  reportableReason: string;
  sourceId: string | null;
  flags: string[];
  requiresReview: boolean;
  expungement: ExpungementReference;
}

export interface RecordView {
  rows: RecordViewRow[];
  total: number;
  /** C2 — the count that matters most in the UI. */
  nonPublicCount: number;
  reviewCount: number;
  unreportableCount: number;
  /** C4 — rows that a screener may lawfully be told. */
  reportableCount: number;
  generatedAt: string;
}

export interface BuildViewOptions {
  jurisdiction?: string | null;
  sourceById?: Record<string, string>;
  verifiedExpungementCitations?: Record<string, { text: string; url: string }>;
  generatedAt?: string;
}

/**
 * Build the view. Expects records ALREADY sorted by impact (area C4 uses
 * sortByImpact from fm-record-filter) — this function does not reorder, so
 * the caller's ordering is preserved and testable.
 */
export function buildRecordView(
  records: FilteredRecordLike[],
  eventDatesById: Record<string, string | null> = {},
  opts: BuildViewOptions = {}
): RecordView {
  const sourceById = opts.sourceById ?? {};
  const citations = opts.verifiedExpungementCitations ?? {};

  const rows: RecordViewRow[] = records.map((r, i) => ({
    index: i + 1,
    id: r.id,
    summary: r.summary,
    bucket: r.bucket,
    visibility: r.visibility,
    jurisdiction: opts.jurisdiction ?? null,
    eventDate: eventDatesById[r.id] ?? null,
    disposition: r.disposition,
    confidence: r.confidence,
    reportable: r.reportable,
    reportableReason: r.reportableReason,
    sourceId: sourceById[r.id] ?? null,
    flags: r.flags,
    requiresReview: r.requiresReview,
    expungement: expungementReference(
      opts.jurisdiction ?? null,
      citations[r.id] ?? null
    ),
  }));

  return {
    rows,
    total: rows.length,
    nonPublicCount: rows.filter((r) => r.visibility !== "PUBLIC").length,
    reviewCount: rows.filter((r) => r.requiresReview).length,
    unreportableCount: rows.filter((r) => !r.reportable).length,
    reportableCount: rows.filter((r) => r.reportable).length,
    generatedAt: opts.generatedAt ?? "unknown",
  };
}

/* ------------------------------------------------------------------ *
 * C5 — Markdown renderer
 *
 * Format matches GHEZ/project.py so the shelf files and the app agree.
 * ------------------------------------------------------------------ */

function cell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function renderMarkdownTable(view: RecordView): string {
  const out: string[] = [];
  out.push("| # | Item | Bucket | Visibility | Date | Match | Reportable | Source |");
  out.push("|---|------|--------|-----------|------|-------|-----------|--------|");
  for (const r of view.rows) {
    out.push(
      `| ${r.index} | ${cell(r.summary)} | ${r.bucket} | ${r.visibility} | ` +
        `${r.eventDate ?? "?"} | ${r.confidence.toFixed(2)} | ` +
        `${r.reportable ? "yes" : "NO"} | ${r.sourceId ?? "[REVIEW: no source]"} |`
    );
  }
  return out.join("\n");
}

/** C2 — the sentence the UI puts above the table. */
export function visibilityCallout(view: RecordView): string {
  if (view.total === 0) return "No items on file.";
  if (view.nonPublicCount === 0) {
    return `All ${view.total} items are listed as public.`;
  }
  return (
    `**${view.nonPublicCount} of ${view.total} items are NOT public.** ` +
    `That distinction is the most useful thing this document contains.`
  );
}

/** Every row a human must clear before the user sees anything. */
export function needsHumanReview(view: RecordView): RecordViewRow[] {
  return view.rows.filter((r) => r.requiresReview);
}
