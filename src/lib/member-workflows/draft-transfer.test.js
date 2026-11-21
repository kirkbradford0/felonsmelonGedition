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

const transfer = require("./draft-transfer.ts");

const DRAFT = {
  incidentSummary: "I took the fall for my brother's deed.",
  offenseTimeframe: "2011-2014",
  ageThen: "22",
  ageNow: "37",
  lifeContextThen: "New father, no trade.",
  accountabilityStatement: "I owned it.",
  lessonsLearned: "Trust is built in drops.",
  turningPoint: "My daughter asked me why.",
  whatChanged: "I got sober and trained as a welder.",
  currentStability: "Steady job, six months.",
  supportSystem: "Sponsor + sister.",
  proofItems: ["Welding certificate", "Sobriety chip"],
  futureCommitment: "Keep the record clean.",
  preferredTone: "professional-concise",
  audienceNotes: "Housing application letter",
  exportNotes: "",
  inwardReflection: "",
};

function emptyDraft() {
  return {
    incidentSummary: "",
    offenseTimeframe: "",
    ageThen: "",
    ageNow: "",
    lifeContextThen: "",
    accountabilityStatement: "",
    lessonsLearned: "",
    turningPoint: "",
    whatChanged: "",
    currentStability: "",
    supportSystem: "",
    proofItems: [],
    futureCommitment: "",
    preferredTone: "professional-concise",
    audienceNotes: "",
    exportNotes: "",
    inwardReflection: "",
  };
}

function makePorts(overrides = {}) {
  const state = {
    marker: null,
    createCalls: 0,
    listCalls: 0,
    lastCreate: null,
  };
  const ports = {
    userId: "user-1",
    loadDraft: () => ({ ...DRAFT }),
    listNarratives: async () => {
      state.listCalls += 1;
      return { ok: true, count: 0 };
    },
    createNarrative: async (input) => {
      state.createCalls += 1;
      state.lastCreate = input;
      return { ok: true, id: "narrative-1" };
    },
    readMarker: () => state.marker,
    writeMarker: (marker) => {
      state.marker = marker;
    },
    ...overrides,
  };
  return { ports, state };
}

test("successful transfer: draft reaches the account, marker written after persistence", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts();

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "transferred");
  assert.equal(outcome.narrativeId, "narrative-1");
  assert.equal(state.createCalls, 1);
  assert.equal(state.marker.userId, "user-1");
  assert.equal(state.marker.narrativeId, "narrative-1");
  assert.equal(state.lastCreate.draftData.incidentSummary, DRAFT.incidentSummary);
  assert.equal(state.lastCreate.title.length > 0, true);
});

test("idempotent retry: second call after success does not create again", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts();

  const first = await transfer.runDraftTransfer(ports);
  const second = await transfer.runDraftTransfer(ports);

  assert.equal(first.status, "transferred");
  assert.equal(second.status, "skipped");
  assert.equal(second.reason, "already_transferred");
  assert.equal(state.createCalls, 1);
  assert.equal(state.listCalls, 1, "skip happens before any server list");
});

test("idempotent duplicate callback: concurrent calls share one in-flight promise", async () => {
  transfer.resetDraftTransferInFlight();
  let release;
  const gatePromise = new Promise((resolve) => {
    release = resolve;
  });
  const { ports, state } = makePorts({
    createNarrative: async (input) => {
      state.createCalls += 1;
      state.lastCreate = input;
      await gatePromise;
      return { ok: true, id: "narrative-1" };
    },
  });

  const p1 = transfer.runDraftTransfer(ports);
  const p2 = transfer.runDraftTransfer(ports);
  assert.equal(p1, p2, "same-user duplicate callback joins the same promise");

  release();
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.status, "transferred");
  assert.equal(r2.status, "transferred");
  assert.equal(state.createCalls, 1);
});

test("different user arriving mid-transfer is skipped, not merged", async () => {
  transfer.resetDraftTransferInFlight();
  let release;
  const gatePromise = new Promise((resolve) => {
    release = resolve;
  });
  const { ports } = makePorts({
    createNarrative: async () => {
      await gatePromise;
      return { ok: true, id: "narrative-1" };
    },
  });

  const p1 = transfer.runDraftTransfer(ports);
  const other = await transfer.runDraftTransfer({
    ...ports,
    userId: "user-2",
  });
  assert.equal(other.status, "skipped");
  assert.equal(other.reason, "in_progress");

  release();
  await p1;
});

test("cross-account guard: marker claimed by a different user blocks transfer", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts({
    userId: "user-2",
    readMarker: () => ({
      userId: "user-1",
      narrativeId: "narrative-9",
      transferredAt: "2026-10-22T00:00:00.000Z",
    }),
  });

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "skipped");
  assert.equal(outcome.reason, "claimed_by_other_account");
  assert.equal(state.createCalls, 0);
  assert.equal(state.marker, null, "marker state untouched");
});

test("cross-account guard: no userId (unauthenticated) never touches the server", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts({ userId: null });

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "skipped");
  assert.equal(outcome.reason, "no_user");
  assert.equal(state.createCalls, 0);
  assert.equal(state.listCalls, 0);
});

test("no overwrite: an account that already has narratives is left alone", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts({
    listNarratives: async () => {
      state.listCalls += 1;
      return { ok: true, count: 2 };
    },
  });

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "skipped");
  assert.equal(outcome.reason, "account_not_empty");
  assert.equal(state.createCalls, 0);
});

test("failed write with draft recovery: no marker, outcome recoverable, retry succeeds", async () => {
  transfer.resetDraftTransferInFlight();
  let failFirst = true;
  const draftSnapshot = { ...DRAFT };
  const { ports, state } = makePorts({
    loadDraft: () => ({ ...draftSnapshot }),
    listNarratives: async () => {
      state.listCalls += 1;
      return { ok: true, count: 0 };
    },
    createNarrative: async (input) => {
      state.createCalls += 1;
      if (failFirst) {
        failFirst = false;
        return { ok: false };
      }
      state.lastCreate = input;
      return { ok: true, id: "narrative-1" };
    },
  });

  const failed = await transfer.runDraftTransfer(ports);
  assert.equal(failed.status, "failed");
  assert.equal(failed.reason, "create_failed");
  assert.equal(failed.recoverable, true);
  assert.equal(state.marker, null, "no marker after failed persistence");
  assert.deepEqual(
    draftSnapshot,
    DRAFT,
    "local anonymous draft is untouched by a failed transfer",
  );

  const retried = await transfer.runDraftTransfer(ports);
  assert.equal(retried.status, "transferred");
  assert.equal(state.marker.narrativeId, "narrative-1");
});

test("failed list is recoverable and does not write a marker", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts({
    listNarratives: async () => ({ ok: false }),
  });

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "failed");
  assert.equal(outcome.reason, "list_failed");
  assert.equal(outcome.recoverable, true);
  assert.equal(state.createCalls, 0);
  assert.equal(state.marker, null);
});

test("empty draft skips without any server call", async () => {
  transfer.resetDraftTransferInFlight();
  const { ports, state } = makePorts({ loadDraft: () => emptyDraft() });

  const outcome = await transfer.runDraftTransfer(ports);

  assert.equal(outcome.status, "skipped");
  assert.equal(outcome.reason, "empty_draft");
  assert.equal(state.listCalls, 0);
  assert.equal(state.createCalls, 0);
});

test("marker parse tolerates corrupt storage instead of throwing", () => {
  assert.equal(transfer.parseMarker(undefined), null);
  assert.equal(transfer.parseMarker("junk"), null);
  assert.equal(transfer.parseMarker({ nope: true }), null);
  const ok = transfer.parseMarker({
    userId: "u",
    narrativeId: "n",
    transferredAt: "t",
  });
  assert.equal(ok.userId, "u");
});

test("draft emptiness ignores whitespace-only fields", () => {
  const whitespaceOnly = emptyDraft();
  whitespaceOnly.incidentSummary = "   \n  ";
  assert.equal(transfer.isEmptyDraft(whitespaceOnly), true);
  assert.equal(transfer.isEmptyDraft(DRAFT), false);
});

test("transfer title derives from the draft and stays bounded", () => {
  const title = transfer.deriveTransferTitle(DRAFT);
  assert.equal(title, "Housing application letter".split(/\s+/).slice(0, 8).join(" ").slice(0, 80));
  assert.equal(transfer.deriveTransferTitle(emptyDraft()), "My narrative");
});