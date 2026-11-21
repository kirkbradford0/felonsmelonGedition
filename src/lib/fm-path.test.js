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

const p = loadTypeScriptModule("./fm-path.ts");
const {
  NOT_LEGAL_ADVICE,
  LANE_QUESTION,
  READINESS_OPTIONS,
  PATH_ITEM_KINDS,
  FORBIDDEN_ITEM_KINDS,
  AdviceViolation,
  DeadlineViolation,
  MissingCitation,
  assertNoAdvice,
  assertNoComputedDeadline,
  buildPathItem,
  buildMilestone,
  routeLane,
  laneModules,
  assertApproval,
  createPath,
  supersede,
  validatePath,
} = p;

const CITATION = {
  sourceId: "src-ut-code",
  url: "https://le.utah.gov/xcode/Title77/Chapter40A/77-40a-S302.html",
  quote: "A petitioner shall file a petition in the district court of the county.",
};

function item(overrides) {
  return Object.assign(
    {
      id: "i1",
      kind: "statute",
      title: "Utah Code 77-40a-302 governs petitions to expunge",
      detail: CITATION.quote,
      citation: CITATION,
    },
    overrides
  );
}

/* ------------------------------------------------------------------ *
 * E1 — the advice screen
 * ------------------------------------------------------------------ */

test("advice language in our own words is refused", () => {
  const bad = [
    "You should file this form",
    "You must appeal within the window",
    "We recommend contacting the court",
    "Make sure you bring ID",
    "Be sure to keep a copy",
    "This is your best option",
    "You are eligible for expungement",
    "You qualify under this statute",
  ];
  for (const text of bad) {
    assert.throws(() => assertNoAdvice(text), AdviceViolation, text);
  }
});

test("neutral descriptive language passes the advice screen", () => {
  const ok = [
    "Utah Code 77-40a-302 governs petitions to expunge",
    "This item is listed as public",
    "The disposition recorded by the court was dismissed",
    "A petition is filed in the district court of the county",
  ];
  for (const text of ok) {
    assert.doesNotThrow(() => assertNoAdvice(text), text);
  }
});

test("a source's own words are exempt from the advice screen", () => {
  // A statute says "shall". That is a quote, not us giving advice.
  const built = buildPathItem(
    item({
      title: "The statute uses mandatory language",
      detail: "A petitioner shall file a petition in the district court.",
    })
  );
  assert.match(built.detail, /shall file/);
});

/* ------------------------------------------------------------------ *
 * E1 — the deadline screen
 * ------------------------------------------------------------------ */

test("deadline language in our own words is refused", () => {
  const bad = [
    "Deadline for filing",
    "You have 30 days to respond",
    "Expires in two weeks",
    "File by the end of the month",
    "30 days remaining",
    "Due by 2027-01-15",
  ];
  for (const text of bad) {
    assert.throws(() => assertNoComputedDeadline(text), DeadlineViolation, text);
  }
});

test("descriptive language without a deadline passes", () => {
  assert.doesNotThrow(() =>
    assertNoComputedDeadline("The statute describes a filing procedure")
  );
});

test("a computed ISO date in our own words is refused", () => {
  assert.throws(
    () => assertNoComputedDeadline("Due by 2027-01-15"),
    DeadlineViolation
  );
});

/* ------------------------------------------------------------------ *
 * STRUCTURAL GUARANTEE — no date arithmetic anywhere in the module
 *
 * This is the load-bearing one. The other checks screen text; this one makes
 * it impossible to compute a deadline in the first place.
 * ------------------------------------------------------------------ */

test("fm-path.ts performs no date arithmetic at all", () => {
  const src = fs.readFileSync(path.join(__dirname, "fm-path.ts"), "utf8");
  // Strip comments so the documented rule does not trip its own check.
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  for (const forbidden of ["new Date(", "Date.now(", ".getTime()", "Date.parse("]) {
    assert.equal(
      code.includes(forbidden),
      false,
      `fm-path.ts must contain no date arithmetic, found '${forbidden}'. ` +
        `A computed deadline is advice about time, correct or not.`
    );
  }
});

/* ------------------------------------------------------------------ *
 * Citations
 * ------------------------------------------------------------------ */

test("an item with no citation is refused", () => {
  assert.throws(() => buildPathItem(item({ citation: null })), MissingCitation);
  assert.throws(() => buildPathItem(item({ citation: undefined })), MissingCitation);
});

test("a citation missing any of its three parts is refused", () => {
  assert.throws(
    () => buildPathItem(item({ citation: { sourceId: "", url: CITATION.url, quote: "x" } })),
    MissingCitation
  );
  assert.throws(
    () => buildPathItem(item({ citation: { sourceId: "s", url: "", quote: "x" } })),
    MissingCitation
  );
  assert.throws(
    () => buildPathItem(item({ citation: { sourceId: "s", url: CITATION.url, quote: "" } })),
    MissingCitation
  );
});

test("a citation that is not an openable link is refused", () => {
  assert.throws(
    () => buildPathItem(item({ citation: { ...CITATION, url: "le.utah.gov" } })),
    /not a link a person can open/
  );
});

test("a well-formed item builds and keeps its citation", () => {
  const built = buildPathItem(item({}));
  assert.equal(built.citation.sourceId, "src-ut-code");
  assert.match(built.citation.url, /^https:\/\//);
  assert.ok(built.citation.quote.length > 20);
});

/* ------------------------------------------------------------------ *
 * E4 — evidence levels
 * ------------------------------------------------------------------ */

test("a milestone marked documented without a citation is refused", () => {
  assert.throws(
    () => buildMilestone({ id: "m1", label: "Completed inpatient treatment", evidenceLevel: "documented" }),
    /marked documented but carries no citation|marked documented/
  );
});

test("a documented milestone with a citation builds", () => {
  const m = buildMilestone({
    id: "m1",
    label: "Completed inpatient treatment",
    evidenceLevel: "documented",
    citation: CITATION,
  });
  assert.equal(m.evidenceLevel, "documented");
  assert.ok(m.citation);
});

test("a self-reported milestone needs no citation", () => {
  const m = buildMilestone({
    id: "m2",
    label: "Stayed sober for eleven months",
    evidenceLevel: "self-reported",
  });
  assert.equal(m.evidenceLevel, "self-reported");
  assert.equal(m.citation, null);
});

test("a milestone label giving advice is refused", () => {
  assert.throws(
    () => buildMilestone({ id: "m3", label: "You should file the petition", evidenceLevel: "self-reported" }),
    AdviceViolation
  );
});

/* ------------------------------------------------------------------ *
 * E5 — lane routing reuses the existing vocabulary
 * ------------------------------------------------------------------ */

test("readiness routes into the three lanes that already exist", () => {
  assert.equal(routeLane("needs-income-now"), "fresh_start");
  assert.equal(routeLane("needs-stability-first"), "rebuild");
  assert.equal(routeLane("needs-long-term"), "long_game");
});

test("routing refuses an unknown readiness", () => {
  assert.throws(() => routeLane("whatever"), /unknown readiness/);
});

test("lane modules come from fm-lane, not a second taxonomy", () => {
  const modules = laneModules("needs-income-now");
  assert.ok(modules.length > 0);
  assert.ok(modules.includes("ID and documents"));
});

test("there is exactly one question and three answers", () => {
  assert.equal(typeof LANE_QUESTION, "string");
  assert.equal(READINESS_OPTIONS.length, 3);
  assert.deepEqual(
    READINESS_OPTIONS.map((o) => o.readiness).sort(),
    ["needs-income-now", "needs-long-term", "needs-stability-first"]
  );
});

/* ------------------------------------------------------------------ *
 * E2 — the kinds, and the one that is deliberately missing
 * ------------------------------------------------------------------ */

test("path item kinds answer the six permitted questions", () => {
  assert.deepEqual(
    PATH_ITEM_KINDS.map((k) => k.kind),
    ["record-summary", "visibility", "who-can-see", "statute", "form", "context"]
  );
});

test("there is no item kind that answers 'what should I do'", () => {
  assert.ok(FORBIDDEN_ITEM_KINDS.includes("advice"));
  assert.ok(FORBIDDEN_ITEM_KINDS.includes("recommendation"));
  const kinds = PATH_ITEM_KINDS.map((k) => k.kind);
  for (const forbidden of FORBIDDEN_ITEM_KINDS) {
    assert.equal(kinds.includes(forbidden), false, forbidden);
  }
});

/* ------------------------------------------------------------------ *
 * E6 — approval and AI disclosure
 * ------------------------------------------------------------------ */

test("a path cannot be approved without a named human and a time", () => {
  assert.throws(
    () => assertApproval({ approvedBy: "", approvedAt: "2026-10-03", aiAssisted: false, aiDisclosed: false }),
    /named human approver/
  );
  assert.throws(
    () => assertApproval({ approvedBy: "kirk", approvedAt: "", aiAssisted: false, aiDisclosed: false }),
    /named human approver/
  );
});

test("undisclosed AI assistance is refused", () => {
  assert.throws(
    () => assertApproval({ approvedBy: "kirk", approvedAt: "2026-10-03", aiAssisted: true, aiDisclosed: false }),
    /does not disclose it/
  );
});

test("disclosed AI assistance is allowed", () => {
  assert.doesNotThrow(() =>
    assertApproval({ approvedBy: "kirk", approvedAt: "2026-10-03", aiAssisted: true, aiDisclosed: true })
  );
});

/* ------------------------------------------------------------------ *
 * E7 — versioning supersedes, never deletes
 * ------------------------------------------------------------------ */

test("superseding marks the old path and keeps its content", () => {
  const v1 = createPath({
    userId: "u1",
    readiness: "needs-income-now",
    items: [buildPathItem(item({}))],
    generatedAt: "2026-10-03",
    version: 1,
  });
  const v2 = createPath({
    userId: "u1",
    readiness: "needs-income-now",
    items: [buildPathItem(item({ id: "i2", title: "A second item, cited" }))],
    generatedAt: "2026-11-01",
    version: 2,
  });
  const { superseded, current } = supersede(v1, v2);

  assert.equal(superseded.status, "superseded");
  assert.equal(superseded.items.length, 1, "the old content is retained");
  assert.equal(current.supersedes, 1);
  assert.equal(current.status, "draft");
  assert.equal(current.version, 2);
});

test("superseding refuses a version that does not advance", () => {
  const a = createPath({ userId: "u1", readiness: "needs-long-term", items: [buildPathItem(item({}))], generatedAt: "x", version: 2 });
  const b = createPath({ userId: "u1", readiness: "needs-long-term", items: [buildPathItem(item({ id: "i2", title: "Another cited item" }))], generatedAt: "y", version: 2 });
  assert.throws(() => supersede(a, b), /must be greater than/);
});

test("superseding across users is refused", () => {
  const a = createPath({ userId: "u1", readiness: "needs-long-term", items: [buildPathItem(item({}))], generatedAt: "x", version: 1 });
  const b = createPath({ userId: "u2", readiness: "needs-long-term", items: [buildPathItem(item({ id: "i2", title: "Another cited item" }))], generatedAt: "y", version: 2 });
  assert.throws(() => supersede(a, b), /another user/);
});

/* ------------------------------------------------------------------ *
 * Whole-path validation
 * ------------------------------------------------------------------ */

test("a well-formed path validates clean", () => {
  const path = createPath({
    userId: "u1",
    readiness: "needs-income-now",
    items: [
      buildPathItem(item({ id: "a", kind: "record-summary", title: "One dismissed matter from 2021" })),
      buildPathItem(item({ id: "b", kind: "visibility", title: "This item is listed as public" })),
    ],
    milestones: [
      buildMilestone({ id: "m1", label: "Completed treatment", evidenceLevel: "documented", citation: CITATION }),
      buildMilestone({ id: "m2", label: "Held a job for a year", evidenceLevel: "self-reported" }),
    ],
    generatedAt: "2026-10-03",
  });
  const v = validatePath(path);
  assert.deepEqual(v.problems, []);
  assert.equal(v.ok, true);
  assert.equal(v.citationCount, 2);
  assert.equal(v.documentedCount, 1);
  assert.equal(v.selfReportedCount, 1);
});

test("validation reports every problem at once, not one at a time", () => {
  const path = createPath({
    userId: "u1",
    readiness: "needs-income-now",
    items: [
      buildPathItem(item({ id: "a" })),
      buildPathItem(item({ id: "b" })),
    ],
    generatedAt: "2026-10-03",
  });
  // corrupt three things after construction
  path.disclaimer = "none";
  path.items[0] = { ...path.items[0], title: "You should file this" };
  path.items[1] = { ...path.items[1], citation: null };
  const v = validatePath(path);
  assert.equal(v.ok, false);
  assert.equal(v.problems.length, 3, v.problems.join(" | "));
  assert.ok(v.problems.some((s) => /disclaimer/.test(s)));
  assert.ok(v.problems.some((s) => /advice/i.test(s)));
  assert.ok(v.problems.some((s) => /citation/i.test(s)));
});

test("every path carries the not-legal-advice disclaimer by construction", () => {
  const path = createPath({
    userId: "u1",
    readiness: "needs-stability-first",
    items: [buildPathItem(item({}))],
    generatedAt: "2026-10-03",
  });
  assert.equal(path.disclaimer, NOT_LEGAL_ADVICE);
  assert.match(path.disclaimer, /not legal advice/);
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("identical input produces an identical path", () => {
  const build = () =>
    JSON.stringify(
      createPath({
        userId: "u1",
        readiness: "needs-income-now",
        items: [buildPathItem(item({}))],
        milestones: [buildMilestone({ id: "m1", label: "A milestone", evidenceLevel: "self-reported" })],
        generatedAt: "2026-10-03",
      })
    );
  assert.equal(build(), build());
});
