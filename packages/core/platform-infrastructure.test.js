const assert = require("node:assert/strict");
const test = require("node:test");
const path = require("node:path");
const fs = require("node:fs");
const { loadTypeScriptModule } = require("../../src/lib/test-utils/load-typescript-module");

const core = loadTypeScriptModule("./platform-infrastructure.ts", __dirname);
const examplePayload = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "./example-payload.json"), "utf8"),
);

test("1. Verbatim fm-backend.ts trace: burn_rate -> hard_letters -> comm_translator and bot-tree spawn gate match example-payload.json", async () => {
  const trace = await core.runFullSeedDemoTrace();

  assert.deepEqual(trace.gate_before_first_sale, examplePayload.gate_before_first_sale);
  assert.deepEqual(trace.child_bot, examplePayload.child_bot);
  assert.deepEqual(trace.burn_rate.output, examplePayload.burn_rate.output);
  assert.deepEqual(trace.hard_letters.output, examplePayload.hard_letters.output);
  assert.deepEqual(trace.comm_translator.output, examplePayload.comm_translator.output);
  assert.deepEqual(trace.session.facts, examplePayload.session.facts);
  assert.equal(trace.links.length, 2);
  assert.deepEqual(trace.links[0].fields, ["daily_burn", "runway_days", "runway_until"]);
  assert.deepEqual(trace.links[1].fields, ["opening_line", "hard_boundary", "open_door"]);
});

test("2. Anonymity by design: profiles_private never leaks into profiles_public, trait denylist blocks offense/facility/city/employer/family, and 3-reroll limit holds", () => {
  const pair = core.buildAnonymizedProfilePair({
    userId: "user-marcus-001",
    email: "marcus.private@example.com",
    authMode: "magic_link_otp",
    interviewContext: { court_note: "Private probation detail" },
    rawAnswers: { q1: "Sensitive private answer" },
    traitTags: ["builder", "steady", "night-shift"],
    rerollIndex: 0,
  });

  // Public profile never contains email, raw answers, or interview context
  const pubJson = JSON.stringify(pair.publicProfile);
  assert.equal(pubJson.includes("marcus.private@example.com"), false);
  assert.equal(pubJson.includes("Private probation detail"), false);
  assert.equal(pubJson.includes("Sensitive private answer"), false);
  assert.match(pair.publicProfile.avatar_svg, /^<svg/);

  // Recovery code verifies via SHA-256
  assert.equal(
    core.verifyOneTimeRecoveryCode(
      pair.oneTimeRecoveryCodePlain,
      pair.privateProfile.recovery_code_sha256,
    ),
    true,
  );

  // Denylist rejects offense, facility, city, employer, or family traits
  for (const forbidden of ["felony", "draper prison", "provo", "autozone", "ex-wife"]) {
    assert.throws(
      () => core.generateTraitNickname({ traits: ["builder", forbidden] }),
      /violates anonymity denylist/i,
    );
  }

  // Up to 3 rerolls allowed; 4th reroll throws
  const reroll3 = core.generateTraitNickname({
    traits: ["builder", "steady"],
    rerollIndex: 3,
  });
  assert.equal(reroll3.rerollsUsed, 3);
  assert.throws(
    () =>
      core.generateTraitNickname({
        traits: ["builder", "steady"],
        rerollIndex: 4,
      }),
    /Maximum of 3 nickname rerolls/i,
  );
});

test("3. Module contract & Assessment/Badge engine: 15+ item banks, client answer-key stripping, Earned/Solid/Sharp grading, 12-month expiry, and 24h retake cooldown", () => {
  assert.equal(core.CORE_FM_MODULES.size, 3);
  const drawn = core.drawAssessmentItems("burn_rate", 5);
  assert.equal(drawn.length, 5);
  for (const item of drawn) {
    assert.equal("server_correct_answer" in item, false);
  }

  // Perfect high-confidence pass -> Sharp badge
  const mod = core.CORE_FM_MODULES.get("burn_rate");
  const sharpResponses = mod.assessment.bank.slice(0, 5).map((item) => ({
    item_id: item.item_id,
    submitted_answer: item.server_correct_answer,
    confidence: "high",
  }));

  const gradedSharp = core.gradeAssessmentAttempt({
    userId: "user-marcus-001",
    topic: "burn_rate",
    responses: sharpResponses,
    nowIso: "2026-11-22T12:00:00.000Z",
  });
  assert.equal(gradedSharp.attempt.passed, true);
  assert.equal(gradedSharp.badge.tier, "Sharp");
  assert.match(gradedSharp.badge.verify_id, /^fmv_/);
  assert.equal(gradedSharp.badge.expires_at, "2027-11-22T12:00:00.000Z");

  // Failed attempt triggers 24h retake cooldown
  const failedAttempt = core.gradeAssessmentAttempt({
    userId: "user-marcus-001",
    topic: "hard_letters",
    responses: [
      { item_id: "hard_letters_item_01", submitted_answer: "wrong", confidence: "low" },
    ],
    nowIso: "2026-11-22T12:00:00.000Z",
  });
  assert.equal(failedAttempt.attempt.passed, false);

  assert.throws(
    () =>
      core.gradeAssessmentAttempt({
        userId: "user-marcus-001",
        topic: "hard_letters",
        responses: [
          { item_id: "hard_letters_item_01", submitted_answer: "2", confidence: "high" },
        ],
        priorAttemptsForTopic: [failedAttempt.attempt],
        nowIso: "2026-11-22T18:00:00.000Z", // only 6h later
      }),
    /Retake cooldown active/i,
  );
});

test("4. Staged Employer Relay Scrubber & Utah Work-Search Log CSV Export", () => {
  const scrubbedStage1 = core.scrubRelayMessageForStage({
    rawMessage:
      "Hi, I am Marcus Vance. My email is marcus@example.com, phone 801-555-0199, and I want to ask about your FCRA background check policy.",
    currentStage: "stage_1_nickname_only",
    memberFullName: "Marcus Vance",
  });

  assert.equal(scrubbedStage1.scrubbedMessage.includes("Marcus Vance"), false);
  assert.equal(scrubbedStage1.scrubbedMessage.includes("marcus@example.com"), false);
  assert.equal(scrubbedStage1.scrubbedMessage.includes("801-555-0199"), false);
  assert.equal(scrubbedStage1.needs_legal_review, true);

  const log = core.buildMemberWorkSearchLog({
    memberUserId: "user-marcus-001",
    stateFormat: "UT",
    events: [
      {
        event_id: "ev-001",
        member_user_id: "user-marcus-001",
        employer_id: "emp-ut-01",
        employer_display_name: "Wasatch Fabrication",
        role_title: "Night Shift Welder",
        event_type: "inquiry",
        needs_legal_review: false,
        occurred_at: "2026-11-22T09:00:00.000Z",
      },
      {
        event_id: "ev-002",
        member_user_id: "user-marcus-001",
        employer_id: "emp-ut-01",
        employer_display_name: "Wasatch Fabrication",
        role_title: "Night Shift Welder",
        event_type: "interview",
        needs_legal_review: false,
        occurred_at: "2026-11-23T14:00:00.000Z",
      },
    ],
  });

  assert.equal(log.entries.length, 2);
  assert.match(log.csv, /Wasatch Fabrication/);
  assert.match(log.csv, /Night Shift Welder/);
});
