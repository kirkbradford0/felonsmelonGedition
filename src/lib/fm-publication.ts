/**
 * fm-publication — area H. The publish control plane.
 *
 * WAR PLAN AREA H. No network, no model. Deterministic.
 *
 * WHY THIS IS NOT ANOTHER NARRATIVE ENGINE
 * ----------------------------------------
 * `fm-narrative-engine.ts` already builds the document (806 lines, in use).
 * `fm-consent.ts` already models consent. `narrative-profile.ts` already holds
 * the intake answers. Duplicating any of that would be the exact drift this
 * whole reformat exists to undo.
 *
 * What was missing is the thing that decides whether a narrative may leave the
 * building, and how to get it back. That is this file.
 *
 * THE FOUR RULES, EACH ENFORCED BY A THROW
 * ----------------------------------------
 *   H2  The user receives their own copy BEFORE anything is posted anywhere.
 *       "Send the user a copy first, always" is a gate, not a courtesy.
 *
 *   H3  Posting is opt-in PER ARTIFACT. There is no global "allow publishing"
 *       setting, because a global setting is how one bad click publishes
 *       everything a person ever wrote. One consent authorizes exactly one
 *       artifact, and reusing it throws.
 *
 *   H6  If you cannot unpublish it, you do not publish it. A destination that
 *       cannot remove a post is refused at approval time, not discovered later.
 *
 *   H7  Metrics are counts. Never content. The metric function cannot see a
 *       narrative body and there is a test asserting the shape.
 */

/* ------------------------------------------------------------------ *
 * World
 * ------------------------------------------------------------------ */

export interface Destination {
  id: string;
  name: string;
  /** Rollback capability. False means we refuse to publish there at all. */
  supportsUnpublish: boolean;
}

export interface Artifact {
  id: string;
  narrativeId: string;
  userId: string;
  /** Which specific piece. One consent authorizes exactly one of these. */
  label: string;
}

export type PublicationStatus =
  | "approved"
  | "published"
  | "unpublished"
  | "failed";

export interface Publication {
  id: string;
  artifactId: string;
  destinationId: string;
  /** The user's own consent row for THIS artifact. */
  consentId: string;
  approvedByUserAt: string;
  idempotencyKey: string;
  externalRef: string | null;
  publishedAt: string | null;
  unpublishedAt: string | null;
  status: PublicationStatus;
}

export interface PublicationEvent {
  at: string;
  kind: "delivered" | "approved" | "published" | "unpublished" | "refused";
  detail: string;
}

export interface PublicationWorld {
  artifacts: Map<string, Artifact>;
  publications: Map<string, Publication>;
  destinations: Map<string, Destination>;
  /** consentId -> artifactId. One consent, one artifact, forever. */
  consentUse: Map<string, string>;
  /** narrativeId -> ISO timestamp the user was sent their own copy. */
  delivery: Map<string, string>;
  /** idempotencyKey -> publicationId. */
  idempotency: Map<string, string>;
  events: PublicationEvent[];
}

export function createPublicationWorld(): PublicationWorld {
  return {
    artifacts: new Map(),
    publications: new Map(),
    destinations: new Map(),
    consentUse: new Map(),
    delivery: new Map(),
    idempotency: new Map(),
    events: [],
  };
}

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

/** Test seam: reset the id counter so runs are byte-identical. */
export function __resetIdCounter(): void {
  counter = 0;
}

/* ------------------------------------------------------------------ *
 * Setup
 * ------------------------------------------------------------------ */

export function registerDestination(
  world: PublicationWorld,
  dest: Destination
): Destination {
  world.destinations.set(dest.id, dest);
  return dest;
}

export function registerArtifact(
  world: PublicationWorld,
  artifact: Artifact
): Artifact {
  if (!artifact.id || !artifact.narrativeId || !artifact.userId || !artifact.label) {
    throw new Error(
      "area H: an artifact needs an id, a narrativeId, a userId and a label. " +
        "An unnamed piece cannot be consented to individually."
    );
  }
  world.artifacts.set(artifact.id, artifact);
  return artifact;
}

/**
 * H2 — record that the user was sent their own copy. Nothing may be published
 * for this narrative until this has happened.
 */
export function recordDeliveryToUser(
  world: PublicationWorld,
  narrativeId: string,
  at: string
): void {
  if (!narrativeId || !at) {
    throw new Error("area H: delivery needs a narrativeId and a timestamp.");
  }
  world.delivery.set(narrativeId, at);
  world.events.push({
    at,
    kind: "delivered",
    detail: `copy sent to user for narrative ${narrativeId}`,
  });
}

export function wasDeliveredToUser(
  world: PublicationWorld,
  narrativeId: string
): boolean {
  return world.delivery.has(narrativeId);
}

/* ------------------------------------------------------------------ *
 * H6 — if you cannot unpublish it, you do not publish it
 * ------------------------------------------------------------------ */

export class UnpublishableDestination extends Error {
  constructor(public readonly destinationId: string) {
    super(
      `area H: destination '${destinationId}' cannot remove a post. ` +
        `If you cannot unpublish it, you do not publish it.`
    );
    this.name = "UnpublishableDestination";
  }
}

export function assertDestinationUnpublishable(dest: Destination): void {
  if (!dest.supportsUnpublish) throw new UnpublishableDestination(dest.id);
}

/* ------------------------------------------------------------------ *
 * H3 — no global publish setting
 * ------------------------------------------------------------------ */

const GLOBAL_PUBLISH_FLAGS = [
  "allowPublishing",
  "autoPublish",
  "publishByDefault",
  "autoShare",
  "shareEverything",
  "globalPublishConsent",
];

/**
 * A settings object is not allowed to carry a blanket publishing permission.
 * This exists so that a well-meaning future feature ("let users opt in once")
 * fails loudly instead of quietly widening consent for everyone.
 */
export function assertNoGlobalPublishFlag(settings: Record<string, unknown>): void {
  for (const flag of GLOBAL_PUBLISH_FLAGS) {
    if (flag in settings) {
      throw new Error(
        `area H: refusing a global publish flag '${flag}'. Posting is opt-in ` +
          `per artifact. A blanket setting is how one bad click publishes ` +
          `everything a person ever wrote.`
      );
    }
  }
}

/* ------------------------------------------------------------------ *
 * Approval
 * ------------------------------------------------------------------ */

export interface ApprovalRequest {
  artifactId: string;
  destinationId: string;
  consentId: string;
  approvedByUserAt: string;
  idempotencyKey: string;
}

export function approvePublication(
  world: PublicationWorld,
  req: ApprovalRequest
): Publication {
  // Idempotency first: a retry must not create a second publication.
  const existing = world.idempotency.get(req.idempotencyKey);
  if (existing) return world.publications.get(existing)!;

  const artifact = world.artifacts.get(req.artifactId);
  if (!artifact) throw new Error(`area H: unknown artifact '${req.artifactId}'.`);

  const dest = world.destinations.get(req.destinationId);
  if (!dest) throw new Error(`area H: unknown destination '${req.destinationId}'.`);

  // H2 — the user gets their own copy before anyone else does.
  if (!wasDeliveredToUser(world, artifact.narrativeId)) {
    throw new Error(
      `area H: refusing to approve publication of narrative ` +
        `'${artifact.narrativeId}' before the user was sent their own copy. ` +
        `Send it first, always.`
    );
  }

  // H6 — rollback or nothing.
  assertDestinationUnpublishable(dest);

  if (!req.consentId) {
    throw new Error(
      "area H: every artifact needs its own consent row. There is no global setting."
    );
  }

  // H3 — one consent authorizes exactly one artifact.
  const usedFor = world.consentUse.get(req.consentId);
  if (usedFor && usedFor !== artifact.id) {
    throw new Error(
      `area H: consent '${req.consentId}' already authorized artifact ` +
        `'${usedFor}'. One consent, one artifact. Ask again for this one.`
    );
  }
  if (!usedFor) world.consentUse.set(req.consentId, artifact.id);

  const publication: Publication = {
    id: nextId("pub"),
    artifactId: artifact.id,
    destinationId: dest.id,
    consentId: req.consentId,
    approvedByUserAt: req.approvedByUserAt,
    idempotencyKey: req.idempotencyKey,
    externalRef: null,
    publishedAt: null,
    unpublishedAt: null,
    status: "approved",
  };

  world.publications.set(publication.id, publication);
  world.idempotency.set(req.idempotencyKey, publication.id);
  world.events.push({
    at: req.approvedByUserAt,
    kind: "approved",
    detail: `${artifact.label} -> ${dest.name}`,
  });
  return publication;
}

/* ------------------------------------------------------------------ *
 * Publish / unpublish
 * ------------------------------------------------------------------ */

export function publish(
  world: PublicationWorld,
  publicationId: string,
  opts: { at: string; externalRef: string }
): Publication {
  const pub = world.publications.get(publicationId);
  if (!pub) throw new Error(`area H: unknown publication '${publicationId}'.`);

  if (pub.status === "published") return pub;

  const dest = world.destinations.get(pub.destinationId)!;
  assertDestinationUnpublishable(dest);

  const updated: Publication = {
    ...pub,
    status: "published",
    publishedAt: opts.at,
    externalRef: opts.externalRef,
  };
  world.publications.set(pub.id, updated);
  world.events.push({
    at: opts.at,
    kind: "published",
    detail: `${pub.artifactId} -> ${dest.name} (${opts.externalRef})`,
  });
  return updated;
}

/**
 * H6 — the rollback. Publishing is reversible or it does not happen.
 * Unpublishing is recorded as an event and the row is retained, never deleted.
 */
export function unpublish(
  world: PublicationWorld,
  publicationId: string,
  opts: { at: string }
): Publication {
  const pub = world.publications.get(publicationId);
  if (!pub) throw new Error(`area H: unknown publication '${publicationId}'.`);

  if (pub.status === "unpublished") return pub;
  if (pub.status !== "published") {
    throw new Error(
      `area H: cannot unpublish a publication in status '${pub.status}'. ` +
        `Only a published item can be removed.`
    );
  }

  const updated: Publication = {
    ...pub,
    status: "unpublished",
    unpublishedAt: opts.at,
  };
  world.publications.set(pub.id, updated);
  world.events.push({
    at: opts.at,
    kind: "unpublished",
    detail: `removed ${pub.externalRef ?? pub.artifactId} from ${pub.destinationId}`,
  });
  return updated;
}

/* ------------------------------------------------------------------ *
 * H7 — metrics are counts
 * ------------------------------------------------------------------ */

export interface PublicationMetrics {
  approved: number;
  published: number;
  unpublished: number;
  failed: number;
  liveNow: number;
  destinationsUsed: number;
  artifactsConsented: number;
}

/**
 * Counts only. This function is never handed a narrative body, and the shape
 * below is asserted in tests: every value is a number. No strings can appear
 * in metrics, so no content can leak through them.
 */
export function publicationMetrics(world: PublicationWorld): PublicationMetrics {
  const all = [...world.publications.values()];
  const live = all.filter((p) => p.status === "published");
  return {
    approved: all.filter((p) => p.status === "approved").length,
    published: all.filter((p) => p.status === "published").length,
    unpublished: all.filter((p) => p.status === "unpublished").length,
    failed: all.filter((p) => p.status === "failed").length,
    liveNow: live.length,
    destinationsUsed: new Set(all.map((p) => p.destinationId)).size,
    artifactsConsented: world.consentUse.size,
  };
}

export function assertMetricsAreCountsOnly(m: PublicationMetrics): void {
  for (const [key, value] of Object.entries(m)) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error(
        `area H: metric '${key}' is not a number. Metrics are counts. ` +
          `If a string can appear here, content can leak through here.`
      );
    }
  }
}

/* ------------------------------------------------------------------ *
 * Audit
 * ------------------------------------------------------------------ */

/** Every artifact that has been approved but not yet removed. */
export function livePublications(world: PublicationWorld): Publication[] {
  return [...world.publications.values()].filter((p) => p.status === "published");
}

/** Everything, in order. The row is never deleted, so this is a full history. */
export function publicationHistory(world: PublicationWorld): PublicationEvent[] {
  return [...world.events];
}

/* ------------------------------------------------------------------ *
 * H4 — scan the narrative, save only what is actually in it
 *
 * The narrative is the source. The database is the store. Never the reverse.
 *
 * A model may PROPOSE facts. It may not author them. Three guards run on every
 * proposal, and all three exist because each has broken a real product:
 *
 *   1. The fact must point at a section that exists. A fact from nowhere is
 *      not traceable and cannot be shown to the person who wrote the text.
 *
 *   2. NO INVENTED DATES. Any year in a proposed fact must appear in the
 *      user's own words. This is the same rule the letter composer already
 *      enforces: invented dates must be impossible by construction.
 *
 *   3. Evidence defaults to "self-reported" and NEVER silently becomes
 *      "documented". Promotion to documented requires a citation, because
 *      calling something documented without the document is a false claim.
 * ------------------------------------------------------------------ */

export type FactEvidence = "self-reported" | "documented";

export interface NarrativeSectionRef {
  id: string;
  /** The user's own words for this section. */
  text: string;
}

export interface ProposedFact {
  sectionId: string;
  label: string;
  value: string;
  evidenceLevel?: FactEvidence;
  /** Required if evidenceLevel is "documented". */
  citation?: { sourceId: string; url: string; quote: string } | null;
}

export interface AcceptedFact {
  sectionId: string;
  label: string;
  value: string;
  evidenceLevel: FactEvidence;
  citation: ProposedFact["citation"];
}

export interface RejectedFact {
  fact: ProposedFact;
  reason: string;
}

export interface ScanResult {
  accepted: AcceptedFact[];
  rejected: RejectedFact[];
}

/** Years the model cannot know unless the person wrote them. */
export function extractYears(text: string): string[] {
  const matches = text.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  return Array.from(new Set(matches));
}

export function scanNarrative(
  sections: NarrativeSectionRef[],
  proposed: ProposedFact[]
): ScanResult {
  const byId = new Map(sections.map((s) => [s.id, s]));
  const accepted: AcceptedFact[] = [];
  const rejected: RejectedFact[] = [];

  for (const fact of proposed) {
    const section = byId.get(fact.sectionId);
    if (!section) {
      rejected.push({
        fact,
        reason: `section '${fact.sectionId}' does not exist in this narrative`,
      });
      continue;
    }
    if (!fact.label || !fact.value) {
      rejected.push({ fact, reason: "a fact needs a label and a value" });
      continue;
    }

    // No invented dates.
    const narrativeYears = new Set(extractYears(section.text));
    const invented = extractYears(fact.value).filter((y) => !narrativeYears.has(y));
    if (invented.length > 0) {
      rejected.push({
        fact,
        reason:
          `year(s) ${invented.join(", ")} do not appear in the user's own words ` +
          `for this section. Invented dates are impossible by construction.`,
      });
      continue;
    }

    // Evidence never silently escalates.
    const level: FactEvidence = fact.evidenceLevel ?? "self-reported";
    if (level === "documented" && !fact.citation) {
      rejected.push({
        fact,
        reason:
          "marked documented without a citation. Calling something documented " +
          "without the document is a false claim.",
      });
      continue;
    }

    accepted.push({
      sectionId: fact.sectionId,
      label: fact.label,
      value: fact.value,
      evidenceLevel: level,
      citation: fact.citation ?? null,
    });
  }

  return { accepted, rejected };
}

/** Counts only — same rule as the rest of this file. */
export function scanMetrics(result: ScanResult): { accepted: number; rejected: number } {
  return { accepted: result.accepted.length, rejected: result.rejected.length };
}
