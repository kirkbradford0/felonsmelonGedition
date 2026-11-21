const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

Module._extensions[".ts"] = function transpileTypeScript(mod, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  mod._compile(transpiled.outputText, filename);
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

const A = load("./fm-fetch.ts");
const E = load("./fm-path.ts");
const H = load("./fm-publication.ts");
const P = load("./fm-pipeline.ts");

const AT = "2026-10-03T12:00:00Z";
const NOW_MS = Date.parse(AT);
const TOS_REVIEWED = "2026-09-15";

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

const EXTRACTION = {
  disposition: (body) => {
    const match = body.match(/Disposition:\s*([^\n<]+)/i);
    return match ? match[1] : null;
  },
  eventDate: (body) => {
    const match = body.match(/Date:\s*([0-9-]+)/i);
    return match ? match[1] : null;
  },
};

function fetchWorld(body = COURT_PAGE) {
  const world = A.createFetchWorld({
    config: {
      userAgent: "FelonsMelonBot/1.0 (+https://felonsmelon.com/bot)",
      rateLimitMs: A.MIN_RATE_LIMIT_MS,
      respectRobots: true,
      networkEnabled: true,
    },
    fetcher: async () => ({ status: 200, body }),
  });
  A.registerSource(world, SOURCE, AT);
  return world;
}

function makeInput(overrides = {}) {
  return Object.assign(
    {
      userId: "u1",
      fetch: { world: fetchWorld(), sourceId: SOURCE.id, nowMs: NOW_MS, spec: EXTRACTION },
      subject: SUBJECT,
      jurisdiction: "UT",
      recordId: "rec-dismissal",
      path: {
        readiness: "needs-stability-first",
        items: [
          {
            id: "p1",
            kind: "statute",
            title: "The court record shows a dismissal from 2016",
            detail: "Disposition: Dismissed",
            quote: "Disposition: Dismissed",
          },
        ],
        generatedAt: AT,
      },
      publication: {
        destination: { id: "site", name: "felonsmelon.com", supportsUnpublish: true },
        artifact: { id: "art-1", narrativeId: "n-1", label: "Narrative" },
        consentId: "consent-1",
        approvedByUserAt: AT,
        idempotencyKey: "flow-1",
        externalRef: "site-ref-1",
        at: AT,
        unpublish: true,
      },
      payment: {
        plan: {
          id: "starter",
          name: "Starter",
          priceCents: 1900,
          refundWindowDays: 14,
          includes: ["The free letter flow"],
          excludes: ["Legal advice"],
          creditRepair: false,
          chargesBeforePerformance: false,
        },
        rail: "stripe",
        occurredAt: AT,
        externalRef: "pi_flow_1",
        refund: true,
      },
    },
    overrides,
  );
}

test("the composed A-H flow fetches, filters, views, paths, publishes and refunds", async () => {
  const result = await P.runRecordFlow(makeInput());
  assert.equal(result.needsReview, false);
  assert.equal(result.filtered[0].disposition, "nonconviction");
  assert.equal(result.filtered[0].reportable, false);
  assert.equal(result.path.disclaimer, E.NOT_LEGAL_ADVICE);
  assert.deepEqual(result.checks, {
    provenance: true,
    reportabilityStable: true,
    citationResolves: true,
    pathValid: true,
    roleClean: true,
    paymentNetsZero: true,
    publicationState: "unpublished",
  });
});

test("publication without the user's own copy is refused upstream", () => {
  const world = H.createPublicationWorld();
  H.registerDestination(world, { id: "site", name: "felonsmelon.com", supportsUnpublish: true });
  H.registerArtifact(world, { id: "art-1", narrativeId: "n-1", userId: "u1", label: "Narrative" });
  assert.throws(
    () =>
      H.approvePublication(world, {
        artifactId: "art-1",
        destinationId: "site",
        consentId: "c-1",
        approvedByUserAt: AT,
        idempotencyKey: "k1",
      }),
    /before the user was sent their own copy/,
  );
});
