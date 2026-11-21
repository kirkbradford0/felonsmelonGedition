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
    },
    fileName: filePath,
  });

  const mod = new Module(filePath, module);
  mod.filename = filePath;
  mod.paths = Module._nodeModulePaths(path.dirname(filePath));
  mod._compile(transpiled.outputText, filePath);
  return mod.exports;
}

const {
  buildContextualSparkyLines,
  hasSparkyAsideContext,
  mergeSparkyAsideContext,
  parseCityState,
  pickContextualSparkyLine,
  resolveStateLabel,
} = loadTypeScriptModule("./sparky-aside-context.ts");

test("parseCityState reads city and state abbrev", () => {
  const parsed = parseCityState("Denver, CO");
  assert.equal(parsed.city, "Denver");
  assert.equal(parsed.state, "Colorado");
  assert.equal(parsed.stateAbbrev, "CO");
});

test("parseCityState reads bare state names", () => {
  const parsed = parseCityState("Utah");
  assert.equal(parsed.state, "Utah");
});

test("buildContextualSparkyLines welcomes Utah visitors", () => {
  const lines = buildContextualSparkyLines(
    mergeSparkyAsideContext({
      state: "Utah",
      source: "geo",
    }),
  );

  assert.ok(lines.some((line) => line.text.includes("Hello there Utah!")));
  assert.ok(lines.some((line) => line.text.includes("WELCOME TO FELON'S MELON")));
});

test("intake skill and path add contextual lines", () => {
  const lines = buildContextualSparkyLines(
    mergeSparkyAsideContext({
      state: "Texas",
      skill: "forklift operator",
      pathname: "/employment",
      source: "intake",
    }),
  );

  assert.ok(lines.some((line) => line.text.includes("forklift operator")));
  assert.ok(lines.some((line) => line.text.includes("Job hunt mode")));
  assert.equal(hasSparkyAsideContext(mergeSparkyAsideContext({ skill: "chef" })), true);
});

test("pickContextualSparkyLine wraps indexes", () => {
  const lines = buildContextualSparkyLines(mergeSparkyAsideContext({ state: "Ohio", source: "geo" }));
  const first = pickContextualSparkyLine(lines, 0);
  const wrapped = pickContextualSparkyLine(lines, lines.length);
  assert.equal(first?.text, wrapped?.text);
});

test("resolveStateLabel maps abbreviations", () => {
  assert.equal(resolveStateLabel("UT"), "Utah");
  assert.equal(resolveStateLabel("utah"), "Utah");
});