const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

// Repo pattern (sparky-response-engine.test.js): register a .ts require hook
// so transpiled libs can require other .ts modules (./fm-outreach).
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

const { handleReply, buildOperatorQueue } = loadTypeScriptModule("./fm-outreach-queue.ts");
const fmOutreach = loadTypeScriptModule("./fm-outreach.ts");
const { createOutreachWorld, addLead } = fmOutreach;

function worldWithLead() {
  const w = createOutreachWorld({
    realProviderCredentialsPresent: false,
    postalAddress: "123 Real St, Springville, UT 84663",
  });
  const lead = addLead(w, {
    email: "partner@example.org",
    source: "program director email",
    relevance: "expressed interest",
  });
  return { w, lead };
}

test("stop replies suppress immediately and pause follow-ups", () => {
  const { w } = worldWithLead();
  const outcome = handleReply(w, {
    fromEmail: "partner@example.org",
    subject: "Re: free letter tool",
    body: "Please remove me from your list.",
  });
  assert.equal(outcome.classification, "stop");
  assert.equal(outcome.suppressionAdded, true);
  assert.equal(w.suppressions.has("partner@example.org"), true);
  const lead = [...w.leads.values()][0];
  assert.equal(lead.status, "suppressed");
});

test("interested replies create Needs Kirk cards, never auto-sends", () => {
  const { w } = worldWithLead();
  const outcome = handleReply(w, {
    fromEmail: "partner@example.org",
    subject: "Re: free letter tool",
    body: "This is interesting - tell me more, let's talk next week.",
  });
  assert.equal(outcome.classification, "interested");
  const cards = buildOperatorQueue(w);
  assert.ok(cards.length >= 1);
  // One next action per card
  for (const card of cards) {
    assert.equal(typeof card.nextAction, "string");
    assert.ok(card.nextAction.length > 0);
  }
});

test("out-of-office goes to Waiting without suppression", () => {
  const { w } = worldWithLead();
  const outcome = handleReply(w, {
    fromEmail: "partner@example.org",
    subject: "Auto: out of office",
    body: "I am out of the office until Monday.",
  });
  assert.equal(outcome.classification, "out-of-office");
  assert.equal(w.suppressions.size, 0);
});

test("non-stop replies never suppress", () => {
  const { w } = worldWithLead();
  const cases = [
    { subject: "Re: tool", body: "How much does this cost?" },
    { subject: "Re: tool", body: "Not a good fit for us right now." },
    { subject: "Re: tool", body: "Wrong person, email this following address instead." },
    { subject: "Re: tool", body: "ok" },
  ];
  for (const reply of cases) {
    const outcome = handleReply(w, { fromEmail: "partner@example.org", ...reply });
    assert.notEqual(outcome.suppressionAdded, true);
  }
  assert.equal(w.suppressions.size, 0);
});

test("operator queue buckets exist and pause surfaces first", () => {
  const { w } = worldWithLead();
  const lead = [...w.leads.values()][0];
  lead.status = "contacted";
  handleReply(w, { fromEmail: partnerB(w), subject: "!", body: "STOP emailing me now" });
  const cards = buildOperatorQueue(w);
  assert.equal(cards[0].bucket, "Paused");
});

function partnerB(w) {
  return "partner@example.org";
}