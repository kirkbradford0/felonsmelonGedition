/**
 * fm-pipeline.ts — the composed A-H record flow, as a callable module.
 *
 * The A-H order is: A fetch/extract -> B filter -> C view -> D role gate ->
 * E path -> H deliver/publish -> F payments. D is a gate, not a data stage.
 */
import * as A from "./fm-fetch";
import * as B from "./fm-record-filter";
import * as C from "./fm-record-columns";
import * as D from "./fm-roles";
import * as E from "./fm-path";
import * as F from "./fm-payments";
import * as H from "./fm-publication";

export const PIPELINE_VERSION = 1;

export interface PathItemSpec {
  id: string;
  kind: E.PathItemKind;
  title: string;
  detail: string;
  quote: string;
}

export interface PublicationSpec {
  destination: H.Destination;
  artifact: { id: string; narrativeId: string; label: string };
  consentId: string;
  approvedByUserAt: string;
  idempotencyKey: string;
  externalRef: string;
  at: string;
  unpublish?: boolean;
}

export interface PaymentSpec {
  plan: F.Plan;
  rail: F.RailId;
  occurredAt: string;
  externalRef: string;
  refund?: boolean;
}

export interface RecordFlowInput {
  userId: string;
  fetch: {
    world: A.FetchWorld;
    sourceId: string;
    nowMs: number;
    spec: A.ExtractionSpec;
  };
  subject: B.Subject;
  jurisdiction: string;
  recordId: string;
  matchConfidence?: number;
  role?: D.RoleId;
  eventDates?: Record<string, string | null>;
  path: {
    readiness: E.Readiness;
    items: PathItemSpec[];
    generatedAt: string;
  };
  publication?: PublicationSpec;
  payment?: PaymentSpec;
}

export interface PipelineChecks {
  provenance: boolean;
  reportabilityStable: boolean;
  citationResolves: boolean;
  pathValid: boolean;
  roleClean: boolean;
  paymentNetsZero: boolean | null;
  publicationState: "published" | "unpublished" | null;
}

export interface RecordFlowResult {
  version: number;
  raw: A.RawFetch;
  fields: A.ExtractedFields;
  needsReview: boolean;
  record: B.RawRecord;
  filtered: B.FilteredRecord[];
  view: C.RecordView;
  path: E.UserPath;
  role: D.RoleId;
  publication: H.Publication | null;
  payment: {
    charge: F.PaymentEvent;
    refund: F.PaymentEvent | null;
    reconciliation: F.Reconciliation | null;
  } | null;
  fetchLedger: A.FetchEvent[];
  checks: PipelineChecks;
}

export function buildRawRecord(
  raw: A.RawFetch,
  fields: A.ExtractedFields,
  subject: B.Subject,
  jurisdiction: string,
  recordId: string,
  matchConfidence?: number,
): B.RawRecord {
  return {
    id: recordId,
    sourceId: raw.sourceId,
    fullName: subject.fullName,
    dateOfBirth: subject.dateOfBirth ?? null,
    jurisdiction,
    eventDate: fields.eventDate ?? null,
    disposition: fields.disposition ?? null,
    matchConfidence: matchConfidence ?? 0.95,
  };
}

export async function runRecordFlow(
  input: RecordFlowInput,
): Promise<RecordFlowResult> {
  const role = input.role ?? ("ALPHA" as D.RoleId);

  D.assertCanWrite(role, "records");
  D.assertCanRead(role, "sources");

  const raw = await A.fetchSource(
    input.fetch.world,
    input.fetch.sourceId,
    input.fetch.nowMs,
  );
  const fields = A.extractFields(input.fetch.world, raw.sha256, input.fetch.spec);
  const needsReview = A.needsReview(fields);

  const record = buildRawRecord(
    raw,
    fields,
    input.subject,
    input.jurisdiction,
    input.recordId,
    input.matchConfidence,
  );
  const filtered = B.filterRecords([record], input.subject, {
    now: new Date(input.fetch.nowMs),
  });

  const source = input.fetch.world.sources.get(raw.sourceId);
  if (!source) {
    throw new Error(
      `fm-pipeline: source '${raw.sourceId}' vanished from the fetch world.`,
    );
  }
  const eventDates = input.eventDates ?? { [record.id]: record.eventDate ?? null };
  const view = C.buildRecordView(B.sortByImpact(filtered), eventDates, {
    jurisdiction: input.jurisdiction,
    sourceById: { [record.id]: raw.sourceId },
    generatedAt: input.path.generatedAt,
  });

  const items = input.path.items.map((item) =>
    E.buildPathItem({
      id: item.id,
      kind: item.kind,
      title: item.title,
      detail: item.detail,
      citation: { sourceId: source.id, url: source.url, quote: item.quote },
    }),
  );
  const userPath = E.createPath({
    userId: input.userId,
    readiness: input.path.readiness,
    items,
    generatedAt: input.path.generatedAt,
  });
  const pathValidation = E.validatePath(userPath);

  let publication: H.Publication | null = null;
  if (input.publication) {
    const spec = input.publication;
    const world = H.createPublicationWorld();
    H.registerDestination(world, spec.destination);
    H.registerArtifact(world, { ...spec.artifact, userId: input.userId });
    H.recordDeliveryToUser(world, spec.artifact.narrativeId, spec.at);
    const approval = H.approvePublication(world, {
      artifactId: spec.artifact.id,
      destinationId: spec.destination.id,
      consentId: spec.consentId,
      approvedByUserAt: spec.approvedByUserAt,
      idempotencyKey: spec.idempotencyKey,
    });
    publication = H.publish(world, approval.id, {
      at: spec.at,
      externalRef: spec.externalRef,
    });
    if (spec.unpublish) {
      publication = H.unpublish(world, approval.id, { at: spec.at });
    }
    H.assertMetricsAreCountsOnly(H.publicationMetrics(world));
  }

  let payment: RecordFlowResult["payment"] = null;
  if (input.payment) {
    const spec = input.payment;
    F.assertPlanSellable(spec.plan);
    const charge = F.recordPayment({
      userId: input.userId,
      planId: spec.plan.id,
      rail: spec.rail,
      amountCents: spec.plan.priceCents,
      kind: "charge",
      status: "paid",
      occurredAt: spec.occurredAt,
      externalRef: spec.externalRef,
    });
    let refund: F.PaymentEvent | null = null;
    let reconciliation: F.Reconciliation | null = null;
    if (spec.refund) {
      refund = F.refundOf(charge);
      reconciliation = F.reconcile([charge, refund]);
      F.assertReconcilable([charge, refund]);
    }
    payment = { charge, refund, reconciliation };
  }

  const checks: PipelineChecks = {
    provenance: view.rows.every((row) => row.sourceId === raw.sourceId),
    reportabilityStable: view.rows.every((row) => {
      const match = filtered.find((item) => item.id === row.id);
      return match ? match.reportable === row.reportable : false;
    }),
    citationResolves: userPath.items.every(
      (item) =>
        item.citation.sourceId === raw.sourceId &&
        item.citation.url === raw.url,
    ),
    pathValid: pathValidation.ok,
    roleClean: D.auditRoleTable().length === 0,
    paymentNetsZero: payment?.reconciliation
      ? payment.reconciliation.netCents === 0
      : null,
    publicationState: publication
      ? publication.status === "unpublished"
        ? "unpublished"
        : "published"
      : null,
  };

  return {
    version: PIPELINE_VERSION,
    raw,
    fields,
    needsReview,
    record,
    filtered,
    view,
    path: userPath,
    role,
    publication,
    payment,
    fetchLedger: A.fetchLedger(input.fetch.world),
    checks,
  };
}
