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

const roles = loadTypeScriptModule("./fm-roles.ts");
const {
  ROLES,
  MAX_ACTIVE_ROLES,
  FORBIDDEN_SCOPES,
  ScopeViolation,
  assertRoleCountAllowed,
  canRead,
  canWrite,
  assertCanRead,
  assertCanWrite,
  auditRoleTable,
  buildTaskEnvelope,
  initialRotationState,
  nextInOrder,
  rotate,
  rotationToSlate,
  rotationBalance,
  isRotationEven,
  ROTATION_ORDER,
} = roles;

/* ------------------------------------------------------------------ *
 * D1 / D7 — four roles, capped
 * ------------------------------------------------------------------ */

test("there are exactly four roles", () => {
  assert.deepEqual(Object.keys(ROLES).sort(), ["ALPHA", "BRAVO", "CHARLIE", "PATRIARCH"]);
});

test("the role cap refuses a fifth role", () => {
  assert.doesNotThrow(() => assertRoleCountAllowed(4));
  assert.throws(() => assertRoleCountAllowed(5), /refusing 5 roles/);
  assert.throws(() => assertRoleCountAllowed(26), /drift/);
});

test("every role states a purpose and a scope list", () => {
  for (const r of Object.values(ROLES)) {
    assert.ok(r.purpose.length > 20, r.id);
    assert.ok(Array.isArray(r.mayRead), r.id);
    assert.ok(Array.isArray(r.mayWrite), r.id);
  }
});

/* ------------------------------------------------------------------ *
 * The security invariant: no role reads the vault or the secrets
 * ------------------------------------------------------------------ */

test("NO role may read or write the vault or the secrets", () => {
  assert.deepEqual(auditRoleTable(), []);
});

test("every role is individually blocked from evidence and secrets", () => {
  for (const id of Object.keys(ROLES)) {
    for (const scope of FORBIDDEN_SCOPES) {
      assert.equal(canRead(id, scope), false, `${id} read ${scope}`);
      assert.equal(canWrite(id, scope), false, `${id} write ${scope}`);
      assert.throws(() => assertCanRead(id, scope), ScopeViolation);
      assert.throws(() => assertCanWrite(id, scope), ScopeViolation);
    }
  }
});

test("ALPHA senses but may not write the canon", () => {
  assert.equal(canRead("ALPHA", "records"), true);
  assert.equal(canWrite("ALPHA", "records"), true);
  assert.equal(canWrite("ALPHA", "canon"), false);
  assert.throws(() => assertCanWrite("ALPHA", "canon"), /may not write 'canon'/);
});

test("a ScopeViolation names the role, the scope and the action", () => {
  try {
    assertCanRead("BRAVO", "secrets");
    assert.fail("should have thrown");
  } catch (e) {
    assert.ok(e instanceof ScopeViolation);
    assert.equal(e.role, "BRAVO");
    assert.equal(e.scope, "secrets");
    assert.equal(e.action, "read");
  }
});

/* ------------------------------------------------------------------ *
 * The hub, not the chain
 * ------------------------------------------------------------------ */

test("a task envelope accepts a question and a pointer", () => {
  const env = buildTaskEnvelope({
    to: "BRAVO",
    issuedBy: "ALPHA",
    question: "Did the fetch return a disposition field?",
    contextRef: "slate:2026-10-03:alpha",
    issuedAt: "2026-10-03T09:00:00Z",
  });
  assert.equal(env.to, "BRAVO");
  assert.equal(env.contextRef, "slate:2026-10-03:alpha");
  assert.equal(("history" in env), false);
});

test("a task envelope refuses to carry the history", () => {
  for (const key of ["history", "context", "transcript", "messages", "records", "payload"]) {
    assert.throws(
      () =>
        buildTaskEnvelope({
          to: "BRAVO",
          issuedBy: "ALPHA",
          question: "What happened here?",
          contextRef: "slate:1",
          issuedAt: "2026-10-03T09:00:00Z",
          [key]: ["a", "b"],
        }),
      /refusing to attach/,
      `should refuse '${key}'`
    );
  }
});

test("a role cannot issue a task to itself", () => {
  assert.throws(
    () =>
      buildTaskEnvelope({
        to: "CHARLIE",
        issuedBy: "CHARLIE",
        question: "Audit yourself.",
        contextRef: "x",
        issuedAt: "2026-10-03T09:00:00Z",
      }),
    /cannot issue a task to itself/
  );
});

test("the Patriarch neither takes nor issues work items", () => {
  assert.throws(
    () =>
      buildTaskEnvelope({
        to: "PATRIARCH",
        issuedBy: "ALPHA",
        question: "Please decide.",
        contextRef: "x",
        issuedAt: "2026-10-03T09:00:00Z",
      }),
    /governs the rotation/
  );
  assert.throws(
    () =>
      buildTaskEnvelope({
        to: "ALPHA",
        issuedBy: "PATRIARCH",
        question: "Go do this.",
        contextRef: "x",
        issuedAt: "2026-10-03T09:00:00Z",
      }),
    /governs the rotation/
  );
});

test("a task envelope needs a real question and a real pointer", () => {
  const base = {
    to: "BRAVO",
    issuedBy: "ALPHA",
    issuedAt: "2026-10-03T09:00:00Z",
  };
  assert.throws(() => buildTaskEnvelope({ ...base, question: "hi", contextRef: "x" }), /real question/);
  assert.throws(() => buildTaskEnvelope({ ...base, question: "A real question here?", contextRef: "" }), /contextRef/);
});

/* ------------------------------------------------------------------ *
 * D4 — rotation is the Patriarch's decision
 * ------------------------------------------------------------------ */

const T = "2026-10-03T09:00:00Z";

test("a rotation not decided by the Patriarch is refused", () => {
  const s = initialRotationState(T);
  for (const who of ["ALPHA", "BRAVO", "CHARLIE"]) {
    assert.throws(
      () => rotate(s, { decidedBy: who, mode: "daily", at: T, reason: "felt like it" }),
      /must be decided by PATRIARCH/,
      `${who} should not be able to rotate`
    );
  }
});

test("the Patriarch rotates the seat in order", () => {
  let s = initialRotationState(T);
  assert.equal(s.current, "ALPHA");
  assert.equal(s.turn, 0);

  s = rotate(s, { decidedBy: "PATRIARCH", mode: "daily", at: T, reason: "day 2" });
  assert.equal(s.current, "BRAVO");
  assert.equal(s.turn, 1);

  s = rotate(s, { decidedBy: "PATRIARCH", mode: "daily", at: T, reason: "day 3" });
  assert.equal(s.current, "CHARLIE");
  assert.equal(s.turn, 2);

  s = rotate(s, { decidedBy: "PATRIARCH", mode: "daily", at: T, reason: "day 4" });
  assert.equal(s.current, "ALPHA", "wraps back around");
  assert.equal(s.turn, 3);
  assert.equal(s.log.length, 3);
});

test("the Patriarch cannot take the observation seat", () => {
  const s = initialRotationState(T);
  assert.throws(
    () => rotate(s, { decidedBy: "PATRIARCH", mode: "manual", at: T, reason: "x", to: "PATRIARCH" }),
    /cannot take the observation seat/
  );
  assert.throws(() => nextInOrder("PATRIARCH"), /not a station on it/);
});

test("rotating a role to itself is refused", () => {
  const s = initialRotationState(T);
  assert.throws(
    () => rotate(s, { decidedBy: "PATRIARCH", mode: "manual", at: T, reason: "x", to: "ALPHA" }),
    /is not a rotation/
  );
});

test("a rotation is recorded with who decided and why", () => {
  const s = rotate(initialRotationState(T), {
    decidedBy: "PATRIARCH",
    mode: "per-task",
    at: T,
    reason: "Alpha hit a dead end on the source register",
  });
  const e = s.log[0];
  assert.equal(e.from, "ALPHA");
  assert.equal(e.to, "BRAVO");
  assert.equal(e.decidedBy, "PATRIARCH");
  assert.equal(e.mode, "per-task");
  assert.match(e.reason, /dead end/);
});

/* ------------------------------------------------------------------ *
 * D5 — every rotation teaches something
 * ------------------------------------------------------------------ */

test("a rotation must produce a teachable lesson", () => {
  const s = rotate(initialRotationState(T), {
    decidedBy: "PATRIARCH",
    mode: "daily",
    at: T,
    reason: "day 2",
  });
  assert.throws(() => rotationToSlate(s.log[0], ""), /teachable lesson/);
  assert.throws(() => rotationToSlate(s.log[0], "nothing"), /teachable lesson/);
});

test("a rotation maps to one slate row attributed to the outgoing role", () => {
  const s = rotate(initialRotationState(T), {
    decidedBy: "PATRIARCH",
    mode: "daily",
    at: T,
    reason: "day 2",
  });
  const row = rotationToSlate(
    s.log[0],
    "An old arrest can be unreportable even when it is accurate.",
    "rec-1"
  );
  assert.equal(row.role, "ALPHA", "the role that SAW it teaches it");
  assert.equal(row.slateDate, "2026-10-03");
  assert.equal(row.sourceRecord, "rec-1");
  assert.match(row.lesson, /^An old arrest/);
});

/* ------------------------------------------------------------------ *
 * The drift detector
 * ------------------------------------------------------------------ */

test("rotation balance counts turns in the seat", () => {
  let s = initialRotationState(T);
  for (let i = 0; i < 3; i++) {
    s = rotate(s, { decidedBy: "PATRIARCH", mode: "daily", at: T, reason: `turn ${i}` });
  }
  const b = rotationBalance(s);
  assert.equal(b.ALPHA, 1);
  assert.equal(b.BRAVO, 1);
  assert.equal(b.CHARLIE, 1);
  assert.equal(isRotationEven(s), true);
});

test("a stalled rotation is detected as uneven", () => {
  let s = initialRotationState(T);
  // force Bravo into the seat four times without letting Charlie in
  for (let i = 0; i < 4; i++) {
    s = rotate(s, { decidedBy: "PATRIARCH", mode: "manual", at: T, reason: "x", to: i % 2 === 0 ? "BRAVO" : "ALPHA" });
  }
  assert.equal(isRotationEven(s), false, "ALPHA/BRAVO monopolize the seat");
});

test("ROTATION_ORDER excludes the Patriarch", () => {
  assert.deepEqual(ROTATION_ORDER, ["ALPHA", "BRAVO", "CHARLIE"]);
  assert.equal(ROTATION_ORDER.includes("PATRIARCH"), false);
});

test("the rotation state records when the seat was taken", () => {
  const s = initialRotationState("2026-10-03T09:00:00Z");
  assert.equal(s.since, "2026-10-03T09:00:00Z");

  const r = rotate(s, {
    decidedBy: "PATRIARCH",
    mode: "daily",
    at: "2026-10-04T09:00:00Z",
    reason: "day 2",
  });
  assert.equal(r.since, "2026-10-04T09:00:00Z", "the seat-taken time advances");
  assert.equal(s.since, "2026-10-03T09:00:00Z", "the prior state is not mutated");
});

test("a rotation state without a seat-taken time is refused", () => {
  assert.throws(() => initialRotationState(""), /cannot be audited/);
  assert.throws(() => initialRotationState(undefined), /cannot be audited/);
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("the same rotation sequence produces identical state", () => {
  const run = () => {
    let s = initialRotationState(T);
    for (let i = 0; i < 5; i++) {
      s = rotate(s, { decidedBy: "PATRIARCH", mode: "daily", at: T, reason: `turn ${i}` });
    }
    return JSON.stringify(s);
  };
  assert.equal(run(), run());
});

test("the audit is clean and stays clean under repetition", () => {
  for (let i = 0; i < 3; i++) assert.deepEqual(auditRoleTable(), []);
});
