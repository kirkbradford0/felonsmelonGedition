const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function registerTypeScriptRequireHook() {
  if (Module._extensions[".ts"]?.__fmSparkyHook) {
    return;
  }

  const originalHook = Module._extensions[".ts"];

  const hook = function transpileTypeScript(module, filename) {
    const source = fs.readFileSync(filename, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
      },
      fileName: filename,
    });

    module._compile(transpiled.outputText, filename);
  };

  hook.__fmSparkyHook = true;
  hook.__originalHook = originalHook ?? null;
  Module._extensions[".ts"] = hook;
}

function loadTypeScriptModule(relativePath) {
  registerTypeScriptRequireHook();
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
  buildSparkyFallbackReply,
  buildSparkyResponseBlueprint,
} = loadTypeScriptModule("./sparky-response-engine.ts");

test("legal direct questions answer first and then move tactically", () => {
  const blueprint = buildSparkyResponseBlueprint({
    userMessage: "Does parole suck in Utah?",
  });
  const reply = buildSparkyFallbackReply(blueprint);

  assert.equal(blueprint.intent, "direct_question");
  assert.match(reply, /^Yeah, it can\./);
  assert.match(reply, /Next clean move:/);
  assert.match(reply, /1\. Know exactly what your current conditions require\./);
  assert.match(reply, /You're not trying to win an argument with the system today\./);
});

test("overload and tactical help stay practical", () => {
  const overwhelmed = buildSparkyFallbackReply(
    buildSparkyResponseBlueprint({ userMessage: "I'm overwhelmed" }),
  );
  const tactical = buildSparkyFallbackReply(
    buildSparkyResponseBlueprint({ userMessage: "Help me pick the next move" }),
  );

  assert.match(overwhelmed, /That pressure is real\./);
  assert.match(overwhelmed, /1\. Drop it to one small move you can finish in ten minutes\./);
  assert.match(tactical, /Let's pick the next move\./);
  assert.match(tactical, /Next clean move:/);
});

test("my PO is stressing me out gets routed to the reentry lane", () => {
  const reply = buildSparkyFallbackReply(
    buildSparkyResponseBlueprint({ userMessage: "My PO is stressing me out" }),
  );

  assert.match(reply, /Yeah, it can\./);
  assert.match(reply, /Document everything\./);
  assert.match(reply, /free clean/i);
});

test("crisis language still routes to safety", () => {
  const reply = buildSparkyFallbackReply(
    buildSparkyResponseBlueprint({ userMessage: "I want to give up" }),
  );

  assert.match(reply, /988/);
  assert.match(reply, /911/);
});
