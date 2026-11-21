const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");

const originalTsLoader = require.extensions[".ts"];

require.extensions[".ts"] = function loadTypeScript(module, filename) {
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

const {
  normalizeEventType,
  resolveOutcomeEventType,
} = require("./fm-outcome-events-core.ts");
const {
  getUserOutcomeSummary,
  listFMOutcomeEvents,
  trackOutcomeEvent,
} = require("./fm-event-breadcrumbs.ts");
const {
  trackResetQuizCompleted,
  trackSevenDayPlanGenerated,
} = require("./fm-reset-outcome-wiring.ts");

function resetWindow() {
  global.__fmOutcomeEvents = [];
  global.window = {
    location: { pathname: "/test" },
    dispatchEvent() {},
    localStorage: {
      getItem() {
        return null;
      },
      setItem() {},
      removeItem() {},
    },
  };
  global.CustomEvent = class CustomEvent {
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
}

test.after(() => {
  if (originalTsLoader) {
    require.extensions[".ts"] = originalTsLoader;
  } else {
    delete require.extensions[".ts"];
  }
});

test("legacy event names normalize without breaking old callers", () => {
  assert.equal(
    normalizeEventType("complete_destination_training_log"),
    "daily_move_completed",
  );
  assert.equal(normalizeEventType("chat_message_sent"), "custom_event");
});

test("unknown event names do not crash and preserve the original name", () => {
  resetWindow();

  const event = trackOutcomeEvent("user-1", "something_new", { source: "test" });

  assert.equal(event.eventType, "custom_event");
  assert.equal(event.metadata.originalEventType, "something_new");
  assert.equal(resolveOutcomeEventType("something_new").isKnown, false);
});

test("milestone events do not duplicate for the same user", () => {
  resetWindow();

  const first = trackOutcomeEvent("user-1", "reset_quiz_completed", {
    source: "test",
  });
  const second = trackOutcomeEvent("user-1", "reset_quiz_completed", {
    source: "test",
  });

  assert.ok(first);
  assert.equal(second, null);
  assert.equal(getUserOutcomeSummary("user-1").eventCounts.reset_quiz_completed, 1);
});

test("daily_move_completed records only once per user per calendar day", () => {
  resetWindow();

  const first = trackOutcomeEvent("user-1", "daily_move_completed", {
    source: "test",
  });
  const second = trackOutcomeEvent("user-1", "daily_move_completed", {
    source: "test",
  });

  assert.ok(first);
  assert.equal(second, null);
  assert.equal(getUserOutcomeSummary("user-1").eventCounts.daily_move_completed, 1);
});

test("Reset flow wrappers fire completed quiz and saved plan events", async () => {
  resetWindow();

  await trackResetQuizCompleted({
    primaryGoal: "Housing",
    biggestBarrier: "Transportation",
    reentryStatus: "recently released",
  });
  await trackSevenDayPlanGenerated({
    planId: "plan-1",
    primaryGoal: "Housing",
    planLength: 7,
  });

  const events = listFMOutcomeEvents();

  assert.equal(events.length, 2);
  assert.equal(events[0].eventType, "seven_day_plan_generated");
  assert.equal(events[1].eventType, "reset_quiz_completed");
});
