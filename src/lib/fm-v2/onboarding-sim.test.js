const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const { runAllOnboardingSimulations } = loadTypeScriptModule(
  "./onboarding-sim.ts",
  `${__dirname}`,
);

test("three onboarding personas produce distinct week-one plans", () => {
  const results = runAllOnboardingSimulations();

  assert.equal(results.length, 3);

  const marcus = results.find((entry) => entry.personaId === "marcus-job-first");
  const ashley = results.find((entry) => entry.personaId === "ashley-recovery-lane");
  const dre = results.find((entry) => entry.personaId === "dre-both-urgent");

  assert.ok(marcus);
  assert.ok(ashley);
  assert.ok(dre);

  assert.match(marcus.plan.days[1], /missing ID/i);
  assert.match(marcus.plan.days[3], /Compliance \+ outreach/i);
  assert.equal(marcus.plan.lane, "employment");

  assert.match(ashley.plan.days[2], /Recovery/i);
  assert.match(ashley.plan.days[3], /Stability/i);
  assert.equal(ashley.plan.lane, "recovery");

  assert.match(dre.plan.days[2], /Housing/i);
  assert.match(dre.plan.days[4], /Eviction notice Friday/i);
  assert.equal(dre.plan.lane, "both");
});

test("gate B drafts prefill from intake goal and obstacle fields", () => {
  const results = runAllOnboardingSimulations();

  for (const result of results) {
    assert.equal(result.goals.filter(Boolean).length, 3);
    assert.equal(result.obstacles.filter(Boolean).length, 3);
    assert.equal(result.plan.days.length, 7);
    assert.ok(result.plan.marching_orders_today.length > 10);
  }
});