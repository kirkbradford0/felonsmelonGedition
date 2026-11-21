const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const {
  SHORT_INTERVIEW_STEPS,
  INTERVIEW_AUDIENCES,
  INTERVIEW_INPUT_LIMITS,
  validateInterviewInput,
  buildInterviewPrompt,
  buildDeterministicDraft,
  buildDraftTitle,
  canUseLLMInterview,
} = loadTypeScriptModule("./fm-short-interview.ts", __dirname);

test("short interview has exactly three steps in order", () => {
  assert.equal(SHORT_INTERVIEW_STEPS.length, 3);
  assert.deepEqual(
    SHORT_INTERVIEW_STEPS.map((step) => step.id),
    ["who_for", "why_here", "what_they_know"],
  );
  for (const step of SHORT_INTERVIEW_STEPS) {
    assert.ok(step.text.length > 0, `step ${step.id} has question text`);
  }
});

test("four audiences exist: parole, judge, housing, dcfs", () => {
  assert.deepEqual(
    INTERVIEW_AUDIENCES.map((option) => option.value),
    ["parole", "judge", "housing", "dcfs"],
  );
  for (const option of INTERVIEW_AUDIENCES) {
    assert.ok(option.label.length > 0);
    assert.ok(typeof option.addressee === "string" && option.addressee.length > 0);
  }
});

test("validateInterviewInput rejects empty or missing fields", () => {
  const missing = validateInterviewInput({ audience: "parole" });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.length >= 2);

  const blank = validateInterviewInput({
    audience: "judge",
    whyHere: "   ",
    whatTheyKnow: "I want a second chance.",
  });
  assert.equal(blank.ok, false);

  const badAudience = validateInterviewInput({
    audience: "employer",
    whyHere: "hi",
    whatTheyKnow: "hi",
  });
  assert.equal(badAudience.ok, false);
});

test("validateInterviewInput enforces length caps", () => {
  const tooLong = validateInterviewInput({
    audience: "parole",
    whyHere: "x".repeat(INTERVIEW_INPUT_LIMITS.whyHere + 10),
    whatTheyKnow: "fine",
  });
  assert.equal(tooLong.ok, false);

  const valid = validateInterviewInput({
    audience: "housing",
    whyHere: "I need stable housing and my record is making landlords turn me away.",
    whatTheyKnow: "I have steady income, a housing voucher, and references from my employer.",
  });
  assert.equal(valid.ok, true);
});

test("deterministic draft only restates what the user gave, letter-shaped", () => {
  const input = {
    audience: "parole",
    whyHere: "I am approaching my parole hearing and need a letter that shows who I am today.",
    whatTheyKnow: "I completed every program in my file and have work lined up at Bradford Auto.",
  };
  const draft = buildDeterministicDraft(input);

  assert.ok(draft.includes(input.whyHere), "draft keeps whyHere intact");
  assert.ok(draft.includes(input.whatTheyKnow), "draft keeps whatTheyKnow intact");

  // No invented facts: banned content words must not appear unless the user said them.
  const banned = ["crime", "sentence", "probation officer", "treatment", "job offer"];
  for (const word of banned) {
    const userSaidIt =
      input.whyHere.toLowerCase().includes(word) ||
      input.whatTheyKnow.toLowerCase().includes(word);
    if (!userSaidIt) {
      assert.ok(
        !draft.toLowerCase().includes(word),
        `deterministic draft must not invent "${word}"`,
      );
    }
  }

  // Letter shape: addressee from the audience, closing, signature line.
  const parole = INTERVIEW_AUDIENCES.find((option) => option.value === "parole");
  assert.ok(draft.includes(parole.addressee));
  assert.ok(/sincerely|respectfully/i.test(draft));
});

test("draft works for every audience with distinct addressee lines", () => {
  for (const option of INTERVIEW_AUDIENCES) {
    const draft = buildDeterministicDraft({
      audience: option.value,
      whyHere: "I need this letter.",
      whatTheyKnow: "I am stable and accountable.",
    });
    assert.ok(draft.includes(option.addressee));
  }
  const addressees = INTERVIEW_AUDIENCES.map((option) =>
    buildDeterministicDraft({
      audience: option.value,
      whyHere: "a",
      whatTheyKnow: "b",
    }).split("\n")[0],
  );
  assert.equal(new Set(addressees).size, INTERVIEW_AUDIENCES.length);
});

test("buildDraftTitle names the audience and date", () => {
  const title = buildDraftTitle("judge");
  assert.ok(title.includes("Judge"));
  assert.ok(/\d{4}-\d{2}-\d{2}/.test(title));
});

test("LLM prompt carries the three answers and no-invention rules", () => {
  const prompt = buildInterviewPrompt({
    audience: "dcfs",
    whyHere: "Casework is reviewing placement.",
    whatTheyKnow: "I have completed parenting classes and attend weekly visits.",
  });
  assert.ok(prompt.includes("Casework is reviewing placement."));
  assert.ok(prompt.includes("I have completed parenting classes and attend weekly visits."));
  assert.ok(prompt.toLowerCase().includes("do not invent"));
  assert.ok(prompt.toLowerCase().includes("plainspoken"));
});

test("canUseLLMInterview reflects the OpenAI key without exposing it", () => {
  const hadKey = Boolean(process.env.OPENAI_API_KEY);
  try {
    if (hadKey) delete process.env.OPENAI_API_KEY;
    assert.equal(canUseLLMInterview(), false);
    process.env.OPENAI_API_KEY = "never-print-this";
    assert.equal(canUseLLMInterview(), true);
  } finally {
    if (hadKey) {
      process.env.OPENAI_API_KEY = "never-print-this";
    } else {
      delete process.env.OPENAI_API_KEY;
    }
  }
});