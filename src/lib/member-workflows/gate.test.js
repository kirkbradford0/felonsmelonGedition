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

const gate = require("./gate.ts");

test("Iron Dome gate: absent flag is disabled", () => {
  assert.equal(gate.isMemberWritesEnabled({}), false);
});

test("Iron Dome gate: only the literal true enables writes", () => {
  assert.equal(gate.isMemberWritesEnabled({ SPINGO_MEMBER_WRITES_ENABLED: "true" }), true);
  assert.equal(gate.isMemberWritesEnabled({ SPINGO_MEMBER_WRITES_ENABLED: " TRUE " }), true);
});

test("Iron Dome gate: lookalike values stay disabled (fail closed)", () => {
  for (const value of ["1", "yes", "on", "preview", "false", "", "  "]) {
    assert.equal(
      gate.isMemberWritesEnabled({ SPINGO_MEMBER_WRITES_ENABLED: value }),
      false,
      `value ${JSON.stringify(value)} must stay disabled`,
    );
  }
});

test("Iron Dome gate: gated message names the three release conditions", () => {
  assert.match(gate.MEMBER_WRITES_GATED_MESSAGE, /contract is locked/i);
  assert.match(gate.MEMBER_WRITES_GATED_MESSAGE, /migration is applied to staging/i);
  assert.match(gate.MEMBER_WRITES_GATED_MESSAGE, /Kirk authorizes/i);
});
