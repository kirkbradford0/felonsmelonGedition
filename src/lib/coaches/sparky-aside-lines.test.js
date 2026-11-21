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
  SPARKY_ASIDE_LINES,
  pickSparkyAsideLine,
  shouldShowSparkyAsideSpeaker,
} = loadTypeScriptModule("./sparky-aside-lines.ts");

test("sparky aside lines pool is non-empty", () => {
  assert.ok(SPARKY_ASIDE_LINES.length >= 10);
});

test("pickSparkyAsideLine wraps indexes", () => {
  const first = pickSparkyAsideLine(0);
  const wrapped = pickSparkyAsideLine(SPARKY_ASIDE_LINES.length);
  assert.equal(first.text, wrapped.text);
});

test("shouldShowSparkyAsideSpeaker hides full coach chat routes", () => {
  assert.equal(shouldShowSparkyAsideSpeaker("/"), true);
  assert.equal(shouldShowSparkyAsideSpeaker("/dashboard"), true);
  assert.equal(shouldShowSparkyAsideSpeaker("/coaches"), false);
  assert.equal(shouldShowSparkyAsideSpeaker("/coaches/sparky"), false);
  assert.equal(shouldShowSparkyAsideSpeaker("/coach"), false);
});