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

const { detectSparkyIntent } = loadTypeScriptModule("./sparky-intent.ts");

test("direct questions stay direct even when the topic is reentry-heavy", () => {
  assert.equal(detectSparkyIntent({ userMessage: "Does parole suck in Utah?" }), "direct_question");
});

test("overload and tactical help route cleanly", () => {
  assert.equal(detectSparkyIntent({ userMessage: "I'm overwhelmed" }), "emotional_overload");
  assert.equal(
    detectSparkyIntent({ userMessage: "Help me pick the next move" }),
    "tactical_help",
  );
});

test("reentry pressure and crisis language route to the right lane", () => {
  assert.equal(
    detectSparkyIntent({ userMessage: "My PO is stressing me out" }),
    "reentry_translation",
  );
  assert.equal(detectSparkyIntent({ userMessage: "I want to give up" }), "crisis");
});

test("current message wins over older context", () => {
  assert.equal(
    detectSparkyIntent({
      conversation: [{ role: "user", content: "I'm overwhelmed" }],
      userMessage: "Does parole suck in Utah?",
    }),
    "direct_question",
  );
});

