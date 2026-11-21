const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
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
  });

  const module = { exports: {} };
  const runner = new Function("exports", "require", "module", "__filename", "__dirname", transpiled.outputText);
  runner(module.exports, require, module, filePath, __dirname);
  return module.exports;
}

const { buildClawQuery, formatSparkyNarration } = loadTypeScriptModule("./narration.ts");

test("buildClawQuery combines skill, city, and employer lane", () => {
  const query = buildClawQuery({
    skill: "hair stylist",
    cityState: "Denver, CO",
    employerTarget: "Food service",
  });

  assert.match(query, /hair stylist/);
  assert.match(query, /Denver, CO/);
  assert.match(query, /Food service/);
});

test("formatSparkyNarration celebrates a top hiring hit", () => {
  const line = formatSparkyNarration({
    skill: "hair stylist",
    cityState: "Denver, CO",
    resultCount: 3,
    topJob: {
      id: "test:1",
      title: "Stylist",
      company: "Urban Cuts",
      location: "Denver, CO",
      applyUrl: "https://example.com/apply",
      trustScore: 78,
      recordSignals: ["fair chance mention"],
      salaryText: null,
      excerpt: "Hiring now",
      description: "Hiring now",
      source: "himalayas",
    },
  });

  assert.match(line, /Urban Cuts/);
  assert.match(line, /Trust score 78/);
});

test("formatSparkyNarration stays encouraging when no hits land", () => {
  const line = formatSparkyNarration({
    skill: "hair stylist",
    cityState: "Denver, CO",
    resultCount: 0,
    topJob: null,
  });

  assert.match(line, /hair stylist/);
  assert.match(line, /Denver, CO/);
});