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
  advanceSparkySignalState,
  describeSparkySignal,
  getInitialSparkySignalState,
  getSparkySignalBand,
  getSparkySignalPresentation,
} = loadTypeScriptModule("./sparky-signal.ts");

test("signal starts faint and turns pink as it grows", () => {
  assert.equal(getSparkySignalBand(5), "faint");
  assert.equal(getSparkySignalBand(42), "growing");
  assert.equal(getSparkySignalBand(88), "alive");
  assert.equal(describeSparkySignal(42), "Signal 42%");

  const presentation = getSparkySignalPresentation(88);
  assert.equal(presentation.statusTone, "pink");
  assert.equal(presentation.pulse, true);
});

test("meaningful breadcrumbs grow the signal while crisis language does not", () => {
  const initial = getInitialSparkySignalState();
  const next = advanceSparkySignalState(initial, {
    id: "1",
    name: "packet_exported",
    detail: "export",
    path: "/support-packet/preview",
    createdAt: "2026-05-09T12:00:00.000Z",
  });
  const crisis = advanceSparkySignalState(next, {
    id: "2",
    name: "chat_message_sent",
    detail: "crisis",
    path: "/sparky",
    createdAt: "2026-05-09T12:10:00.000Z",
  });

  assert.ok(next.score > initial.score);
  assert.equal(crisis.score, next.score);
  assert.equal(next.lastSource, "packet_exported:export");
});

