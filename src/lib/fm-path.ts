/**
 * fm-path — area E. The route forward, and the things it refuses to do.
 *
 * WAR PLAN AREA E. No network, no model. Deterministic.
 *
 * WHAT THIS MODULE IS
 * -------------------
 * It assembles, for one person, a view of: what each item is, whether it is
 * public, who can see it, what the statute says, and where the form is. Every
 * claim carries a citation that came from a registered source.
 *
 * WHAT THIS MODULE REFUSES TO DO — AND WHY THAT IS MOST OF THE DESIGN
 * -------------------------------------------------------------------
 * This is where unauthorized practice of law exposure lives. The line from the
 * war plan and from the product's own acceptance tests (D2) is:
 *
 *     information and user-authored narrative. Never advice.
 *     No "you should file X." No calculated deadlines.
 *
 * So most of this file is refusals, and each refusal throws:
 *
 *   - `assertNoAdvice` rejects advice language in OUR words.
 *   - `assertNoComputedDeadline` rejects deadline language in OUR words.
 *   - The module contains NO date arithmetic at all. There is no function
 *     here that takes a start date and returns a deadline, because a computed
 *     deadline is advice about time even when it is correct. A test reads this
 *     file and fails if `new Date(`, `Date.now(`, or `.getTime()` ever appears.
 *   - A source's own words are exempt from the advice screen. A statute that
 *     says "shall" is quoted, not authored. `detail` is quoted text; `title`
 *     is ours and is screened.
 *
 * A "documented" milestone without a citation is a lie, so it throws too.
 */

import { FM_LANE_DEFINITIONS, isFMLaneMode, type FMLaneMode } from "./fm-lane";

/* ------------------------------------------------------------------ *
 * E1 — the bright line, published
 * ------------------------------------------------------------------ */

export const NOT_LEGAL_ADVICE =
  "This is information about your own record, not legal advice. We are not " +
  "lawyers and we do not tell you what to do. Every statement here comes from " +
  "a source you can read yourself, and the link is next to it. If something " +
  "matters to your situation, talk to a lawyer in your state.";

export type EvidenceLevel = "self-reported" | "documented";

export type PathItemKind =
  | "record-summary"
  | "visibility"
  | "who-can-see"
  | "statute"
  | "form"
  | "context";

export interface Citation {
  /** Must be a row in the sources table. */
  sourceId: string;
  url: string;
  /** The source's own words. Quoted, never paraphrased into advice. */
  quote: string;
}

export interface PathItem {
  id: string;
  kind: PathItemKind;
  /** OUR words. Screened for advice and for computed deadlines. */
  title: string;
  /** The source's words. Exempt from the advice screen. */
  detail: string;
  citation: Citation;
}

/* ------------------------------------------------------------------ *
 * The screens
 * ------------------------------------------------------------------ */

const ADVICE_PATTERNS: RegExp[] = [
  /\byou (should|must|need to|have to|ought to|will want to)\b/i,
  /\bwe (recommend|suggest|advise)\b/i,
  /\b(i|we) recommend\b/i,
  /\bmake sure (you|to)\b/i,
  /\bbe sure to\b/i,
  /\byour best (option|bet|move|chance)\b/i,
  /\byou (are|may be) (eligible|entitled)\b/i,
  /\byou qualify\b/i,
  /\byou can win\b/i,
];

const DEADLINE_PATTERNS: RegExp[] = [
  /\bdeadline\b/i,
  /\bdays? (remaining|left)\b/i,
  /\bexpires? in\b/i,
  /\byou have \d+ (days|weeks|months)\b/i,
  /\bwithin \d+ (days|weeks|months)\b/i,
  /\bby \d{4}-\d{2}-\d{2}\b/,
  /\bfile by\b/i,
  /\bbefore \w+ \d{1,2}\b/,
];

export class AdviceViolation extends Error {
  constructor(message: string, public readonly matched: string) {
    super(message);
    this.name = "AdviceViolation";
  }
}

export class DeadlineViolation extends Error {
  constructor(message: string, public readonly matched: string) {
    super(message);
    this.name = "DeadlineViolation";
  }
}

export class MissingCitation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingCitation";
  }
}

/** Screen OUR prose. Never a source's quoted words. */
export function assertNoAdvice(text: string): void {
  for (const p of ADVICE_PATTERNS) {
    const m = text.match(p);
    if (m) {
      throw new AdviceViolation(
        `area E: refusing to publish advice. Matched "${m[0]}" in "${text}". ` +
          `We give information and citations. The user decides. ` +
          `State what the source says and link it.`,
        m[0]
      );
    }
  }
}

/** Screen OUR prose for anything that computes or asserts a deadline. */
export function assertNoComputedDeadline(text: string): void {
  for (const p of DEADLINE_PATTERNS) {
    const m = text.match(p);
    if (m) {
      throw new DeadlineViolation(
        `area E: refusing to state a deadline. Matched "${m[0]}" in "${text}". ` +
          `A date we calculated is advice about time, correct or not. ` +
          `Quote the source's own words in 'detail' and link the source.`,
        m[0]
      );
    }
  }
}

function assertUsableCitation(c: Citation | null | undefined, what: string): asserts c is Citation {
  if (!c || !c.sourceId || !c.url || !c.quote) {
    throw new MissingCitation(
      `area E: ${what} has no usable citation. Every claim needs a sourceId, ` +
        `a url, and a quote. A claim without provenance is deleted, not stored ` +
        `(war plan B5).`
    );
  }
  if (!/^https?:\/\//i.test(c.url)) {
    throw new MissingCitation(
      `area E: citation url "${c.url}" is not a link a person can open. ` +
        `A source nobody can check is not a source.`
    );
  }
}

/* ------------------------------------------------------------------ *
 * E2 — building an item
 * ------------------------------------------------------------------ */

export function buildPathItem(input: {
  id: string;
  kind: PathItemKind;
  title: string;
  detail: string;
  citation: Citation;
}): PathItem {
  if (!input.id || !input.title || !input.detail) {
    throw new Error("area E: a path item needs an id, a title, and detail.");
  }
  assertNoAdvice(input.title);
  assertNoComputedDeadline(input.title);
  assertUsableCitation(input.citation, `item '${input.id}'`);
  return {
    id: input.id,
    kind: input.kind,
    title: input.title,
    detail: input.detail,
    citation: input.citation,
  };
}

/* ------------------------------------------------------------------ *
 * E4 — milestones carry their evidence level
 * ------------------------------------------------------------------ */

export interface PathMilestone {
  id: string;
  label: string;
  evidenceLevel: EvidenceLevel;
  citation: Citation | null;
}

export function buildMilestone(input: {
  id: string;
  label: string;
  evidenceLevel: EvidenceLevel;
  citation?: Citation | null;
}): PathMilestone {
  if (!input.id || !input.label) {
    throw new Error("area E: a milestone needs an id and a label.");
  }
  assertNoAdvice(input.label);
  assertNoComputedDeadline(input.label);

  if (input.evidenceLevel === "documented") {
    // Calling something documented without the document is a false claim.
    assertUsableCitation(
      input.citation,
      `milestone '${input.id}' is marked documented`
    );
  }
  return {
    id: input.id,
    label: input.label,
    evidenceLevel: input.evidenceLevel,
    citation: input.citation ?? null,
  };
}

/* ------------------------------------------------------------------ *
 * E5 — route by readiness, reusing the existing lane vocabulary
 *
 * Three lanes already exist in fm-lane.ts (fresh_start / rebuild / long_game).
 * We do NOT invent a parallel taxonomy. Adding a second vocabulary for the
 * same idea is exactly the drift this whole reformat exists to undo.
 * ------------------------------------------------------------------ */

export type Readiness =
  | "needs-income-now"
  | "needs-stability-first"
  | "needs-long-term";

const READINESS_TO_LANE: Record<Readiness, FMLaneMode> = {
  "needs-income-now": "fresh_start",
  "needs-stability-first": "rebuild",
  "needs-long-term": "long_game",
};

export function routeLane(readiness: Readiness): FMLaneMode {
  const lane = READINESS_TO_LANE[readiness];
  if (!lane) throw new Error(`area E: unknown readiness '${readiness}'.`);
  if (!isFMLaneMode(lane)) {
    throw new Error(
      `area E: lane '${lane}' is not defined in fm-lane.ts. ` +
        `Route only into lanes that actually exist.`
    );
  }
  return lane;
}

/** The single question that decides the lane. One question, three answers. */
export const LANE_QUESTION =
  "What do you need most in the next thirty days?";

export const READINESS_OPTIONS: { readiness: Readiness; label: string }[] = [
  { readiness: "needs-income-now", label: "Income. I need money coming in." },
  { readiness: "needs-stability-first", label: "Stability. I need the basics to stop moving." },
  { readiness: "needs-long-term", label: "Momentum. I am steady and building." },
];

export function laneModules(readiness: Readiness): string[] {
  const lane = routeLane(readiness);
  const def = FM_LANE_DEFINITIONS.find((l) => l.mode === lane);
  return def ? [...def.modules] : [];
}

/* ------------------------------------------------------------------ *
 * E6 — a human approves, and AI assistance is disclosed
 * ------------------------------------------------------------------ */

export interface PathApproval {
  approvedBy: string;
  approvedAt: string;
  aiAssisted: boolean;
  aiDisclosed: boolean;
}

export function assertApproval(a: PathApproval): void {
  if (!a.approvedBy || !a.approvedAt) {
    throw new Error("area E: a path is not published without a named human approver.");
  }
  if (a.aiAssisted && !a.aiDisclosed) {
    throw new Error(
      "area E: this path used AI assistance and does not disclose it. " +
        "WARBOARD rule 1. Disclosure is not optional."
    );
  }
}

/* ------------------------------------------------------------------ *
 * E7 — version the path. Supersede, never delete.
 * ------------------------------------------------------------------ */

export interface UserPath {
  userId: string;
  lane: FMLaneMode;
  version: number;
  status: "draft" | "approved" | "superseded";
  supersedes: number | null;
  items: PathItem[];
  milestones: PathMilestone[];
  disclaimer: string;
  generatedAt: string;
}

export function createPath(input: {
  userId: string;
  readiness: Readiness;
  items: PathItem[];
  milestones?: PathMilestone[];
  generatedAt: string;
  version?: number;
  supersedes?: number | null;
}): UserPath {
  if (!input.userId) throw new Error("area E: a path belongs to a user.");
  return {
    userId: input.userId,
    lane: routeLane(input.readiness),
    version: input.version ?? 1,
    status: "draft",
    supersedes: input.supersedes ?? null,
    items: [...input.items],
    milestones: input.milestones ? [...input.milestones] : [],
    disclaimer: NOT_LEGAL_ADVICE,
    generatedAt: input.generatedAt,
  };
}

/**
 * Replace an old path with a new one. The old path is marked superseded and
 * RETAINED — when the law in a jurisdiction changes, the person needs to be
 * able to see what they were told before, and so do we.
 */
export function supersede(
  oldPath: UserPath,
  newPath: UserPath
): { superseded: UserPath; current: UserPath } {
  if (oldPath.userId !== newPath.userId) {
    throw new Error("area E: cannot supersede a path belonging to another user.");
  }
  if (newPath.version <= oldPath.version) {
    throw new Error(
      `area E: new version ${newPath.version} must be greater than ` +
        `the path it replaces (${oldPath.version}).`
    );
  }
  return {
    superseded: { ...oldPath, status: "superseded" },
    current: { ...newPath, supersedes: oldPath.version, status: "draft" },
  };
}

/* ------------------------------------------------------------------ *
 * Whole-path validation
 * ------------------------------------------------------------------ */

export interface PathValidation {
  ok: boolean;
  problems: string[];
  citationCount: number;
  selfReportedCount: number;
  documentedCount: number;
}

/**
 * Run every invariant over a finished path. Returns problems rather than
 * throwing, so a review screen can show them all at once instead of one at
 * a time.
 */
export function validatePath(path: UserPath): PathValidation {
  const problems: string[] = [];

  if (path.disclaimer !== NOT_LEGAL_ADVICE) {
    problems.push("missing or altered not-legal-advice disclaimer");
  }
  if (!isFMLaneMode(path.lane)) {
    problems.push(`lane '${path.lane}' is not a known lane`);
  }
  if (path.items.length === 0) {
    problems.push("path has no items");
  }

  let citationCount = 0;
  for (const item of path.items) {
    try {
      assertNoAdvice(item.title);
    } catch (e) {
      problems.push(`${item.id}: ${(e as Error).message}`);
    }
    try {
      assertNoComputedDeadline(item.title);
    } catch (e) {
      problems.push(`${item.id}: ${(e as Error).message}`);
    }
    try {
      assertUsableCitation(item.citation, `item '${item.id}'`);
      citationCount++;
    } catch (e) {
      problems.push(`${item.id}: ${(e as Error).message}`);
    }
  }

  let selfReportedCount = 0;
  let documentedCount = 0;
  for (const m of path.milestones) {
    try {
      assertNoAdvice(m.label);
      assertNoComputedDeadline(m.label);
    } catch (e) {
      problems.push(`${m.id}: ${(e as Error).message}`);
    }
    if (m.evidenceLevel === "documented") {
      documentedCount++;
      if (!m.citation) {
        problems.push(`${m.id}: marked documented but carries no citation`);
      }
    } else {
      selfReportedCount++;
    }
  }

  return {
    ok: problems.length === 0,
    problems,
    citationCount,
    selfReportedCount,
    documentedCount,
  };
}

/* ------------------------------------------------------------------ *
 * E2 — the four things every item answers, and nothing more
 * ------------------------------------------------------------------ */

export const PATH_ITEM_KINDS: { kind: PathItemKind; answers: string }[] = [
  { kind: "record-summary", answers: "What this item is" },
  { kind: "visibility", answers: "Whether it is public" },
  { kind: "who-can-see", answers: "Who can see it" },
  { kind: "statute", answers: "What the statute says, in the source's words" },
  { kind: "form", answers: "Where the form is" },
  { kind: "context", answers: "The person's own account, in their own words" },
];

/** Deliberately absent: any kind that answers "what should I do". */
export const FORBIDDEN_ITEM_KINDS = ["recommendation", "advice", "next-step", "action"];
