const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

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

const filter = loadTypeScriptModule("./fm-record-filter.ts");
const {
  SEVEN_YEARS_MS,
  FCRA_HIGH_SALARY_THRESHOLD,
  MIN_DISPLAY_CONFIDENCE,
  classifyDisposition,
  normalizeName,
  nameSimilarity,
  assessReportability,
  filterRecord,
  filterRecords,
  sortByImpact,
  reviewQueue,
  nonPublicCount,
  buildSummary,
} = filter;

/* Fixed clock so every result is reproducible. */
const NOW = new Date("2026-10-03T00:00:00Z");
const CTX = { now: NOW };

const SUBJECT = {
  fullName: "Kirk Reed Bradford",
  dateOfBirth: "1980-04-04",
  jurisdiction: "UT",
};

function rec(overrides) {
  return Object.assign(
    {
      id: "r1",
      sourceId: "src-ut-courts",
      fullName: "Kirk Reed Bradford",
      dateOfBirth: "1980-04-04",
      jurisdiction: "UT",
      eventDate: "2021-02-19",
      disposition: "Dismissed",
      offenseClass: "Class A misdemeanor",
      matchConfidence: 0.95,
    },
    overrides
  );
}

/* ------------------------------------------------------------------ *
 * Disposition classification
 * ------------------------------------------------------------------ */

test("classifyDisposition reads real dispositions", () => {
  assert.equal(classifyDisposition("Guilty"), "conviction");
  assert.equal(classifyDisposition("Pled guilty"), "conviction");
  assert.equal(classifyDisposition("No contest"), "conviction");
  assert.equal(classifyDisposition("Judgment of conviction"), "conviction");
  assert.equal(classifyDisposition("Dismissed"), "nonconviction");
  assert.equal(classifyDisposition("Nolle Prosequi"), "nonconviction");
  assert.equal(classifyDisposition("Acquitted"), "nonconviction");
  assert.equal(classifyDisposition("Charges dropped"), "nonconviction");
  assert.equal(classifyDisposition("Expunged"), "nonconviction");
});

test("classifyDisposition returns unknown rather than guessing", () => {
  assert.equal(classifyDisposition(""), "unknown");
  assert.equal(classifyDisposition(null), "unknown");
  assert.equal(classifyDisposition("   "), "unknown");
  assert.equal(classifyDisposition("Matter disposed"), "unknown");
});

test("a non-conviction phrase wins over a loose conviction word", () => {
  // "dismissed after guilty plea" is a non-conviction for reporting purposes
  assert.equal(
    classifyDisposition("Dismissed following guilty plea withdrawal"),
    "nonconviction"
  );
});

/* ------------------------------------------------------------------ *
 * Name handling
 * ------------------------------------------------------------------ */

test("normalizeName is order- and punctuation-insensitive", () => {
  assert.equal(
    normalizeName("Bradford, Kirk Reed"),
    normalizeName("kirk reed bradford")
  );
  assert.equal(normalizeName("John A. Smith Jr."), normalizeName("smith john a"));
});

test("nameSimilarity separates a match from a coincidence", () => {
  assert.equal(nameSimilarity("Kirk Reed Bradford", "Kirk Reed Bradford"), 1);
  assert.ok(nameSimilarity("Kirk Reed Bradford", "Kirk Bradford") > 0.6);
  assert.ok(nameSimilarity("Kirk Reed Bradford", "Marcus Ellison") === 0);
});

/* ------------------------------------------------------------------ *
 * FCRA 1681c(a)(5) — convictions have no federal time limit
 * ------------------------------------------------------------------ */

test("a conviction from 2010 is still reportable federally", () => {
  const r = rec({ eventDate: "2010-05-01", disposition: "Guilty" });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, true);
  assert.match(a.reason, /no federal time limit/i);
});

test("a very old conviction is still reportable", () => {
  const r = rec({ eventDate: "1998-01-01", disposition: "Convicted" });
  assert.equal(assessReportability(r, CTX).reportable, true);
});

/* ------------------------------------------------------------------ *
 * FCRA 1681c(a)(2) — arrests and non-convictions run seven years
 * ------------------------------------------------------------------ */

test("a non-conviction older than seven years is NOT reportable", () => {
  const r = rec({ eventDate: "2016-08-11", disposition: "Dismissed" });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, false);
  assert.ok(a.flags.includes("STALE"));
  assert.ok(a.flags.includes("UNREPORTABLE"));
});

test("a non-conviction inside seven years IS reportable", () => {
  const r = rec({ eventDate: "2021-02-19", disposition: "Dismissed" });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, true);
  assert.match(a.reason, /1681c\(a\)\(2\)/);
});

test("the seven-year boundary is respected on both sides", () => {
  const justInside = rec({
    eventDate: new Date(NOW.getTime() - SEVEN_YEARS_MS + 86400000).toISOString(),
    disposition: "Dismissed",
  });
  const justOutside = rec({
    eventDate: new Date(NOW.getTime() - SEVEN_YEARS_MS - 86400000).toISOString(),
    disposition: "Dismissed",
  });
  assert.equal(assessReportability(justInside, CTX).reportable, true);
  assert.equal(assessReportability(justOutside, CTX).reportable, false);
});

/* ------------------------------------------------------------------ *
 * The statute-of-limitations interaction — the part almost everyone misses
 * ------------------------------------------------------------------ */

test("a statute of limitations longer than seven years extends the window", () => {
  const r = rec({
    eventDate: "2016-01-01",
    disposition: "Dismissed",
    solExpiresAt: "2027-01-01",
  });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, true, "still inside the longer SOL window");
  assert.ok(a.flags.includes("SOL_OUTLASTS_SEVEN_YEARS"));
});

test("when the longer SOL has also passed, the item is not reportable", () => {
  const r = rec({
    eventDate: "2016-01-01",
    disposition: "Dismissed",
    solExpiresAt: "2026-06-01",
  });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, false);
  assert.match(a.reason, /longer period has now also passed/i);
});

test("a shorter SOL does not shorten the seven-year window", () => {
  // 1681c(a)(2) says whichever is LONGER, so a 2-year SOL is irrelevant
  const r = rec({
    eventDate: "2021-01-01",
    disposition: "Dismissed",
    solExpiresAt: "2023-01-01",
  });
  assert.equal(assessReportability(r, CTX).reportable, true);
});

/* ------------------------------------------------------------------ *
 * FCRA 1681c(b)(3) — the high-salary exemption
 * ------------------------------------------------------------------ */

test("the seven-year shield does not apply at $75,000 or more", () => {
  const r = rec({ eventDate: "2010-05-01", disposition: "Dismissed" });
  const a = assessReportability(r, {
    now: NOW,
    expectedAnnualSalary: FCRA_HIGH_SALARY_THRESHOLD,
  });
  assert.equal(a.reportable, true);
  assert.ok(a.flags.includes("HIGH_SALARY_EXEMPTION"));
  assert.match(a.reason, /1681c\(b\)\(3\)/);
});

test("one dollar below the threshold keeps the shield", () => {
  const r = rec({ eventDate: "2010-05-01", disposition: "Dismissed" });
  const a = assessReportability(r, {
    now: NOW,
    expectedAnnualSalary: FCRA_HIGH_SALARY_THRESHOLD - 1,
  });
  assert.equal(a.reportable, false);
});

/* ------------------------------------------------------------------ *
 * Sealed, missing dates, unknown disposition
 * ------------------------------------------------------------------ */

test("a sealed matter is never reportable regardless of age", () => {
  const r = rec({ eventDate: "2025-01-01", disposition: "Guilty", sealed: true });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, false);
  assert.ok(a.flags.includes("SEALED"));
});

test("a missing date fails closed, not open", () => {
  const r = rec({ eventDate: null, disposition: "Dismissed" });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, false);
  assert.ok(a.flags.includes("NO_DATE"));
});

test("an unknown disposition inside the window is flagged, not assumed", () => {
  const r = rec({ eventDate: "2024-01-01", disposition: "Matter disposed" });
  const a = assessReportability(r, CTX);
  assert.equal(a.reportable, false);
  assert.ok(a.flags.includes("NO_DISPOSITION"));
});

/* ------------------------------------------------------------------ *
 * Provenance and confidence
 * ------------------------------------------------------------------ */

test("a record with no source is flagged and held for review", () => {
  const f = filterRecord(rec({ sourceId: null }), SUBJECT, CTX);
  assert.ok(f.flags.includes("NO_SOURCE"));
  assert.equal(f.requiresReview, true);
  assert.equal(f.reportable, false, "unreportable until a source exists");
});

test("low confidence routes to WRONG_PERSON and blocks reporting", () => {
  const f = filterRecord(
    rec({ matchConfidence: MIN_DISPLAY_CONFIDENCE - 0.1 }),
    SUBJECT,
    CTX
  );
  assert.equal(f.bucket, "WRONG_PERSON");
  assert.equal(f.requiresReview, true);
});

test("a name mismatch is caught even at high confidence", () => {
  const f = filterRecord(
    rec({ fullName: "Marcus Ellison", matchConfidence: 0.9 }),
    SUBJECT,
    CTX
  );
  assert.ok(f.flags.includes("NAME_MISMATCH"));
  assert.equal(f.requiresReview, true);
});

test("a date-of-birth mismatch is caught", () => {
  const f = filterRecord(rec({ dateOfBirth: "1971-01-01" }), SUBJECT, CTX);
  assert.ok(f.flags.includes("DOB_MISMATCH"));
  assert.equal(f.requiresReview, true);
});

/* ------------------------------------------------------------------ *
 * Output shape and ordering
 * ------------------------------------------------------------------ */

test("buildSummary marks missing fields instead of smoothing them over", () => {
  const s = buildSummary(
    { id: "x", offenseClass: null, eventDate: null },
    "unknown",
    "PUBLIC",
    false
  );
  assert.match(s, /\[REVIEW: offense\]/);
  assert.match(s, /\[REVIEW: date\]/);
  assert.match(s, /\[REVIEW: disposition\]/);
});

test("sortByImpact puts the most damaging item first", () => {
  const out = sortByImpact(
    filterRecords(
      [
        rec({ id: "dismissed", eventDate: "2021-02-19", disposition: "Dismissed" }),
        rec({ id: "convicted", eventDate: "2019-04-02", disposition: "Guilty" }),
        rec({ id: "mismatch", fullName: "Someone Else", matchConfidence: 0.2 }),
      ],
      SUBJECT,
      CTX
    )
  );
  assert.equal(out[0].id, "convicted");
  assert.equal(out[1].id, "dismissed");
  assert.equal(out[2].bucket, "WRONG_PERSON");
});

test("reviewQueue returns only what a human must see", () => {
  const all = filterRecords(
    [
      rec({ id: "clean", eventDate: "2021-02-19", disposition: "Guilty" }),
      rec({ id: "nosource", sourceId: null }),
    ],
    SUBJECT,
    CTX
  );
  const q = reviewQueue(all);
  assert.equal(q.length, 1);
  assert.equal(q[0].id, "nosource");
});

test("nonPublicCount counts what is not public", () => {
  const all = filterRecords(
    [rec({ id: "a" }), rec({ id: "b", sealed: true })],
    SUBJECT,
    CTX
  );
  assert.equal(nonPublicCount(all), 1);
});

/* ------------------------------------------------------------------ *
 * Determinism — the whole point of area B
 * ------------------------------------------------------------------ */

test("identical input produces byte-identical output", () => {
  const records = [
    rec({ id: "a", eventDate: "2016-08-11", disposition: "Dismissed" }),
    rec({ id: "b", eventDate: "2010-05-01", disposition: "Guilty" }),
  ];
  const first = JSON.stringify(filterRecords(records, SUBJECT, CTX));
  const second = JSON.stringify(filterRecords(records, SUBJECT, CTX));
  assert.equal(first, second);
});

test("evaluating at a later date changes the answer for a stale item", () => {
  const r = rec({ eventDate: "2022-06-01", disposition: "Dismissed" });
  assert.equal(assessReportability(r, { now: new Date("2026-10-03") }).reportable, true);
  assert.equal(assessReportability(r, { now: new Date("2031-01-01") }).reportable, false);
});

test("every filtered record carries a non-empty reason", () => {
  const all = filterRecords(
    [
      rec({ id: "a" }),
      rec({ id: "b", eventDate: null }),
      rec({ id: "c", sealed: true }),
      rec({ id: "d", disposition: "Guilty", eventDate: "1999-01-01" }),
    ],
    SUBJECT,
    CTX
  );
  for (const f of all) {
    assert.ok(f.reportableReason && f.reportableReason.length > 20, f.id);
  }
});
