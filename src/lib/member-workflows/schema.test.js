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

const schema = require("./schema.ts");

test("member profile: narrative path only needs a preferred name", () => {
  const result = schema.validateMemberProfile({
    path: "narrative",
    preferredName: "  Marcus   Lee ",
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.preferredName, "Marcus Lee");
  assert.equal(schema.isMemberProfileComplete(result.value), true);
});

test("member profile: job path requires location and at least one skill or interest", () => {
  const missing = schema.validateMemberProfile({
    path: "job",
    preferredName: "Marcus",
  });

  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((error) => /city, state, or service area/i.test(error)));
  assert.ok(missing.errors.some((error) => /skill or work interest/i.test(error)));

  const valid = schema.validateMemberProfile({
    path: "job",
    preferredName: "Marcus",
    city: "Salt Lake City",
    state: "UT",
    skills: "warehouse, forklift",
  });

  assert.equal(valid.ok, true);
  assert.deepEqual(valid.value.skills, ["warehouse", "forklift"]);
  assert.equal(schema.isMemberProfileComplete(valid.value), true);
});

test("member profile: undecided path is rejected with a clear message", () => {
  const result = schema.validateMemberProfile({
    path: "undecided",
    preferredName: "Marcus",
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => /starting path/i.test(error)));
});

test("member profile: invalid contact email is rejected, invalid phone is dropped", () => {
  const result = schema.validateMemberProfile({
    path: "narrative",
    preferredName: "Marcus",
    contactEmail: "not-an-email",
    contactPhone: "call me maybe",
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => /email/i.test(error)));

  const phoneOnly = schema.validateMemberProfile({
    path: "narrative",
    preferredName: "Marcus",
    contactPhone: "(801) 555-0123",
  });

  assert.equal(phoneOnly.ok, true);
  assert.equal(phoneOnly.value.contactPhone, "(801) 555-0123");
});

test("string lists: comma input is normalized, deduplicated case-insensitively, capped", () => {
  const list = schema.normalizeStringList("Forklift, forklift ,  Warehouse ,,");
  assert.deepEqual(list, ["Forklift", "Warehouse"]);

  const many = schema.normalizeStringList(
    Array.from({ length: 100 }, (_value, index) => `skill-${index}`),
  );
  assert.equal(many.length, schema.SPINGO_SCHEMA_LIMITS.listItems);
});

test("availability: unknown days and times are filtered out", () => {
  const availability = schema.normalizeAvailability({
    days: ["Monday", "Funday", "friday"],
    times: ["Mornings", "midnight snack"],
    notes: "  can start next week ",
  });

  assert.deepEqual(availability.days, ["monday", "friday"]);
  assert.deepEqual(availability.times, ["mornings"]);
  assert.equal(availability.notes, "can start next week");
});

test("employment interest: requires roles/skills and a location when submitting", () => {
  const empty = schema.validateEmploymentInterest({ submit: true });
  assert.equal(empty.ok, false);

  const noLocation = schema.validateEmploymentInterest({
    skills: ["customer service"],
    submit: true,
  });
  assert.equal(noLocation.ok, false);

  const valid = schema.validateEmploymentInterest({
    skills: ["customer service"],
    location: "Salt Lake City, UT",
    submit: true,
  });

  assert.equal(valid.ok, true);
  assert.equal(valid.value.submit, true);
  assert.ok(valid.warnings.some((warning) => /does not guarantee/i.test(warning)));
});

test("narrative draft: untrusted input is bounded, whitelisted, and defaulted", () => {
  const draft = schema.normalizeNarrativeDraftData({
    incidentSummary: "x".repeat(9000),
    proofItems: Array.from({ length: 50 }, (_value, index) => `proof ${index}`),
    preferredTone: "whiny",
    hackerField: "should be dropped",
    audienceNotes: 42,
  });

  assert.equal(draft.incidentSummary.length, schema.SPINGO_SCHEMA_LIMITS.longText);
  assert.equal(draft.proofItems.length, schema.SPINGO_SCHEMA_LIMITS.proofItems);
  assert.equal(draft.preferredTone, "professional-concise");
  assert.equal(draft.audienceNotes, "");
  assert.equal("hackerField" in draft, false);
});

test("narrative save: draftData required, title and type default safely", () => {
  const missing = schema.validateNarrativeSave({ title: "no data" });
  assert.equal(missing.ok, false);

  const saved = schema.validateNarrativeSave({
    draftData: { whatChanged: "I finished a welding certificate." },
    narrativeType: "not-a-type",
  });

  assert.equal(saved.ok, true);
  assert.equal(saved.value.narrativeType, "general");
  assert.equal(saved.value.title, "Untitled narrative");
  assert.equal(saved.value.reason, "autosave");
});

test("narrative actions: complete requires generated text, share does not", () => {
  assert.equal(schema.validateNarrativeAction({ action: "share" }).ok, true);
  assert.equal(schema.validateNarrativeAction({ action: "complete" }).ok, false);
  assert.equal(
    schema.validateNarrativeAction({ action: "complete", generatedText: "My narrative." }).ok,
    true,
  );
  assert.equal(schema.validateNarrativeAction({ action: "email-everyone" }).ok, false);
});

test("preferences: unsubscribing forces marketing flags off", () => {
  const result = schema.validateCommunicationPreferences({
    emailOptIn: true,
    campaignOptIn: true,
    employmentUpdates: true,
    unsubscribe: true,
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.emailOptIn, false);
  assert.equal(result.value.campaignOptIn, false);
  assert.equal(result.value.employmentUpdates, true);
});

test("consent event types are closed to the known set", () => {
  assert.equal(schema.isConsentEventType("marketing_email"), true);
  assert.equal(schema.isConsentEventType("made_up_event"), false);
});
