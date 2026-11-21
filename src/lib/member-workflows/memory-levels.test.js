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

const levels = require("./memory-levels.ts");

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    _map: map,
  };
}

test("A/B/C choice persists through the existing localStorage path", () => {
  const storage = fakeStorage();

  assert.equal(levels.loadMemoryLevel(storage), null, "starts unset");
  assert.equal(levels.saveMemoryLevel("B", storage), true);
  assert.equal(levels.loadMemoryLevel(storage), "B");

  assert.equal(levels.saveMemoryLevel("C", storage), true);
  assert.equal(levels.loadMemoryLevel(storage), "C");
  assert.equal(storage._map.get(levels.MEMORY_LEVEL_STORAGE_KEY), "C");
});

test("invalid or corrupt stored values are rejected, not trusted", () => {
  const storage = fakeStorage({ [levels.MEMORY_LEVEL_STORAGE_KEY]: "Z" });
  assert.equal(levels.loadMemoryLevel(storage), null);

  storage.setItem(levels.MEMORY_LEVEL_STORAGE_KEY, "b");
  assert.equal(levels.loadMemoryLevel(storage), null, "case must match exactly");

  assert.equal(levels.isMemoryLevel(undefined), false);
  assert.equal(levels.isMemoryLevel({}), false);
  assert.equal(levels.isMemoryLevel("A"), true);
});

test("storage that throws never crashes the pick", () => {
  const throwing = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(levels.saveMemoryLevel("A", throwing), false);
  assert.equal(levels.loadMemoryLevel(throwing), null);
  assert.equal(levels.saveMemoryLevel("nope", fakeStorage()), false);
});

test("all three levels are defined with labels and descriptions", () => {
  assert.deepEqual(
    levels.MEMORY_LEVELS.map((level) => level.id),
    ["A", "B", "C"],
  );
  for (const level of levels.MEMORY_LEVELS) {
    assert.equal(level.label.length > 0, true);
    assert.equal(level.description.length > 0, true);
  }
});

test("signup page: promise copy is honest — retention promise removed, choice is interactive and persisted", () => {
  const page = fs.readFileSync(
    path.join(__dirname, "..", "..", "app", "signup", "page.tsx"),
    "utf8",
  );

  // The old unbacked promise must be gone.
  assert.equal(page.includes("Level B keeps your narrative drafts"), false);
  assert.equal(page.includes("Level C keeps the full packet history"), false);

  // The honest notice must be rendered.
  assert.ok(page.includes("MEMORY_LEVEL_NOTICE"));

  // The choice must be a real, persisted interaction — not static divs.
  assert.ok(page.includes("handleMemoryLevelPick"));
  assert.ok(page.includes("saveMemoryLevel"));
  assert.ok(page.includes("loadMemoryLevel"));
  assert.match(page, /aria-pressed=\{selected\}/);
  assert.equal(page.includes('key={level.label}'), false, "cards keyed by stable id");

  // The transfer runs after authenticated signup hydration.
  assert.ok(page.includes("transferAnonymousDraftToAccount"));
});

test("notice copy avoids claiming account-side persistence that does not exist", () => {
  const notice = levels.MEMORY_LEVEL_NOTICE;
  assert.match(notice, /saved on this device/);
  assert.match(notice, /not active yet/i);
  assert.equal(/Level [BC] keeps/i.test(notice), false);
});