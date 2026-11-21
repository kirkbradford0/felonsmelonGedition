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

const {
  FM_ONBOARDING_REMINDER_DAYS,
  getEnrollmentDayNumber,
  getNextReminderDay,
  isWithinReminderWindow,
} = loadTypeScriptModule("./schedule.ts");

test("day 1 starts on enrollment day", () => {
  const enrolledAt = new Date("2026-06-01T12:00:00.000Z");
  const now = new Date("2026-06-01T18:00:00.000Z");
  assert.equal(getEnrollmentDayNumber(enrolledAt, now), 1);
});

test("schedule sends day 3 after day 1 was sent", () => {
  const enrolledAt = "2026-06-01T12:00:00.000Z";
  const now = new Date("2026-06-03T12:00:00.000Z");
  assert.equal(getNextReminderDay(enrolledAt, 1, now), 3);
});

test("schedule sends day 10 before the window closes", () => {
  const enrolledAt = "2026-06-01T12:00:00.000Z";
  const day10 = new Date("2026-06-10T12:00:00.000Z");
  assert.equal(getNextReminderDay(enrolledAt, 7, day10), 10);
  assert.equal(getNextReminderDay(enrolledAt, 10, day10), null);
});

test("schedule stops after day 10 window", () => {
  const enrolledAt = "2026-06-01T12:00:00.000Z";
  const now = new Date("2026-06-12T12:00:00.000Z");
  assert.equal(isWithinReminderWindow(enrolledAt, now), false);
  assert.equal(getNextReminderDay(enrolledAt, 7, now), null);
});

test("reminder cadence covers days 1, 3, 5, 7, and 10", () => {
  assert.deepEqual(FM_ONBOARDING_REMINDER_DAYS, [1, 3, 5, 7, 10]);
});

test("day 5 sends after day 3 was already sent", () => {
  const enrolledAt = "2026-06-01T12:00:00.000Z";
  const now = new Date("2026-06-05T12:00:00.000Z");
  assert.equal(getNextReminderDay(enrolledAt, 3, now), 5);
});

test("day 1 sends immediately on enrollment with no prior email", () => {
  const enrolledAt = "2026-06-01T12:00:00.000Z";
  const now = new Date("2026-06-01T12:00:00.000Z");
  assert.equal(getNextReminderDay(enrolledAt, 0, now), 1);
});

test("future enrollment returns day 0 and no reminder", () => {
  const enrolledAt = "2026-06-10T12:00:00.000Z";
  const now = new Date("2026-06-05T12:00:00.000Z");
  assert.equal(getEnrollmentDayNumber(enrolledAt, now), 0);
  assert.equal(getNextReminderDay(enrolledAt, 0, now), null);
});