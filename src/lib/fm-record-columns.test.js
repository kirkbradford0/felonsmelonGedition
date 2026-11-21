const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

// Repo pattern (fm-outreach-queue.test.js): register a .ts require hook so
// transpiled libs can require other .ts modules.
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

const cols = loadTypeScriptModule("./fm-record-columns.ts");
const {
  RECORD_COLUMNS,
  COLUMN_KEYS,
  REVIEW_COUNSEL,
  expungementReference,
  buildRecordView,
  renderMarkdownTable,
  visibilityCallout,
  needsHumanReview,
} = cols;

const filter = loadTypeScriptModule("./fm-record-filter.ts");
const { filterRecords, sortByImpact } = filter;

const SUBJECT = { fullName: "Kirk Reed Bradford", dateOfBirth: "1980-04-04", jurisdiction: "UT" };
const NOW = new Date("2026-10-03T00:00:00Z");

function rawRec(overrides) {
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
 * C1 — the fixed column set
 * ------------------------------------------------------------------ */

test("the column spine is fixed and complete", () => {
  assert.deepEqual(COLUMN_KEYS, [
    "summary",
    "bucket",
    "visibility",
    "jurisdiction",
    "eventDate",
    "disposition",
    "confidence",
    "reportable",
    "sourceId",
  ]);
});

test("every column has a label and a help string", () => {
  for (const c of RECORD_COLUMNS) {
    assert.ok(c.label && c.label.length > 0, c.key);
    assert.ok(c.help && c.help.length > 5, c.key);
    assert.equal(typeof c.requiresCitation, "boolean", c.key);
  }
});

test("the columns that are worthless without provenance are marked", () => {
  const needs = RECORD_COLUMNS.filter((c) => c.requiresCitation).map((c) => c.key);
  assert.ok(needs.includes("summary"));
  assert.ok(needs.includes("eventDate"));
  assert.ok(needs.includes("sourceId"));
});

/* ------------------------------------------------------------------ *
 * C3 — expungement cites, never concludes. This is the UPL line.
 * ------------------------------------------------------------------ */

test("expungement with no verified citation returns REVIEW_COUNSEL", () => {
  const e = expungementReference("UT", null);
  assert.equal(e.note, REVIEW_COUNSEL);
  assert.equal(e.citation, null);
  assert.equal(e.url, null);
});

test("expungement passes through a verified citation and its URL", () => {
  const e = expungementReference("UT", {
    text: "Utah Code 77-40a-302",
    url: "https://le.utah.gov/xcode/Title77/Chapter40A/77-40a-S302.html",
  });
  assert.equal(e.citation, "Utah Code 77-40a-302");
  assert.match(e.url, /^https:\/\/le\.utah\.gov/);
  assert.notEqual(e.note, REVIEW_COUNSEL);
});

test("expungement never claims to be advice, in any branch", () => {
  const branches = [
    expungementReference("UT", null),
    expungementReference("UT", { text: "Utah Code 77-40a-302", url: "https://a.b" }),
    expungementReference(null, null),
    expungementReference("CA", undefined),
  ];
  for (const e of branches) {
    assert.equal(e.isAdvice, false);
  }
});

test("a partial citation is treated as no citation", () => {
  // text without a URL is not provenance
  const a = expungementReference("UT", { text: "Utah Code 77-40a-302", url: "" });
  assert.equal(a.note, REVIEW_COUNSEL);
  const b = expungementReference("UT", { text: "", url: "https://le.utah.gov" });
  assert.equal(b.note, REVIEW_COUNSEL);
});

test("expungement exposes no eligibility field at all", () => {
  const e = expungementReference("UT", null);
  const keys = Object.keys(e).sort();
  assert.deepEqual(keys, ["citation", "isAdvice", "jurisdiction", "note", "url"]);
  assert.equal(("eligible" in e), false);
  assert.equal(("canExpunge" in e), false);
});

/* ------------------------------------------------------------------ *
 * View model counts
 * ------------------------------------------------------------------ */

test("buildRecordView counts public, review and reportable rows", () => {
  const filtered = filterRecords(
    [
      rawRec({ id: "conv", eventDate: "2019-04-02", disposition: "Guilty" }),
      rawRec({ id: "old", eventDate: "2016-08-11", disposition: "Dismissed" }),
      rawRec({ id: "sealed", eventDate: "2025-01-01", disposition: "Guilty", sealed: true }),
    ],
    SUBJECT,
    { now: NOW }
  );
  const view = buildRecordView(filtered, {}, { generatedAt: "2026-10-03" });

  assert.equal(view.total, 3);
  assert.equal(view.nonPublicCount, 1, "only the sealed row is non-public");
  assert.equal(view.unreportableCount, 2, "old dismissal + sealed");
  assert.equal(view.reportableCount, 1);
  assert.equal(view.generatedAt, "2026-10-03");
  assert.equal(view.reviewCount, filtered.filter((r) => r.requiresReview).length);
});

test("buildRecordView preserves the caller's sort order", () => {
  const sorted = sortByImpact(
    filterRecords(
      [
        rawRec({ id: "dismissed", eventDate: "2021-02-19", disposition: "Dismissed" }),
        rawRec({ id: "convicted", eventDate: "2019-04-02", disposition: "Guilty" }),
      ],
      SUBJECT,
      { now: NOW }
    )
  );
  const view = buildRecordView(sorted, {}, {});
  assert.equal(view.rows[0].id, "convicted");
  assert.equal(view.rows[0].index, 1);
  assert.equal(view.rows[1].index, 2);
});

test("buildRecordView attaches event dates and source ids from the lookup maps", () => {
  const filtered = filterRecords([rawRec({ id: "x" })], SUBJECT, { now: NOW });
  const view = buildRecordView(
    filtered,
    { x: "2021-02-19" },
    { sourceById: { x: "src-ut-courts" }, jurisdiction: "UT" }
  );
  assert.equal(view.rows[0].eventDate, "2021-02-19");
  assert.equal(view.rows[0].sourceId, "src-ut-courts");
  assert.equal(view.rows[0].jurisdiction, "UT");
});

test("a row with no source renders as a review marker, not a blank", () => {
  const filtered = filterRecords([rawRec({ id: "y", sourceId: null })], SUBJECT, { now: NOW });
  const view = buildRecordView(filtered, {}, {});
  assert.equal(view.rows[0].sourceId, null);
  const md = renderMarkdownTable(view);
  assert.match(md, /\[REVIEW: no source\]/);
});

/* ------------------------------------------------------------------ *
 * C5 — markdown rendering
 * ------------------------------------------------------------------ */

test("renderMarkdownTable emits a header and one row per record", () => {
  const filtered = filterRecords([rawRec({ id: "a" }), rawRec({ id: "b" })], SUBJECT, { now: NOW });
  const md = renderMarkdownTable(buildRecordView(filtered, {}, {}));
  const lines = md.split("\n");
  assert.equal(lines.length, 4, "header + separator + 2 rows");
  assert.match(lines[0], /^\| # \| Item \|/);
  assert.match(lines[1], /^\|---/);
});

test("renderMarkdownTable escapes pipes so a summary cannot break the table", () => {
  const filtered = filterRecords(
    [rawRec({ id: "a", offenseClass: "Theft | Fraud" })],
    SUBJECT,
    { now: NOW }
  );
  const md = renderMarkdownTable(buildRecordView(filtered, {}, {}));
  const row = md.split("\n")[2];
  assert.match(row, /Theft \\\| Fraud/);
  // exactly 9 pipe delimiters in a well-formed 8-column row
  assert.equal((row.match(/(?<!\\)\|/g) || []).length, 9);
});

test("renderMarkdownTable marks an unreportable row with NO", () => {
  const filtered = filterRecords(
    [rawRec({ id: "old", eventDate: "2010-01-01", disposition: "Dismissed" })],
    SUBJECT,
    { now: NOW }
  );
  const md = renderMarkdownTable(buildRecordView(filtered, {}, {}));
  assert.match(md, /\| NO \|/);
});

/* ------------------------------------------------------------------ *
 * C2 — the callout
 * ------------------------------------------------------------------ */

test("visibilityCallout states the non-public count when there is one", () => {
  const filtered = filterRecords(
    [rawRec({ id: "a", sealed: true }), rawRec({ id: "b" })],
    SUBJECT,
    { now: NOW }
  );
  const callout = visibilityCallout(buildRecordView(filtered, {}, {}));
  assert.match(callout, /1 of 2 items are NOT public/);
});

test("visibilityCallout handles an all-public view", () => {
  const filtered = filterRecords([rawRec({ id: "a" })], SUBJECT, { now: NOW });
  assert.match(visibilityCallout(buildRecordView(filtered, {}, {})), /All 1 items are listed as public/);
});

test("visibilityCallout handles an empty view", () => {
  assert.equal(visibilityCallout(buildRecordView([], {}, {})), "No items on file.");
});

/* ------------------------------------------------------------------ *
 * Review queue
 * ------------------------------------------------------------------ */

test("needsHumanReview returns only flagged rows", () => {
  const filtered = filterRecords(
    [
      rawRec({ id: "clean", eventDate: "2021-02-19", disposition: "Guilty" }),
      rawRec({ id: "nosource", sourceId: null }),
    ],
    SUBJECT,
    { now: NOW }
  );
  const q = needsHumanReview(buildRecordView(filtered, {}, {}));
  assert.equal(q.length, 1);
  assert.equal(q[0].id, "nosource");
});

test("a clean view needs no human review", () => {
  const filtered = filterRecords(
    [rawRec({ id: "clean", eventDate: "2019-04-02", disposition: "Guilty" })],
    SUBJECT,
    { now: NOW }
  );
  assert.equal(buildRecordView(filtered, {}, {}).reviewCount, 0);
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("identical input produces byte-identical markdown", () => {
  const build = () => {
    const filtered = filterRecords(
      [rawRec({ id: "a" }), rawRec({ id: "b", sealed: true })],
      SUBJECT,
      { now: NOW }
    );
    return renderMarkdownTable(buildRecordView(filtered, { a: "2021-02-19" }, { jurisdiction: "UT" }));
  };
  assert.equal(build(), build());
});
