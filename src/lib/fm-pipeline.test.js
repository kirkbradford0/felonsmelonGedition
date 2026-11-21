/**
 * fm-pipeline.test.js — end-to-end integration.
 *
 * Every module has unit tests. Unit tests prove a module behaves. They cannot
 * prove the modules COMPOSE, which is where integration bugs actually live:
 * a citation that does not trace back to the fetch it came from, a record that
 * gets marked unreportable and then published anyway, a role that reads the
 * vault because nobody checked at that step.
 *
 * These tests run one person's record through A -> B -> C -> D -> E -> H, with
 * F for money, and assert the invariants that only exist BETWEEN the modules.
 *
 * No network. The fetcher is a fake. Timestamps are fixed.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

Module._extensions[".ts"] = function transpileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(transpiled.outputText, filename);
};

function load(rel) {
  const filePath = path.join(__dirname, rel);
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filePath,
  });
  const mod = new Module(filePath, module);
  mod.filename = filePath;
  mod.paths = Module._nodeModulePaths(path.dirname(filePath));
  mod._compile(transpiled.outputText, filePath);
  return mod.exports;
}

// --- A: intake
const A = load("./fm-fetch.ts");
// --- B: filter
const B = load("./fm-record-filter.ts");
// --- C: columns
const C = load("./fm-record-columns.ts");
// --- D: roles
const D = load("./fm-roles.ts");
// --- E: path
const E = load("./fm-path.ts");
// --- F: payments
const F = load("./fm-payments.ts");
// --- H: publication
const H = load("./fm-publication.ts");

/* ------------------------------------------------------------------ *
 * The fixture: one person, one source, two records
 * ------------------------------------------------------------------ */

const AT = "2026-10-03T12:00:00Z";
const NOW_MS = Date.parse(AT);
const TOS_REVIEWED = "2026-09-15"; // 18 days before AT

const SOURCE = {
  id: "src-ut-courts",
  name: "Utah District Court records",
  url: "https://www.utcourts.gov/case/186017",
  sourceType: "public-record",
  robotsOk: true,
  tosReviewed: TOS_REVIEWED,
  bulkRestrict: null,
  fcrcScope: true,
  active: true,
};

const SUBJECT = {
  fullName: "Kirk Reed Bradford",
  dateOfBirth: "1980-04-04",
  jurisdiction: "UT",
};

const COURT_PAGE = [
  "<html><body>",
  "Case No. 161100123",
  "Defendant: Kirk Reed Bradford",
  "DOB: 1980-04-04",
  "Disposition: Dismissed",
  "Date: 2016-08-11",
  "</body></html>",
].join("\n");

function fakeFetcher(body) {
  return async () => ({ status: 200, body });
}

function fetchWorld(body = COURT_PAGE) {
  const w = A.createFetchWorld({
    config: {
      userAgent: "FelonsMelonBot/1.0 (+https://felonsmelon.com/bot)",
      rateLimitMs: A.MIN_RATE_LIMIT_MS,
      respectRobots: true,
      networkEnabled: true,
    },
    fetcher: fakeFetcher(body),
  });
  A.registerSource(w, SOURCE, AT);
  return w;
}

/** A raw record shaped the way area A would hand it to area B. */
function rawRecord(overrides) {
  return Object.assign(
    {
      id: "rec-dismissal",
      sourceId: SOURCE.id,
      fullName: SUBJECT.fullName,
      dateOfBirth: SUBJECT.dateOfBirth,
      jurisdiction: "UT",
      eventDate: "2016-08-11",
      disposition: "Dismissed",
      offenseClass: "Class A misdemeanor",
      matchConfidence: 0.95,
    },
    overrides
  );
}

/* ================================================================== *
 * A -> B : the fetch feeds the filter, and the provenance survives
 * ================================================================== */

test("A->B: a fetched payload extracts into a record the filter can classify", async () => {
  const w = fetchWorld();
  const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);

  const fields = A.extractFields(w, raw.sha256, {
    disposition: (b) => {
      const m = b.match(/Disposition:\s*([^\n<]+)/i);
      return m ? m[1] : null;
    },
    caseNumber: (b) => {
      const m = b.match(/Case No\.?\s*([0-9]+)/i);
      return m ? m[1] : null;
    },
    eventDate: (b) => {
      const m = b.match(/Date:\s*([0-9-]+)/i);
      return m ? m[1] : null;
    },
  });

  assert.equal(A.needsReview(fields), false, "every field was found");

  const record = rawRecord({
    disposition: fields.disposition,
    eventDate: fields.eventDate,
  });

  const [filtered] = B.filterRecords([record], SUBJECT, { now: new Date(NOW_MS) });
  assert.equal(filtered.disposition, "nonconviction");
  assert.equal(filtered.bucket, "PUBLIC_NONCONVICTION");
});

test("A->B: a missing field becomes a review marker and the row is held", async () => {
  // a page with no disposition on it
  const w = fetchWorld("<html>Case No. 161100123. Defendant: Kirk Reed Bradford</html>");
  const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);

  const fields = A.extractFields(w, raw.sha256, {
    disposition: (b) => {
      const m = b.match(/Disposition:\s*([^\n<]+)/i);
      return m ? m[1] : null;
    },
  });

  assert.equal(fields.disposition, A.NOT_FOUND);
  assert.equal(A.needsReview(fields), true);

  // The marker must not be mistaken for a real disposition downstream.
  const record = rawRecord({ disposition: fields.disposition });
  const [filtered] = B.filterRecords([record], SUBJECT, { now: new Date(NOW_MS) });
  assert.ok(filtered.requiresReview, "held for a human");
  assert.equal(filtered.reportable, false, "and not reported while held");
});

/* ================================================================== *
 * B -> C : nothing unreportable becomes reportable in the view
 * ================================================================== */

test("B->C: the view cannot make an unreportable row look reportable", () => {
  const records = [
    rawRecord({ id: "old-dismissal", eventDate: "2016-08-11", disposition: "Dismissed" }),
    rawRecord({ id: "conviction", eventDate: "2019-04-02", disposition: "Guilty" }),
  ];
  const filtered = B.sortByImpact(
    B.filterRecords(records, SUBJECT, { now: new Date(NOW_MS) })
  );
  const view = C.buildRecordView(filtered, {}, { jurisdiction: "UT", generatedAt: AT });

  const oldRow = view.rows.find((r) => r.id === "old-dismissal");
  const convRow = view.rows.find((r) => r.id === "conviction");

  assert.equal(oldRow.reportable, false, "a 10-year-old dismissal stays unreportable");
  assert.equal(convRow.reportable, true, "a conviction has no federal time limit");

  // and the markdown cannot contradict the model
  const md = C.renderMarkdownTable(view);
  const oldLine = md.split("\n").find((l) => l.includes("old-dismissal") || l.includes("2016-08-11"));
  assert.ok(oldLine.includes("NO"), "the rendered row says NO");
});

test("B->C: the citation column traces back to the fetched source", async () => {
  const w = fetchWorld();
  const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);
  assert.equal(raw.sourceId, SOURCE.id);
  assert.equal(raw.url, SOURCE.url);

  const [filtered] = B.filterRecords([rawRecord({})], SUBJECT, { now: new Date(NOW_MS) });
  const view = C.buildRecordView(
    [filtered],
    { "rec-dismissal": "2016-08-11" },
    { sourceById: { "rec-dismissal": raw.sourceId }, jurisdiction: "UT" }
  );

  // the chain closes: view row -> source id -> the fetch that produced it
  assert.equal(view.rows[0].sourceId, SOURCE.id);
  assert.equal(w.sources.get(view.rows[0].sourceId).url, raw.url);
  assert.equal(w.fetches.get(raw.sha256).sourceId, SOURCE.id);
});

test("C: expungement in the view cites or refuses, never concludes", () => {
  const [filtered] = B.filterRecords([rawRecord({})], SUBJECT, { now: new Date(NOW_MS) });
  const view = C.buildRecordView([filtered], {}, { jurisdiction: "UT" });
  assert.equal(view.rows[0].expungement.note, C.REVIEW_COUNSEL);
  assert.equal(view.rows[0].expungement.isAdvice, false);
});

/* ================================================================== *
 * D : roles govern the flow and never touch the vault
 * ================================================================== */

test("D: no role in the pipeline can read evidence or secrets", () => {
  assert.deepEqual(D.auditRoleTable(), []);
  for (const roleId of Object.keys(D.ROLES)) {
    assert.throws(() => D.assertCanRead(roleId, "evidence"), D.ScopeViolation);
    assert.throws(() => D.assertCanRead(roleId, "secrets"), D.ScopeViolation);
    assert.throws(() => D.assertCanWrite(roleId, "secrets"), D.ScopeViolation);
  }
});

test("D: the flow moves by Patriarch rotation, and every rotation teaches", () => {
  let state = D.initialRotationState(AT);

  // Alpha holds the seat: it senses and writes records
  assert.equal(state.current, "ALPHA");
  assert.doesNotThrow(() => D.assertCanWrite("ALPHA", "records"));

  // Alpha cannot promote itself
  assert.throws(
    () => D.rotate(state, { decidedBy: "ALPHA", mode: "daily", at: AT, reason: "I am done" }),
    /must be decided by PATRIARCH/
  );

  // the Patriarch rotates, and the outgoing role teaches
  state = D.rotate(state, {
    decidedBy: "PATRIARCH",
    mode: "daily",
    at: AT,
    reason: "Alpha finished the source register",
  });
  assert.equal(state.current, "BRAVO");

  const lesson = D.rotationToSlate(
    state.log[0],
    "A missing disposition is not a non-conviction. It is unknown.",
    "rec-dismissal"
  );
  assert.equal(lesson.role, "ALPHA", "the role that saw it teaches it");
  assert.ok(lesson.lesson.length > 10);
});

test("D: a supporting role receives a question, never the history", () => {
  assert.throws(
    () =>
      D.buildTaskEnvelope({
        to: "CHARLIE",
        issuedBy: "ALPHA",
        question: "Did the filter mislabel the dismissal?",
        contextRef: "rec-dismissal",
        issuedAt: AT,
        records: [rawRecord({})], // smuggling the context
      }),
    /refusing to attach 'records'/
  );

  const ok = D.buildTaskEnvelope({
    to: "CHARLIE",
    issuedBy: "ALPHA",
    question: "Did the filter mislabel the dismissal?",
    contextRef: "rec-dismissal",
    issuedAt: AT,
  });
  assert.equal(ok.contextRef, "rec-dismissal");
});

/* ================================================================== *
 * B -> E : the path carries the same citation, and gives no advice
 * ================================================================== */

test("B->E: a path item cites the source the record came from", async () => {
  const w = fetchWorld();
  const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);
  const source = w.sources.get(SOURCE.id);

  const [filtered] = B.filterRecords([rawRecord({})], SUBJECT, { now: new Date(NOW_MS) });

  const item = E.buildPathItem({
    id: "p1",
    kind: "visibility",
    title: "This item is listed as public",
    detail: "The court record shows a dismissal entered on 2016-08-11.",
    citation: {
      sourceId: source.id,
      url: source.url,
      quote: "Disposition: Dismissed",
    },
  });

  // the citation resolves all the way back to the stored payload
  assert.equal(item.citation.sourceId, raw.sourceId);
  assert.equal(w.sources.get(item.citation.sourceId).url, raw.url);
  assert.ok(w.fetches.has(raw.sha256));
  assert.equal(filtered.bucket, "PUBLIC_NONCONVICTION");
});

test("B->E: a path cannot be built that gives advice about the record", () => {
  assert.throws(
    () =>
      E.buildPathItem({
        id: "bad",
        kind: "statute",
        title: "You should file a petition to expunge this",
        detail: "quoted text",
        citation: { sourceId: SOURCE.id, url: SOURCE.url, quote: "x" },
      }),
    E.AdviceViolation
  );
});

test("E: the assembled path validates clean with the not-legal-advice disclaimer", () => {
  const p = E.createPath({
    userId: "u1",
    readiness: "needs-income-now",
    items: [
      E.buildPathItem({
        id: "p1",
        kind: "visibility",
        title: "This item is listed as public",
        detail: "The court record shows a dismissal.",
        citation: { sourceId: SOURCE.id, url: SOURCE.url, quote: "Disposition: Dismissed" },
      }),
    ],
    milestones: [
      E.buildMilestone({
        id: "m1",
        label: "Completed inpatient treatment",
        evidenceLevel: "self-reported",
      }),
    ],
    generatedAt: AT,
  });

  const v = E.validatePath(p);
  assert.deepEqual(v.problems, []);
  assert.equal(p.disclaimer, E.NOT_LEGAL_ADVICE);
  assert.equal(p.lane, "fresh_start", "routed into an existing lane, not a new one");
});

/* ================================================================== *
 * H : the user gets their copy first, and it can come back down
 * ================================================================== */

test("H: nothing publishes before the user has their own copy", () => {
  const world = H.createPublicationWorld();
  H.registerDestination(world, {
    id: "own-site",
    name: "felonsmelon.com",
    supportsUnpublish: true,
  });
  H.registerArtifact(world, {
    id: "art-1",
    narrativeId: "n-1",
    userId: "u1",
    label: "Full narrative",
  });

  assert.throws(
    () =>
      H.approvePublication(world, {
        artifactId: "art-1",
        destinationId: "own-site",
        consentId: "c-1",
        approvedByUserAt: AT,
        idempotencyKey: "k1",
      }),
    /before the user was sent their own copy/
  );
});

/* ================================================================== *
 * F : money in, money out, nets to zero
 * ================================================================== */

test("F: a charge refunds back to zero, and reconciles", () => {
  const plan = {
    id: "starter",
    name: "Starter",
    priceCents: 1900,
    refundWindowDays: 14,
    includes: ["The free letter flow"],
    excludes: ["Legal advice"],
    creditRepair: false,
    chargesBeforePerformance: false,
  };

  assert.doesNotThrow(() => F.assertPlanSellable(plan));
  assert.equal(F.isWithinRefundWindow(plan, NOW_MS, NOW_MS + 3 * 86400000), true);

  const charge = F.recordPayment({
    userId: "u1",
    planId: plan.id,
    rail: "stripe",
    amountCents: plan.priceCents,
    kind: "charge",
    status: "paid",
    occurredAt: AT,
    externalRef: "pi_pipeline_1",
  });
  const refund = F.refundOf(charge);

  const r = F.reconcile([charge, refund]);
  assert.equal(r.grossCents, 1900);
  assert.equal(r.refundedCents, 1900);
  assert.equal(r.netCents, 0, "money nets to zero after a refund");
  assert.doesNotThrow(() => F.assertReconcilable([charge, refund]));
});

test("F: an irreversible rail cannot be offered to the pipeline", () => {
  assert.throws(
    () => F.assertRailOfferable(F.DEFAULT_RAILS.find((r) => r.id === "crypto")),
    F.RailNotOffered
  );
  assert.throws(
    () =>
      F.recordPayment({
        userId: "u1",
        planId: "s",
        rail: "stripe",
        amountCents: 100,
        kind: "charge",
        status: "paid",
        occurredAt: AT,
        externalRef: "4242424242424242",
      }),
    F.CardDataPresent
  );
});

/* ================================================================== *
 * THE FULL FLOW — one record, every stage, no invariant broken
 * ================================================================== */

test("FULL FLOW: fetch, filter, view, path, deliver, publish, unpublish, refund", async () => {
  // ---- A: intake -------------------------------------------------
  const w = fetchWorld();
  const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);
  const fields = A.extractFields(w, raw.sha256, {
    disposition: (b) => {
      const m = b.match(/Disposition:\s*([^\n<]+)/i);
      return m ? m[1] : null;
    },
    eventDate: (b) => {
      const m = b.match(/Date:\s*([0-9-]+)/i);
      return m ? m[1] : null;
    },
  });
  assert.equal(A.needsReview(fields), false);

  // ---- D: the role holding the seat may write records ------------
  D.assertCanWrite("ALPHA", "records");
  D.assertCanRead("ALPHA", "sources");
  assert.throws(() => D.assertCanRead("ALPHA", "evidence"), D.ScopeViolation);

  // ---- B: filter -------------------------------------------------
  const record = rawRecord({
    disposition: fields.disposition,
    eventDate: fields.eventDate,
  });
  const filtered = B.filterRecords([record], SUBJECT, { now: new Date(NOW_MS) });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].reportable, false, "an eleven-year-old dismissal is out of window");

  // ---- C: view ---------------------------------------------------
  const view = C.buildRecordView(
    B.sortByImpact(filtered),
    { "rec-dismissal": fields.eventDate },
    { sourceById: { "rec-dismissal": raw.sourceId }, jurisdiction: "UT", generatedAt: AT }
  );
  assert.equal(view.unreportableCount, 1);
  assert.match(C.visibilityCallout(view), /items are NOT public|listed as public/);

  // ---- E: path ---------------------------------------------------
  const authPath = E.createPath({
    userId: "u1",
    readiness: "needs-stability-first",
    items: [
      E.buildPathItem({
        id: "p1",
        kind: "statute",
        title: "The court record shows a dismissal from 2016",
        detail: fields.disposition,
        citation: {
          sourceId: SOURCE.id,
          url: SOURCE.url,
          quote: `Disposition: ${fields.disposition}`,
        },
      }),
    ],
    generatedAt: AT,
  });
  assert.equal(E.validatePath(authPath).ok, true);
  assert.equal(authPath.lane, "rebuild");

  // ---- H: deliver, approve, publish, unpublish -------------------
  const pub = H.createPublicationWorld();
  H.registerDestination(pub, { id: "site", name: "felonsmelon.com", supportsUnpublish: true });
  H.registerArtifact(pub, { id: "art-full", narrativeId: "n-1", userId: "u1", label: "Narrative" });

  H.recordDeliveryToUser(pub, "n-1", AT);
  const approval = H.approvePublication(pub, {
    artifactId: "art-full",
    destinationId: "site",
    consentId: "user-consent-1",
    approvedByUserAt: AT,
    idempotencyKey: "flow-1",
  });
  const live = H.publish(pub, approval.id, { at: AT, externalRef: "site-ref-1" });
  assert.equal(live.status, "published");
  assert.equal(H.livePublications(pub).length, 1);

  const removed = H.unpublish(pub, approval.id, { at: AT });
  assert.equal(removed.status, "unpublished");
  assert.equal(H.livePublications(pub).length, 0);

  const metrics = H.publicationMetrics(pub);
  assert.doesNotThrow(() => H.assertMetricsAreCountsOnly(metrics));

  // ---- F: money --------------------------------------------------
  const charge = F.recordPayment({
    userId: "u1",
    planId: "starter",
    rail: "stripe",
    amountCents: 1900,
    kind: "charge",
    status: "paid",
    occurredAt: AT,
    externalRef: "pi_flow_1",
  });
  const rec = F.reconcile([charge, F.refundOf(charge)]);
  assert.equal(rec.netCents, 0);

  // ---- cross-cutting: the audit still passes at the end ----------
  assert.deepEqual(D.auditRoleTable(), []);
  assert.deepEqual(E.validatePath(authPath).problems, []);
});

/* ================================================================== *
 * Determinism across the whole flow
 * ================================================================== */

test("the full flow is deterministic", async () => {
  const run = async () => {
    const w = fetchWorld();
    const raw = await A.fetchSource(w, SOURCE.id, NOW_MS);
    const filtered = B.filterRecords(
      [rawRecord({})],
      SUBJECT,
      { now: new Date(NOW_MS) }
    );
    const view = C.buildRecordView(filtered, {}, { jurisdiction: "UT", generatedAt: AT });
    return JSON.stringify({
      sha: raw.sha256,
      bytes: raw.bytes,
      filtered,
      markdown: C.renderMarkdownTable(view),
      ledger: A.fetchLedger(w),
    });
  };
  assert.equal(await run(), await run());
});
