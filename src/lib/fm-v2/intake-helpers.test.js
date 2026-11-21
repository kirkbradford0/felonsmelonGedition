const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  deriveGateBDrafts,
  parseObstacleList,
} = loadTypeScriptModule("./intake-helpers.ts", __dirname);
const {
  GATE_A_CORE_QUESTIONS,
  GATE_A_CORE_TOTAL,
  GATE_A_ENRICHMENT_QUESTIONS,
  GATE_A_INTAKE_QUESTIONS,
} = loadTypeScriptModule("./intake-questions.ts", __dirname);

test("parseObstacleList splits comma and newline obstacles", () => {
  assert.deepEqual(parseObstacleList("No ID, felony record; no car\nPO stress"), [
    "No ID",
    "felony record",
    "no car",
  ]);
});

test("deriveGateBDrafts prefers stored goals and obstacles", () => {
  const drafts = deriveGateBDrafts(
    {
      goal_1_draft: "Old goal",
      obstacle_1_draft: "Old obstacle",
    },
    ["Stored goal 1", "Stored goal 2", "Stored goal 3"],
    ["Stored obstacle 1", "Stored obstacle 2", "Stored obstacle 3"],
  );

  assert.deepEqual(drafts.goals, ["Stored goal 1", "Stored goal 2", "Stored goal 3"]);
  assert.deepEqual(drafts.obstacles, [
    "Stored obstacle 1",
    "Stored obstacle 2",
    "Stored obstacle 3",
  ]);
});

test("deriveGateBDrafts falls back to the pre-auth obstacles question", () => {
  const drafts = deriveGateBDrafts({
    goal_1_draft: "Get stable work",
    goal_2_draft: "Keep recovery steady",
    goal_3_draft: "Find housing",
    obstacles_open: "No car, record disclosure\ncourt stress",
  });

  assert.deepEqual(drafts.obstacles, ["No car", "record disclosure", "court stress"]);
});

test("Gate A is split into core and enrichment without losing questions", () => {
  assert.equal(GATE_A_CORE_TOTAL, 14);
  assert.equal(
    GATE_A_INTAKE_QUESTIONS.length,
    GATE_A_CORE_QUESTIONS.length + GATE_A_ENRICHMENT_QUESTIONS.length,
  );
  assert.equal(GATE_A_CORE_QUESTIONS.at(-1).id, "obstacles_open");
});