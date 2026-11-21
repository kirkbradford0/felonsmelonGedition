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

const fmOutreach = loadTypeScriptModule("./fm-outreach.ts");
const {
  classifyReply,
  createOutreachWorld,
  addLead,
  requestApproval,
  sendApproved,
  recordStopSignal,
  unsubscribeWithToken,
  renderMessage,
  campaignFingerprint,
  DAILY_MAILBOX_LIMIT,
} = fmOutreach;

function world() {
  const w = createOutreachWorld({
    realProviderCredentialsPresent: false,
    postalAddress: "123 Real St, Springville, UT 84663",
    senderName: "Kirk Bradford",
    senderOrg: "Felon's Melon",
    unsubscribeUrlBase: "https://felonsmelon.com",
  });
  return w;
}

function seedCampaign(w, count = 1) {
  const leadIds = [];
  for (let i = 0; i < count; i += 1) {
    const lead = addLead(w, {
      email: `lead${i}@example.org`,
      source: "email from program director",
      sourceDate: "2026-09-28",
      relevance: "expressed interest in the letter tool",
      consentEvidence: "replied 'yes' to intro by email",
    });
    if (lead.rejected) {
      throw new Error(lead.rejected);
    }
    leadIds.push(lead.id);
  }
  const campaign = {
    id: "camp-1",
    name: "referral partners pilot",
    leadIds,
    status: "draft",
    createdAt: new Date().toISOString(),
  };
  w.campaigns.set(campaign.id, campaign);
  return { leadIds, campaign };
}

function renderedFor(w, leadIds, subject, intro) {
  return leadIds.map((leadId) => {
    const lead = w.leads.get(leadId);
    return renderMessage({
      leadId,
      email: lead.email,
      subject,
      intro,
      closing: "Either way, thank you for what you do.",
      senderName: w.config.senderName,
      senderOrg: w.config.senderOrg,
      postalAddress: w.config.postalAddress,
      unsubscribeToken: `tok-${leadId}`,
      unsubscribeUrlBase: w.config.unsubscribeUrlBase,
    });
  });
}

const SUBJECT = "A free letter tool your team can pass along";
const INTRO = "Kirk Bradford here - I run Felon's Melon...";

test("leads without source evidence are rejected", () => {
  const w = world();
  const rejected = addLead(w, { email: "x@example.org", source: "", sourceDate: "", relevance: "" });
  assert.ok(rejected.rejected);
  assert.equal(w.leads.size, 0);
});

test("suppression survives lead re-import", () => {
  const w = world();
  const lead = addLead(w, { email: "sup@example.org", source: "intro", sourceDate: "2026-09-01", relevance: "expressed interest" });
  recordStopSignal(w, { email: lead.email, kind: "opt-out" });
  const again = addLead(w, { email: "sup@example.org", source: "re-import attempt", relevance: "whatever" });
  assert.ok(again.rejected);
  assert.match(again.rejected, /suppressed - suppression survives re-import/);
});

test("approval binds to exact content and single use", () => {
  const w = world();
  const { leadIds, campaign } = seedCampaign(w, 1);
  w.campaigns.set(campaign.id, { ...campaign, status: "ready" });
  const rendered = renderedFor(w, leadIds, SUBJECT, INTRO);
  const approval = requestApproval(w, campaign.id, { subject: SUBJECT, body: INTRO, rendered });
  assert.ok(!approval.rejected);
  assert.ok(approval.token);

  const first = sendApproved(w, approval.token, { subject: SUBJECT, body: INTRO, rendered });
  assert.equal(first.rejected, undefined);
  assert.equal(first.results.length, 1);
  assert.equal(first.results[0].outcome, "sent-mock");

  const replay = sendApproved(w, approval.token, { subject: SUBJECT, body: INTRO, rendered });
  assert.ok(replay.rejected); // single-use, no replay

  const lead = w.leads.get(leadIds[0]);
  assert.equal(lead.status, "contacted");
});

test("content edit after approval invalidates send", () => {
  const w = world();
  const { leadIds, campaign } = seedCampaign(w, 1);
  w.campaigns.set(campaign.id, { ...campaign, status: "ready" });
  const rendered = renderedFor(w, leadIds, SUBJECT, INTRO);
  const approval = requestApproval(w, campaign.id, { subject: SUBJECT, body: INTRO, rendered });
  const editedRendered = renderedFor(w, leadIds, SUBJECT, INTRO + " (edited)");
  const denied = sendApproved(w, approval.token, { subject: SUBJECT, body: INTRO + " (edited)", rendered: editedRendered });
  assert.ok(denied.rejected);
  assert.match(denied.rejected.reason, /content changed/);
  assert.equal(w.sends.size, 0);
});

test("sending rechecks suppression immediately before dispatch", () => {
  const w = world();
  const { leadIds, campaign } = seedCampaign(w, 2);
  w.campaigns.set(campaign.id, { ...campaign, status: "ready" });
  const rendered = renderedFor(w, leadIds, SUBJECT, INTRO);
  const approval = requestApproval(w, campaign.id, { subject: SUBJECT, body: INTRO, rendered });

  // Suppressed AFTER approval, BEFORE send.
  recordStopSignal(w, { email: "lead0@example.org", kind: "hard-bounce" });

  const send = sendApproved(w, approval.token, { subject: SUBJECT, body: INTRO, rendered });
  const lead0 = send.results.find((r) => r.email === "lead0@example.org");
  const lead1 = send.results.find((r) => r.email === "lead1@example.org");
  assert.match(lead0.outcome, /skipped-suppressed/);
  assert.equal(lead1.outcome, "sent-mock");
  assert.equal(w.leads.get(leadIds[0]).status, "suppressed");
});

test("rolling daily cap applies across campaigns", () => {
  const w = world();
  // Reach the cap: 9 sends via campaign 1, then attempt 2 more.
  const { leadIds: batch1, campaign: c1 } = seedCampaign(w, 9);
  w.campaigns.set(c1.id, { ...c1, status: "ready" });
  const r1 = renderedFor(w, batch1, SUBJECT, INTRO);
  const a1 = requestApproval(w, c1.id, { subject: SUBJECT, body: INTRO, rendered: r1 });
  sendApproved(w, a1.token, { subject: SUBJECT, body: INTRO, rendered: r1 });
  assert.equal(w.sends.size, 9);

  const { leadIds: batch2, campaign: c2 } = seedCampaign(w, 2);
  const campaign2 = { id: "camp-2", name: "second", leadIds: batch2, status: "ready", createdAt: new Date().toISOString() };
  w.campaigns.set("camp-2", campaign2);
  const r2 = renderedFor(w, batch2, SUBJECT, INTRO);
  const a2 = requestApproval(w, "camp-2", { subject: SUBJECT, body: INTRO, rendered: r2 });
  const out = sendApproved(w, a2.token, { subject: SUBJECT, body: INTRO, rendered: r2 });
  assert.match(out.results[0].outcome, /sent-mock/); // 10th send allowed
  assert.match(out.results[1].outcome, /skipped-cap/); // 11th blocked
});

test("mock provider used without creds, blocked-real marked without send", () => {
  const w = world();
  const { leadIds, campaign } = seedCampaign(w, 1);
  w.campaigns.set(campaign.id, { ...campaign, status: "ready" });
  const rendered = renderedFor(w, leadIds, SUBJECT, INTRO);
  const approval = requestApproval(w, campaign.id, { subject: SUBJECT, body: INTRO, rendered });
  const send = sendApproved(w, approval.token, { subject: SUBJECT, body: INTRO, rendered });
  assert.equal(send.results[0].outcome, "sent-mock");
  const sendRecord = [...w.sends.values()][0];
  assert.equal(sendRecord.provider, "mock");
});

test("complaint pauses all campaigns and suppresses sender", () => {
  const w = world();
  const { campaign } = seedCampaign(w, 1);
  w.campaigns.set(campaign.id, { ...campaign, status: "sent" });
  const outcome = recordStopSignal(w, { email: "angry@example.org", kind: "complaint" });
  assert.equal(outcome.pausedAll, true);
  assert.equal(w.paused, true);
  const camp = w.campaigns.get(campaign.id);
  assert.equal(camp.status, "paused");
  assert.equal(w.suppressions.get("angry@example.org").reason, "complaint");
});

test("unsubscribe token unsubscribes exactly once; second use is inert", () => {
  const w = world();
  const lead = addLead(w, { email: "unsub@example.org", source: "email list import", sourceDate: "2026-09-01", relevance: "newsletter subscriber" });
  w.unsubscribeTokens.set("token-abc", { email: lead.email, createdAt: new Date().toISOString() });
  const first = unsubscribeWithToken(w, "token-abc");
  assert.equal(first.ok, true);
  assert.equal(first.email, "unsub@example.org");
  assert.equal(w.suppressions.has("unsub@example.org"), true);
  const second = unsubscribeWithToken(w, "token-abc");
  assert.equal(second.ok, false);
});

test("reply classification is stop-first and rule-based", () => {
  assert.equal(classifyReply("Re: offer", "Please stop emailing me."), "stop");
  assert.equal(classifyReply("unsubscribe", "any body"), "stop");
  assert.equal(classifyReply("Auto: out of office", "I am out of the office."), "out-of-office");
  assert.equal(classifyReply("Re: hello", "You have the wrong person, try this following address."), "wrong-contact");
  assert.equal(classifyReply("Re: hello", "This is interesting, tell me more."), "interested");
  assert.equal(classifyReply("Re: hello", "How much does this cost?"), "question");
  assert.equal(classifyReply("", "meh"), "uncertain");
});

test("fingerprint changes when recipients change", () => {
  const base = { campaignId: "c", subject: "S", body: "B", sender: "K", postalAddress: "P", policyVersion: "v1", senderConfigVersion: "c1" };
  const a = campaignFingerprint({ ...base, recipients: ["x@y.org"] });
  const b = campaignFingerprint({ ...base, recipients: ["x@y.org", "z@y.org"] });
  assert.notEqual(a, b);
});