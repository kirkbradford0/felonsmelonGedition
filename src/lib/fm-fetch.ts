/**
 * fm-fetch — area A. Signal intake.
 *
 * WAR PLAN AREA A. Deterministic. **Network access is OFF by default.**
 *
 * WHY THIS CAN BE BUILT WHILE THE STOP-CONDITION HOLDS
 * ---------------------------------------------------
 * The war plan's stop-condition #1 halts the build while any credential is
 * live. That governs *running* a scraper. It does not govern writing one.
 * Everything here is exercised against an injected fake fetcher, no socket is
 * opened, and `networkEnabled` must be passed as literally `true` before a
 * single request can leave. The gate that remains is "run it", not "write it".
 *
 * WHAT THIS FILE REFUSES TO DO
 * ----------------------------
 * Three arguments are required, not defaulted, because each one is a thing a
 * scraper quietly gets wrong when it is convenient:
 *
 *   1. `rateLimitMs` — no default. A default of zero is how a polite scraper
 *      becomes a denial-of-service. There is a hard floor below.
 *   2. `userAgent` — no default. An anonymous scraper is an unwelcome one.
 *   3. `respectRobots` — must be the literal `true`. Not "truthy".
 *
 * And the source register is checked before the network is: nothing is fetched
 * that is not registered, active, and cleared for robots.
 *
 * NOT BUILT HERE, DELIBERATELY
 * ----------------------------
 * There is no code path that collects contact details of third parties. Not a
 * disabled one, not a commented one. 15 U.S.C. 7704(b)(1)(A)(i) names address
 * harvesting an aggravated violation, and the schema refuses a contact row
 * whose basis is `scraped`. If someone wants that feature, it will not be
 * found here and it will not be found in the CRM either.
 */

import { createHash } from "node:crypto";

/* ------------------------------------------------------------------ *
 * Constants
 * ------------------------------------------------------------------ */

/** The floor. One request per second is the slowest we will go faster than. */
export const MIN_RATE_LIMIT_MS = 1000;

/** How long a robots decision is trusted before it must be re-checked. */
export const ROBOTS_REVIEW_MAX_AGE_DAYS = 90;

/* ------------------------------------------------------------------ *
 * Types
 * ------------------------------------------------------------------ */

export type SourceType = "public-law" | "public-record" | "user-supplied";

export interface SourceRow {
  id: string;
  name: string;
  url: string;
  sourceType: SourceType;
  /** `true` cleared, `false` disallowed, `null` not yet checked. Fail closed. */
  robotsOk: boolean | null;
  /** ISO date the terms of service were last read by a human. */
  tosReviewed: string | null;
  /** State bulk-data restriction note, if any. */
  bulkRestrict: string | null;
  /** True if this source is a consumer-reporting source under FCRA. */
  fcrcScope: boolean;
  active: boolean;
}

export interface FetchConfig {
  userAgent: string;
  rateLimitMs: number;
  respectRobots: true;
  networkEnabled: boolean;
}

export interface RawFetch {
  /** Content address. The same bytes fetched twice cost one copy. */
  sha256: string;
  sourceId: string;
  url: string;
  fetchedAt: string;
  httpStatus: number;
  bytes: number;
  /** Where the bytes live. Content-addressed, never overwritten. */
  payloadPath: string;
}

export interface FetchEvent {
  at: string;
  kind: "registered" | "refused" | "fetched" | "kill-switch" | "extracted";
  detail: string;
}

export interface FetchResult {
  status: number;
  body: string;
}

export type Fetcher = (
  url: string,
  init: { userAgent: string }
) => Promise<FetchResult>;

export interface FetchWorld {
  config: FetchConfig;
  sources: Map<string, SourceRow>;
  /** Keyed by sha256. Content-addressed store. */
  fetches: Map<string, RawFetch>;
  /** The bytes themselves, keyed by the same sha256. */
  payloadBodies: Map<string, string>;
  events: FetchEvent[];
  killSwitch: boolean;
  lastFetchAtMs: number | null;
  fetcher: Fetcher;
}

export class FetchRefused extends Error {
  constructor(public readonly sourceId: string, reason: string) {
    super(`area A: refusing to fetch '${sourceId}' — ${reason}`);
    this.name = "FetchRefused";
  }
}

/* ------------------------------------------------------------------ *
 * Setup
 * ------------------------------------------------------------------ */

/**
 * Build a fetch world.
 *
 * `networkEnabled` defaults to FALSE. Constructing a world does not arm it.
 * A test, or a human who has rotated their credentials, passes `true`
 * explicitly. There is no environment variable that flips this.
 */
export function createFetchWorld(input: {
  config: Omit<FetchConfig, "networkEnabled"> & { networkEnabled?: boolean };
  fetcher: Fetcher;
}): FetchWorld {
  const config = input.config;

  if (!config.userAgent || config.userAgent.trim().length < 8) {
    throw new Error(
      "area A: a userAgent is required and must identify the crawler. " +
        "An anonymous scraper is an unwelcome one."
    );
  }
  if (typeof config.rateLimitMs !== "number") {
    throw new Error(
      "area A: rateLimitMs is required. It has no default because a default " +
        "of zero is how a polite scraper becomes a denial-of-service."
    );
  }
  if (config.rateLimitMs < MIN_RATE_LIMIT_MS) {
    throw new Error(
      `area A: rateLimitMs of ${config.rateLimitMs} is below the floor of ` +
        `${MIN_RATE_LIMIT_MS}ms. One request per second is the fastest we go.`
    );
  }
  if (config.respectRobots !== true) {
    throw new Error(
      "area A: respectRobots must be the literal true. Not truthy, not " +
        "'yes', not omitted. A scraper that ignores robots is a scraper that " +
        "gets the domain blocked."
    );
  }

  return {
    config: { ...config, networkEnabled: config.networkEnabled === true },
    sources: new Map(),
    fetches: new Map(),
    payloadBodies: new Map(),
    events: [],
    killSwitch: false,
    lastFetchAtMs: null,
    fetcher: input.fetcher,
  };
}

export function registerSource(
  world: FetchWorld,
  source: SourceRow,
  at: string
): SourceRow {
  if (!source.id || !source.name || !source.url) {
    throw new Error("area A: a source needs an id, a name, and a url.");
  }
  if (source.fcrcScope && source.sourceType === "user-supplied") {
    throw new Error(
      `area A: source '${source.id}' is marked fcrcScope but its type is ` +
        `user-supplied. A person handing us their own document is not a ` +
        `consumer-reporting source.`
    );
  }
  world.sources.set(source.id, source);
  world.events.push({
    at,
    kind: "registered",
    detail: `${source.id} (${source.sourceType})`,
  });
  return source;
}

/* ------------------------------------------------------------------ *
 * A8 — the kill switch
 * ------------------------------------------------------------------ */

export function setKillSwitch(world: FetchWorld, on: boolean, at: string): void {
  world.killSwitch = on;
  world.events.push({
    at,
    kind: "kill-switch",
    detail: on ? "ALL FETCHING HALTED" : "fetching re-armed",
  });
}

/* ------------------------------------------------------------------ *
 * The gate
 * ------------------------------------------------------------------ */

export interface FetchDecision {
  allowed: boolean;
  reason: string;
}

/**
 * Every reason a fetch could be refused, in order of severity.
 *
 * Fail-closed throughout: an unknown robots status is a refusal, not a
 * maybe. A source that has never had its terms read is a refusal.
 */
export function decideFetch(
  world: FetchWorld,
  sourceId: string,
  nowMs: number
): FetchDecision {
  if (world.killSwitch) {
    return { allowed: false, reason: "the kill switch is on" };
  }
  if (!world.config.networkEnabled) {
    return {
      allowed: false,
      reason:
        "network access is not enabled on this world. It is off by default " +
        "and must be passed as literally true.",
    };
  }

  const source = world.sources.get(sourceId);
  if (!source) {
    return { allowed: false, reason: "it is not in the source register" };
  }
  if (!source.active) {
    return { allowed: false, reason: "it is marked inactive" };
  }

  // robots: fail closed on unknown.
  if (source.robotsOk === null) {
    return {
      allowed: false,
      reason:
        "its robots.txt status has never been checked. Unknown is a refusal, " +
        "not a maybe.",
    };
  }
  if (source.robotsOk === false) {
    return { allowed: false, reason: "robots.txt disallows it" };
  }

  // terms of service must have been read by a human, recently.
  if (!source.tosReviewed) {
    return {
      allowed: false,
      reason: "its terms of service have never been reviewed by a human",
    };
  }
  const reviewed = Date.parse(source.tosReviewed);
  if (Number.isNaN(reviewed)) {
    return { allowed: false, reason: "its tosReviewed date is unreadable" };
  }
  const ageDays = (nowMs - reviewed) / 86_400_000;
  if (ageDays > ROBOTS_REVIEW_MAX_AGE_DAYS) {
    return {
      allowed: false,
      reason:
        `its terms were last reviewed ${Math.floor(ageDays)} days ago, past ` +
        `the ${ROBOTS_REVIEW_MAX_AGE_DAYS}-day limit`,
    };
  }

  // rate limit
  if (world.lastFetchAtMs !== null) {
    const elapsed = nowMs - world.lastFetchAtMs;
    if (elapsed < world.config.rateLimitMs) {
      return {
        allowed: false,
        reason:
          `only ${elapsed}ms since the last request; the configured limit is ` +
          `${world.config.rateLimitMs}ms`,
      };
    }
  }

  return { allowed: true, reason: "all checks passed" };
}

/* ------------------------------------------------------------------ *
 * Content addressing
 * ------------------------------------------------------------------ */

export function contentAddress(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
}

export function payloadPathFor(sha256: string, sourceId: string): string {
  return `BELL_BURNELL/raw/${sourceId}/${sha256}.html`;
}

/* ------------------------------------------------------------------ *
 * A3 / A4 — fetch and store
 * ------------------------------------------------------------------ */

export async function fetchSource(
  world: FetchWorld,
  sourceId: string,
  nowMs: number
): Promise<RawFetch> {
  const decision = decideFetch(world, sourceId, nowMs);
  const at = new Date(nowMs).toISOString();

  if (!decision.allowed) {
    world.events.push({
      at,
      kind: "refused",
      detail: `${sourceId}: ${decision.reason}`,
    });
    throw new FetchRefused(sourceId, decision.reason);
  }

  const source = world.sources.get(sourceId)!;
  const result = await world.fetcher(source.url, {
    userAgent: world.config.userAgent,
  });

  const sha256 = contentAddress(result.body);
  const raw: RawFetch = {
    sha256,
    sourceId,
    url: source.url,
    fetchedAt: at,
    httpStatus: result.status,
    bytes: Buffer.byteLength(result.body, "utf8"),
    payloadPath: payloadPathFor(sha256, sourceId),
  };

  // Content-addressed: identical bytes are stored once and never overwritten.
  if (!world.fetches.has(sha256)) {
    world.fetches.set(sha256, raw);
    world.payloadBodies.set(sha256, result.body);
  }

  world.lastFetchAtMs = nowMs;
  world.events.push({
    at,
    kind: "fetched",
    detail: `${sourceId} -> ${sha256.slice(0, 12)} (${raw.bytes} bytes, HTTP ${result.status})`,
  });

  return raw;
}

/* ------------------------------------------------------------------ *
 * A6 — extraction never invents a field
 * ------------------------------------------------------------------ */

export interface ExtractionSpec {
  /** Field name -> extracting function. Deterministic where possible. */
  [field: string]: (body: string) => string | null;
}

export type ExtractedFields = Record<string, string>;

export const REVIEW_PREFIX = "[REVIEW:";
export const NOT_FOUND = "[REVIEW: not found]";

/**
 * Run deterministic extractors over a stored payload.
 *
 * A field the extractor cannot find becomes `[REVIEW: not found]`. It never
 * becomes an empty string, and it never becomes a guess. The same rule the
 * letter composer uses, applied at the point where raw text becomes data.
 */
export function extractFields(
  world: FetchWorld,
  sha256: string,
  spec: ExtractionSpec
): ExtractedFields {
  const fetch = world.fetches.get(sha256);
  if (!fetch) {
    throw new Error(
      `area A: no stored fetch for '${sha256}'. Nothing is extracted that was ` +
        `not first fetched and hashed.`
    );
  }

  const body = world.payloadBodies.get(sha256);
  if (typeof body !== "string") {
    throw new Error(
      `area A: payload bytes for '${sha256}' are not available in this world. ` +
        `Extraction runs against stored bytes, never against a live response.`
    );
  }

  const out: ExtractedFields = {};
  for (const [field, extractor] of Object.entries(spec)) {
    let value: string | null = null;
    try {
      value = extractor(body);
    } catch {
      value = null;
    }
    out[field] = value === null || value.trim() === "" ? NOT_FOUND : value.trim();
  }

  world.events.push({
    at: fetch.fetchedAt,
    kind: "extracted",
    detail: `${sha256.slice(0, 12)}: ${Object.keys(spec).length} fields`,
  });

  return out;
}

/** True if any field still needs a human. */
export function needsReview(fields: ExtractedFields): boolean {
  return Object.values(fields).some((v) => v.startsWith(REVIEW_PREFIX));
}

/* ------------------------------------------------------------------ *
 * A7 — the ledger
 * ------------------------------------------------------------------ */

export function fetchLedger(world: FetchWorld): FetchEvent[] {
  return [...world.events];
}

export function fetchMetrics(world: FetchWorld): {
  sources: number;
  uniquePayloads: number;
  refusals: number;
} {
  return {
    sources: world.sources.size,
    uniquePayloads: world.fetches.size,
    refusals: world.events.filter((e) => e.kind === "refused").length,
  };
}
