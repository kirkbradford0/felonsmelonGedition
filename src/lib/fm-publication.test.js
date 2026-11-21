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

function loadTypeScriptModule(relativePath) {
  const filePath = path.join(__dirname, relativePath);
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

const p = loadTypeScriptModule("./fm-publication.ts");
const {
  createPublicationWorld,
  registerDestination,
  registerArtifact,
  recordDeliveryToUser,
  wasDeliveredToUser,
  assertDestinationUnpublishable,
  assertNoGlobalPublishFlag,
  approvePublication,
  publish,
  unpublish,
  publicationMetrics,
  assertMetricsAreCountsOnly,
  livePublications,
  publicationHistory,
  UnpublishableDestination,
  __resetIdCounter,
  scanNarrative,
  extractYears,
  scanMetrics,
} = p;

const AT = "2026-10-03T12:00:00Z";

function makeWorld() {
  __resetIdCounter();
  const w = createPublicationWorld();
  registerDestination(w, { id: "own-site", name: "felonsmelon.com profile", supportsUnpublish: true });
  registerDestination(w, { id: "print-shop", name: "Third-party print service", supportsUnpublish: false });
  registerArtifact(w, { id: "art-narrative", narrativeId: "n-1", userId: "u1", label: "Full narrative" });
  registerArtifact(w, { id: "art-summary", narrativeId: "n-1", userId: "u1", label: "One-page summary" });
  return w;
}

const REQ = {
  artifactId: "art-narrative",
  destinationId: "own-site",
  consentId: "consent-1",
  approvedByUserAt: AT,
  idempotencyKey: "key-1",
};

/* ------------------------------------------------------------------ *
 * H2 — the user gets their own copy first
 * ------------------------------------------------------------------ */

test("approval is refused before the user was sent their own copy", () => {
  const w = makeWorld();
  assert.equal(wasDeliveredToUser(w, "n-1"), false);
  assert.throws(() => approvePublication(w, REQ), /before the user was sent their own copy/);
});

test("after delivery, approval proceeds", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  assert.equal(wasDeliveredToUser(w, "n-1"), true);
  const pub = approvePublication(w, REQ);
  assert.equal(pub.status, "approved");
});

test("delivery for one narrative does not unlock another", () => {
  const w = makeWorld();
  registerArtifact(w, { id: "art-other", narrativeId: "n-2", userId: "u1", label: "Other narrative" });
  recordDeliveryToUser(w, "n-1", AT);
  assert.throws(
    () => approvePublication(w, { ...REQ, artifactId: "art-other", consentId: "c-other", idempotencyKey: "k-other" }),
    /before the user was sent their own copy/
  );
});

test("delivery requires real arguments", () => {
  const w = makeWorld();
  assert.throws(() => recordDeliveryToUser(w, "", AT), /needs a narrativeId/);
  assert.throws(() => recordDeliveryToUser(w, "n-1", ""), /needs a narrativeId/);
});

/* ------------------------------------------------------------------ *
 * H3 — one consent, one artifact. No global setting.
 * ------------------------------------------------------------------ */

test("a consent reused for a different artifact is refused", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  approvePublication(w, REQ);
  assert.throws(
    () =>
      approvePublication(w, {
        artifactId: "art-summary",
        destinationId: "own-site",
        consentId: "consent-1",
        approvedByUserAt: AT,
        idempotencyKey: "key-2",
      }),
    /One consent, one artifact/
  );
});

test("each artifact with its own consent is fine", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const a = approvePublication(w, REQ);
  const b = approvePublication(w, {
    artifactId: "art-summary",
    destinationId: "own-site",
    consentId: "consent-2",
    approvedByUserAt: AT,
    idempotencyKey: "key-2",
  });
  assert.notEqual(a.id, b.id);
  assert.equal(w.consentUse.size, 2);
});

test("a blank consent is refused", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  assert.throws(
    () => approvePublication(w, { ...REQ, consentId: "" }),
    /every artifact needs its own consent row/
  );
});

test("a global publish flag in settings is refused", () => {
  for (const flag of ["allowPublishing", "autoPublish", "publishByDefault", "autoShare", "shareEverything", "globalPublishConsent"]) {
    assert.throws(
      () => assertNoGlobalPublishFlag({ theme: "dark", [flag]: true }),
      /refusing a global publish flag/,
      flag
    );
  }
});

test("ordinary settings pass", () => {
  assert.doesNotThrow(() => assertNoGlobalPublishFlag({ theme: "dark", lane: "rebuild" }));
});

/* ------------------------------------------------------------------ *
 * H6 — if you cannot unpublish it, you do not publish it
 * ------------------------------------------------------------------ */

test("a destination that cannot remove a post is refused at approval time", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  assert.throws(
    () => approvePublication(w, { ...REQ, destinationId: "print-shop" }),
    UnpublishableDestination
  );
});

test("the unpublishable check names the destination", () => {
  try {
    assertDestinationUnpublishable({ id: "print-shop", name: "x", supportsUnpublish: false });
    assert.fail("should throw");
  } catch (e) {
    assert.ok(e instanceof UnpublishableDestination);
    assert.equal(e.destinationId, "print-shop");
    assert.match(e.message, /If you cannot unpublish it, you do not publish it/);
  }
});

/* ------------------------------------------------------------------ *
 * Idempotency
 * ------------------------------------------------------------------ */

test("the same idempotency key returns the same publication", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const first = approvePublication(w, REQ);
  const second = approvePublication(w, REQ);
  assert.equal(first.id, second.id);
  assert.equal(w.publications.size, 1);
});

test("a duplicate key does not burn a second consent", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  approvePublication(w, REQ);
  approvePublication(w, REQ);
  assert.equal(w.consentUse.size, 1);
});

/* ------------------------------------------------------------------ *
 * Publish / unpublish — the rollback
 * ------------------------------------------------------------------ */

test("publishing records a timestamp and an external reference", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  const live = publish(w, pub.id, { at: AT, externalRef: "site-abc123" });
  assert.equal(live.status, "published");
  assert.equal(live.publishedAt, AT);
  assert.equal(live.externalRef, "site-abc123");
});

test("publishing twice is a no-op", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  const once = publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  const twice = publish(w, pub.id, { at: "2026-10-04T00:00:00Z", externalRef: "ref-2" });
  assert.equal(twice.externalRef, "ref-1", "the first reference stands");
  assert.equal(once.publishedAt, twice.publishedAt);
});

test("unpublishing removes the post and records it", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  const gone = unpublish(w, pub.id, { at: "2026-10-05T00:00:00Z" });
  assert.equal(gone.status, "unpublished");
  assert.equal(gone.unpublishedAt, "2026-10-05T00:00:00Z");
  assert.equal(livePublications(w).length, 0);
});

test("unpublishing retains the row rather than deleting it", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  unpublish(w, pub.id, { at: AT });
  assert.ok(w.publications.has(pub.id), "the row survives");
  assert.equal(w.publications.get(pub.id).externalRef, "ref-1", "the reference survives");
});

test("an item that was never published cannot be unpublished", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  assert.throws(() => unpublish(w, pub.id, { at: AT }), /Only a published item can be removed/);
});

test("unpublishing twice is a no-op", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  const a = unpublish(w, pub.id, { at: AT });
  const b = unpublish(w, pub.id, { at: "2026-10-06T00:00:00Z" });
  assert.equal(a.unpublishedAt, b.unpublishedAt);
});

test("unknown ids are refused", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  assert.throws(() => approvePublication(w, { ...REQ, artifactId: "nope" }), /unknown artifact/);
  assert.throws(() => approvePublication(w, { ...REQ, destinationId: "nope" }), /unknown destination/);
  assert.throws(() => publish(w, "nope", { at: AT, externalRef: "x" }), /unknown publication/);
  assert.throws(() => unpublish(w, "nope", { at: AT }), /unknown publication/);
});

/* ------------------------------------------------------------------ *
 * Artifact registration
 * ------------------------------------------------------------------ */

test("an incomplete artifact is refused", () => {
  const w = createPublicationWorld();
  assert.throws(
    () => registerArtifact(w, { id: "a", narrativeId: "", userId: "u", label: "x" }),
    /needs an id, a narrativeId, a userId and a label/
  );
  assert.throws(
    () => registerArtifact(w, { id: "a", narrativeId: "n", userId: "u", label: "" }),
    /needs an id, a narrativeId, a userId and a label/
  );
});

/* ------------------------------------------------------------------ *
 * H7 — metrics are counts
 * ------------------------------------------------------------------ */

test("metrics are all numbers", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  const m = publicationMetrics(w);
  assert.doesNotThrow(() => assertMetricsAreCountsOnly(m));
  for (const v of Object.values(m)) assert.equal(typeof v, "number");
});

test("metrics count the lifecycle correctly", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const a = approvePublication(w, REQ);
  publish(w, a.id, { at: AT, externalRef: "ref-1" });
  approvePublication(w, {
    artifactId: "art-summary",
    destinationId: "own-site",
    consentId: "consent-2",
    approvedByUserAt: AT,
    idempotencyKey: "key-2",
  });

  const m = publicationMetrics(w);
  assert.equal(m.published, 1);
  assert.equal(m.approved, 1);
  assert.equal(m.liveNow, 1);
  assert.equal(m.unpublished, 0);
  assert.equal(m.destinationsUsed, 1);
  assert.equal(m.artifactsConsented, 2);
});

test("metrics reject a non-numeric value", () => {
  assert.throws(
    () => assertMetricsAreCountsOnly({ published: 1, note: "Kirk's letter about his son" }),
    /Metrics are counts/
  );
});

/* ------------------------------------------------------------------ *
 * History
 * ------------------------------------------------------------------ */

test("the full lifecycle is recorded in order", () => {
  const w = makeWorld();
  recordDeliveryToUser(w, "n-1", AT);
  const pub = approvePublication(w, REQ);
  publish(w, pub.id, { at: AT, externalRef: "ref-1" });
  unpublish(w, pub.id, { at: AT });

  const kinds = publicationHistory(w).map((e) => e.kind);
  assert.deepEqual(kinds, ["delivered", "approved", "published", "unpublished"]);
});

/* ------------------------------------------------------------------ *
 * EXIT GATE H — one narrative, delivered, approved, published, unpublished
 * ------------------------------------------------------------------ */

test("EXIT GATE H: deliver, approve, publish, then successfully unpublish", () => {
  const w = makeWorld();

  // 1. the user receives their own copy first
  recordDeliveryToUser(w, "n-1", "2026-10-03T09:00:00Z");

  // 2. they approve this one artifact, on its own consent
  const pub = approvePublication(w, {
    artifactId: "art-narrative",
    destinationId: "own-site",
    consentId: "user-consent-77",
    approvedByUserAt: "2026-10-03T10:00:00Z",
    idempotencyKey: "publish-n-1-full",
  });

  // 3. it goes live
  const live = publish(w, pub.id, { at: "2026-10-03T10:01:00Z", externalRef: "site-9f2c" });
  assert.equal(live.status, "published");
  assert.equal(livePublications(w).length, 1);

  // 4. they change their mind, and it comes down
  const removed = unpublish(w, pub.id, { at: "2026-10-04T08:00:00Z" });
  assert.equal(removed.status, "unpublished");
  assert.equal(livePublications(w).length, 0);

  // 5. and the record of what happened survives
  assert.equal(publicationHistory(w).length, 4);
  assert.equal(w.publications.get(pub.id).externalRef, "site-9f2c");
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("identical sequences produce identical state", () => {
  const run = () => {
    const w = makeWorld();
    recordDeliveryToUser(w, "n-1", AT);
    const pub = approvePublication(w, REQ);
    publish(w, pub.id, { at: AT, externalRef: "ref-1" });
    unpublish(w, pub.id, { at: AT });
    return JSON.stringify({
      pubs: [...w.publications.entries()],
      events: w.events,
      metrics: publicationMetrics(w),
    });
  };
  assert.equal(run(), run());
});

/* ------------------------------------------------------------------ *
 * H4 — scan the narrative, save only what is actually in it
 * ------------------------------------------------------------------ */

const SECTIONS = [
  {
    id: "s1",
    text: "I completed inpatient treatment in 2019 and stayed with the program through 2021.",
  },
  { id: "s2", text: "I have held a job at the shop since then." },
];

test("extractYears finds the years a person actually wrote", () => {
  assert.deepEqual(extractYears("in 2019 and again in 2021"), ["2019", "2021"]);
  assert.deepEqual(extractYears("no years here"), []);
  assert.deepEqual(extractYears("2019 and 2019"), ["2019"], "deduplicated");
});

test("a fact pointing at a section that does not exist is rejected", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "nope", label: "Treatment", value: "completed treatment" },
  ]);
  assert.equal(r.accepted.length, 0);
  assert.equal(r.rejected.length, 1);
  assert.match(r.rejected[0].reason, /does not exist in this narrative/);
});

test("an invented year is rejected", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s1", label: "Treatment", value: "completed inpatient treatment in 2015" },
  ]);
  assert.equal(r.accepted.length, 0);
  assert.match(r.rejected[0].reason, /2015/);
  assert.match(r.rejected[0].reason, /Invented dates are impossible/);
});

test("a year the person actually wrote is accepted", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s1", label: "Treatment", value: "completed inpatient treatment in 2019" },
  ]);
  assert.equal(r.accepted.length, 1);
  assert.equal(r.rejected.length, 0);
});

test("a year from a different section does not license it", () => {
  // 2019 belongs to s1, not s2
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s2", label: "Employment", value: "started the job in 2019" },
  ]);
  assert.equal(r.accepted.length, 0);
  assert.match(r.rejected[0].reason, /2019/);
});

test("evidence defaults to self-reported, never silently documented", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s1", label: "Treatment", value: "completed inpatient treatment in 2019" },
  ]);
  assert.equal(r.accepted[0].evidenceLevel, "self-reported");
  assert.equal(r.accepted[0].citation, null);
});

test("a documented fact without a citation is rejected", () => {
  const r = scanNarrative(SECTIONS, [
    {
      sectionId: "s1",
      label: "Treatment",
      value: "completed inpatient treatment in 2019",
      evidenceLevel: "documented",
    },
  ]);
  assert.equal(r.accepted.length, 0);
  assert.match(r.rejected[0].reason, /without a citation/);
});

test("a documented fact with a citation is accepted", () => {
  const r = scanNarrative(SECTIONS, [
    {
      sectionId: "s1",
      label: "Treatment",
      value: "completed inpatient treatment in 2019",
      evidenceLevel: "documented",
      citation: { sourceId: "src-doc", url: "https://example.gov/doc", quote: "Discharge summary" },
    },
  ]);
  assert.equal(r.accepted.length, 1);
  assert.equal(r.accepted[0].evidenceLevel, "documented");
  assert.ok(r.accepted[0].citation);
});

test("a fact missing a label or value is rejected", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s1", label: "", value: "something" },
    { sectionId: "s1", label: "Something", value: "" },
  ]);
  assert.equal(r.accepted.length, 0);
  assert.equal(r.rejected.length, 2);
});

test("a mixed batch separates what survives from what does not", () => {
  const r = scanNarrative(SECTIONS, [
    { sectionId: "s1", label: "Treatment", value: "treatment through 2021" },
    { sectionId: "s1", label: "Bad", value: "something in 1998" },
    { sectionId: "gone", label: "Orphan", value: "no section" },
  ]);
  assert.equal(r.accepted.length, 1);
  assert.equal(r.rejected.length, 2);
  assert.deepEqual(scanMetrics(r), { accepted: 1, rejected: 2 });
});

test("scanning is deterministic", () => {
  const run = () =>
    JSON.stringify(
      scanNarrative(SECTIONS, [
        { sectionId: "s1", label: "Treatment", value: "treatment through 2021" },
        { sectionId: "s2", label: "Bad", value: "job since 2005" },
      ])
    );
  assert.equal(run(), run());
});
