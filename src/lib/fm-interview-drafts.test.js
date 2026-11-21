const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const {
  MAX_SAVED_INTERVIEW_DRAFTS,
  parseSavedInterviewDrafts,
  upsertSavedInterviewDraft,
  removeSavedInterviewDraft,
  buildSavedInterviewDraftId,
} = loadTypeScriptModule("./fm-interview-drafts.ts", __dirname);

function draft(overrides = {}) {
  return {
    id: "draft-1",
    title: "Parole letter draft",
    content: "To the Parole Board:\n\nMy reason for writing: steady work.",
    source: "deterministic",
    savedAt: "2026-11-04T12:00:00.000Z",
    ...overrides,
  };
}

test("parseSavedInterviewDrafts tolerates junk without throwing", () => {
  assert.deepEqual(parseSavedInterviewDrafts(null), []);
  assert.deepEqual(parseSavedInterviewDrafts(""), []);
  assert.deepEqual(parseSavedInterviewDrafts("{not json"), []);
  assert.deepEqual(parseSavedInterviewDrafts('{"id":"x"}'), []);
  assert.deepEqual(parseSavedInterviewDrafts("[null, 3, \"x\"]"), []);
});

test("parseSavedInterviewDrafts keeps valid entries and drops blanks", () => {
  const raw = JSON.stringify([
    draft(),
    { id: "blank", title: "x", content: "   ", savedAt: "2026-11-04T12:00:00.000Z" },
    { id: "no-date", title: "x", content: "body" },
  ]);
  const parsed = parseSavedInterviewDrafts(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "draft-1");
});

test("parseSavedInterviewDrafts drops duplicate ids and caps the list", () => {
  const many = Array.from({ length: MAX_SAVED_INTERVIEW_DRAFTS + 5 }, (_, index) =>
    draft({ id: `draft-${index}`, savedAt: `2026-11-04T12:00:0${index % 10}.000Z` }),
  );
  assert.equal(parseSavedInterviewDrafts(JSON.stringify(many)).length, MAX_SAVED_INTERVIEW_DRAFTS);

  const dupes = [draft(), draft()];
  assert.equal(parseSavedInterviewDrafts(JSON.stringify(dupes)).length, 1);
});

test("upsert replaces an explicit id in place", () => {
  const first = draft();
  const second = draft({ id: "draft-2", title: "Judge letter draft" });
  const { list } = upsertSavedInterviewDraft([first, second], draft({ content: "edited body" }));
  assert.equal(list.length, 2);
  assert.equal(list[0].content, "edited body");
  assert.equal(list[1].id, "draft-2");
});

test("upsert dedupes identical content instead of adding a copy", () => {
  const first = draft();
  const { list, draft: saved } = upsertSavedInterviewDraft([first], draft({ id: "new-id" }));
  assert.equal(list.length, 1);
  assert.equal(saved.id, "draft-1");
  assert.equal(list[0].id, "draft-1");
});

test("upsert prepends genuinely new drafts", () => {
  const first = draft();
  const fresh = draft({ id: "draft-2", content: "a different letter" });
  const { list } = upsertSavedInterviewDraft([first], fresh);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, "draft-2");
});

test("removeSavedInterviewDraft removes only the target id", () => {
  const list = [draft(), draft({ id: "draft-2", content: "other" })];
  const next = removeSavedInterviewDraft(list, "draft-1");
  assert.equal(next.length, 1);
  assert.equal(next[0].id, "draft-2");
});

test("buildSavedInterviewDraftId is prefixed and unique", () => {
  const a = buildSavedInterviewDraftId();
  const b = buildSavedInterviewDraftId();
  assert.ok(a.startsWith("fm-letter-"));
  assert.notEqual(a, b);
});
