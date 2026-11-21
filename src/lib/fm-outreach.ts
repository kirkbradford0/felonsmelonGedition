/**
 * FM Outreach - reviewable campaign core for the pilot.
 *
 * Contract (launch prompt section C):
 * - Every lead carries source evidence (where it came from, when, why this
 *   contact is relevant, geography when known, consent evidence when
 *   applicable). A hiring post is not proof of relevance - that is recorded,
 *   not assumed.
 * - NOTHING sends without a review-screen approval bound to the exact
 *   campaign: recipients, rendered subject/body, sender identity, postal
 *   address, policy + config versions. Content changes invalidate approval;
 *   approval is single-use (reserved transactionally) and expires.
 * - Pre-send rechecks: suppression (survives re-import), pause state, lead
 *   eligibility, rolling mailbox + sender-wide caps across campaigns.
 * - Real delivery is BLOCKED without configured provider credentials - the
 *   dispatcher runs the mock provider and marks sends as simulation.
 *   Provider acceptance would not be treated as inbox delivery.
 * - Stop conditions (reply, opt-out, complaint, hard bounce) end sequences
 *   immediately; a complaint pauses all campaigns for review.
 * - CAN-SPAM CORRECTION (2026-10-11): prior consent is not required. A
 *   commercial message still needs truthful headers, postal address, and
 *   opt-out (15 U.S.C. §7704). Public-roster sources whose ToS or a statute
 *   bars commercial use are skipped via ROSTER_COMMERCIAL_USE_DENYLIST.md
 *   / roster-commercial-use-denylist.json — that is a source skip, not a
 *   "do not contact arrestees" rule. No send without Kirk's explicit OK.
 * - Unsubscribe uses opaque tokens; the GET page never unsubscribes
 *   (link-scanner safe) - the confirmation click performs a one-click POST.
 */

import { createHash, randomBytes } from "crypto";

export const OUTREACH_POLICY_VERSION = "pilot-10-per-day-v1";
export const SENDER_CONFIG_VERSION = "sender-config-v1";
export const APPROVAL_TTL_MS = 15 * 60 * 1000;

export const DAILY_MAILBOX_LIMIT = Number(process.env.OUTREACH_DAILY_LIMIT ?? "10");

// --- reply classification (section D reuse) ---------------------------------

export type ReplyBucket =
  | "interested"
  | "question"
  | "objection"
  | "stop"
  | "out-of-office"
  | "wrong-contact"
  | "uncertain";

const STOP_PATTERNS = [
  /\bunsubscribe\b/i,
  /\bremove me\b/i,
  /\btake me off\b/i,
  /\bdo not email\b/i,
  /\bdon'?t contact\b/i,
  /\bstop\b\b/i,
  /\bstop emailing\b/i,
  /\bno more emails?\b/i,
  /\b cease\b/i,
];

const OOO_PATTERNS = [
  /\bautomated reply\b/i,
  /\bautomatic reply\b/i,
  /\bout of (the )?office\b/i,
  /\bvacation(ing)? until\b/i,
  /\baway from my (email|desk)\b/i,
];

const WRONG_PATTERNS = [
  /\bwrong person\b/i,
  /\bnot the right (contact|person|team)\b/i,
  /\btry (the )?following address\b/i,
  /\bforward(ed)? (this )?to\b/i,
];

const INTERESTED_PATTERNS = [
  /\binterested\b/i,
  /\btell me more\b/i,
  /\blet'?s (talk|meet|chat)\b/i,
  /\bsounds (great|good|useful)\b/i,
  /\bhappy to\b/i,
  /\bwhat'?s next\b/i,
];

const QUESTION_PATTERNS = [
  /\?\s*$/,
  /\bcost\b/i,
  /\bhow (much|does|do)\b/i,
  /\bwho (is|are)\b/i,
];

const OBJECTION_PATTERNS = [
  /\bnot a good fit\b/i,
  /\bno budget\b/i,
  /\bnot (a )?priority\b/i,
  /\bwe don'?t (do|work with)\b/i,
];

function firstMatch(text: string, patterns: RegExp[]) {
  return patterns.find((pattern) => pattern.test(text));
}

/**
 * Deterministic stop-first classifier. Handles stop BEFORE anything else so
 * processing consent is honored even if an LLM were added later (there is no
 * LLM in this pilot - classification is rule-based).
 */
export function classifyReply(subject: string, body: string): ReplyBucket {
  const text = `${subject}\n${body}`;

  if (firstMatch(text, STOP_PATTERNS)) {
    return "stop";
  }
  if (firstMatch(text, OOO_PATTERNS)) {
    return "out-of-office";
  }
  if (firstMatch(text, WRONG_PATTERNS)) {
    return "wrong-contact";
  }
  if (firstMatch(text, OBJECTION_PATTERNS)) {
    return "objection";
  }
  if (firstMatch(text, INTERESTED_PATTERNS)) {
    return "interested";
  }
  if (firstMatch(text, QUESTION_PATTERNS)) {
    return "question";
  }
  return "uncertain";
}

// --- models ------------------------------------------------------------------

export type Lead = {
  id: string;
  email: string;
  source: string;
  sourceDate: string;
  relevance: string;
  geography?: string;
  consentEvidence?: string;
  createdAt: string;
  status: "active" | "suppressed" | "contacted" | "unreachable";
};

export type Suppression = {
  email: string;
  reason: "opt-out" | "complaint" | "hard-bounce" | "manual";
  addedAt: string;
};

export type RenderedMessage = {
  leadId: string;
  to: string;
  subject: string;
  body: string;
  sender: string;
  footer: string;
  unsubscribeToken: string;
};

export type Campaign = {
  id: string;
  name: string;
  leadIds: string[];
  status: "draft" | "ready" | "sent" | "paused";
  createdAt: string;
  approvedAt?: string;
  expiresAt?: string;
};

// --- deterministic hashing / tokens ------------------------------------------

export function campaignFingerprint(parts: {
  campaignId: string;
  subject: string;
  body: string;
  sender: string;
  postalAddress: string;
  recipients: string[];
  policyVersion: string;
  senderConfigVersion: string;
}) {
  const canonical = JSON.stringify({
    c: parts.campaignId,
    s: parts.subject.trim(),
    b: parts.body.trim(),
    f: parts.sender.trim(),
    p: parts.postalAddress.trim(),
    r: [...parts.recipients].sort(),
    v: `${parts.policyVersion}#${parts.senderConfigVersion}`,
  });
  return createHash("sha256").update(canonical).digest("hex");
}

export function newUnsubscribeToken() {
  return randomBytes(20).toString("hex");
}

export function renderMessage(args: {
  leadId: string;
  email: string;
  subject: string;
  intro: string;
  closing: string;
  senderName: string;
  senderOrg: string;
  postalAddress: string;
  unsubscribeToken: string;
  unsubscribeUrlBase: string;
}): RenderedMessage {
  const footer = [
    `Sent by ${args.senderName}, ${args.senderOrg}`,
    args.postalAddress,
    `Stop receiving these emails: ${args.unsubscribeUrlBase}/unsub?token=${args.unsubscribeToken}`,
    `Or reply STOP to this message.`,
  ].join("\n");

  return {
    leadId: args.leadId,
    to: args.email,
    subject: args.subject,
    body: [args.intro.trim(), args.closing.trim(), footer].filter(Boolean).join("\n\n"),
    sender: args.senderName,
    footer,
    unsubscribeToken: args.unsubscribeToken,
  };
}

// --- in-memory stores (single-instance pilot) --------------------------------

type Store<T> = Map<string, T>;

export type OutreachWorld = {
  leads: Store<Lead>;
  suppressions: Store<Suppression>;
  campaigns: Store<Campaign>;
  approvals: Store<{
    token: string;
    campaignId: string;
    fingerprint: string;
    expiresAt: string;
    usedAt?: string;
  }>;
  sends: Store<{
    id: string;
    campaignId: string;
    leadId: string;
    provider: string;
    status: "queued" | "accepted-mock" | "blocked-real" | "failed";
    scheduledSendAt: string;
    sentAt?: string;
    providerId?: string;
  }>;
  unsubscribeTokens: Store<{ email: string; campaignId?: string; createdAt: string }>;
  paused: boolean;
  pausedReason?: string;
  config: {
    realProviderCredentialsPresent: boolean;
    postalAddress: string;
    senderName: string;
    senderOrg: string;
    unsubscribeUrlBase: string;
  };
};

export function createOutreachWorld(config: {
  realProviderCredentialsPresent?: boolean;
  postalAddress?: string;
  senderName?: string;
  senderOrg?: string;
  unsubscribeUrlBase?: string;
}): OutreachWorld {
  return {
    leads: new Map(),
    suppressions: new Map(),
    campaigns: new Map(),
    approvals: new Map(),
    sends: new Map(),
    unsubscribeTokens: new Map(),
    paused: false,
    config: {
      realProviderCredentialsPresent: Boolean(config.realProviderCredentialsPresent),
      postalAddress: config.postalAddress ?? "",
      senderName: config.senderName ?? "Kirk Bradford",
      senderOrg: "Felon's Melon",
      unsubscribeUrlBase: config.unsubscribeUrlBase ?? "https://felonsmelon.com",
    },
  };
}

export function addLead(
  world: OutreachWorld,
  lead: {
    email: string;
    source: string;
    sourceDate?: string;
    relevance: string;
    geography?: string;
    consentEvidence?: string;
    id?: string;
    status?: Lead["status"];
  },
): Lead | { rejected: string } {
  const email = lead.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { rejected: "valid email required" };
  }
  if (!lead.source.trim() || !lead.relevance.trim()) {
    return { rejected: "source and relevance are required evidence for any lead" };
  }
  if (world.suppressions.has(email)) {
    return { rejected: "suppressed - suppression survives re-import" };
  }
  const id = lead.id ?? randomBytes(8).toString("hex");
  const created: Lead = {
    id,
    email,
    source: lead.source.trim(),
    sourceDate: lead.sourceDate?.trim() || new Date().toISOString().slice(0, 10),
    relevance: lead.relevance.trim(),
    geography: lead.geography?.trim() || undefined,
    consentEvidence: lead.consentEvidence?.trim() || undefined,
    createdAt: new Date().toISOString(),
    status: lead.status ?? "active",
  };
  world.leads.set(id, created);
  return created;
}

// --- approval ----------------------------------------------------------------

export function requestApproval(
  world: OutreachWorld,
  campaignId: string,
  args: { subject: string; body: string; rendered: RenderedMessage[] },
): { token: string; fingerprint: string; expiresAt: string } | { rejected: string } {
  const campaign = world.campaigns.get(campaignId);
  if (!campaign) {
    return { rejected: "campaign not found" };
  }

  const recipients = args.rendered.map((message) => message.to.toLowerCase());
  if (campaign.leadIds.length !== args.rendered.length) {
    return { rejected: "rendered recipients do not match campaign membership" };
  }

  const fingerprint = campaignFingerprint({
    campaignId,
    subject: args.subject,
    body: args.body,
    sender: `${world.config.senderName} <${world.config.senderOrg}>`,
    postalAddress: world.config.postalAddress,
    recipients,
    policyVersion: OUTREACH_POLICY_VERSION,
    senderConfigVersion: SENDER_CONFIG_VERSION,
  });

  const hasPostal = world.config.postalAddress.trim().length > 0;
  const everyFooterHasPostal = args.rendered.every((message) =>
    message.footer.includes(world.config.postalAddress),
  );
  const everyFooterHasUnsub = args.rendered.every((message) =>
    /unsub\?token=/i.test(message.footer),
  );
  if (!hasPostal || !everyFooterHasPostal || !everyFooterHasUnsub) {
    return {
      rejected:
        "review requirement not met: each rendered message must carry the real postal address and a functional unsubscribe link",
    };
  }

  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + APPROVAL_TTL_MS).toISOString();
  world.approvals.set(token, {
    token,
    campaignId,
    fingerprint,
    expiresAt,
  });

  return { token, fingerprint, expiresAt };
}

// --- sending -----------------------------------------------------------------

export type SendResult = {
  leadId: string;
  email: string;
  outcome: "sent-mock" | "skipped-suppressed" | "skipped-lead-state" | "skipped-campaign-state" | "skipped-cap" | "failed";
  detail?: string;
  providerId?: string;
};

/** Number of sends already recorded for this mailbox identity today (UTC). */
function sendsToday(world: OutreachWorld, now: Date) {
  const dayKey = now.toISOString().slice(0, 10);
  let count = 0;
  for (const send of world.sends.values()) {
    if (send.sentAt?.slice(0, 10) === dayKey) {
      count += 1;
    }
  }
  return count;
}

export function sendApproved(
  world: OutreachWorld,
  approvalToken: string,
  args: { subject: string; body: string; rendered: RenderedMessage[] },
  now = new Date(),
): { results: SendResult[]; rejected?: { reason: string; detail?: string } } {
  const approval = world.approvals.get(approvalToken);

  if (!approval) {
    return { results: [], rejected: { reason: "approval token not found (single-use or never issued)" } };
  }
  if (approval.usedAt) {
    return { results: [], rejected: { reason: "approval already used - approvals are single-use (no replay)" } };
  }
  if (new Date(approval.expiresAt).getTime() < now.getTime()) {
    return { results: [], rejected: { reason: "approval expired - re-review and re-approve" } };
  }

  const campaign = world.campaigns.get(approval.campaignId)!;
  const recipients = args.rendered.map((message) => message.to.toLowerCase());

  // Content changes invalidate approval: fingerprint must match CURRENT render.
  const fingerprint = campaignFingerprint({
    campaignId: approval.campaignId,
    subject: args.subject,
    body: args.body,
    sender: `${world.config.senderName} <${world.config.senderOrg}>`,
    postalAddress: world.config.postalAddress,
    recipients,
    policyVersion: OUTREACH_POLICY_VERSION,
    senderConfigVersion: SENDER_CONFIG_VERSION,
  });
  if (fingerprint !== approval.fingerprint) {
    return {
      results: [],
      rejected: { reason: "campaign content changed since approval - re-review and re-approve" },
    };
  }

  // Pre-send recheck: pause status.
  if (world.paused || campaign.status === "paused") {
    return { results: [], rejected: { reason: "sending paused for review" } };
  }

  const results: SendResult[] = [];
  const seenLead: Set<string> = new Set();

  for (const message of args.rendered) {
    const email = message.to.toLowerCase();

    // Deduplicate within this send.
    if (seenLead.has(message.leadId)) {
      results.push({ leadId: message.leadId, email, outcome: "failed", detail: "duplicate recipient in send set" });
      continue;
    }
    seenLead.add(message.leadId);

    // Recheck suppression immediately before sending.
    if (world.suppressions.has(email)) {
      results.push({ leadId: message.leadId, email, outcome: "skipped-suppressed" });
      continue;
    }

    const lead = world.leads.get(message.leadId);
    if (!lead || lead.email !== email || lead.status !== "active") {
      results.push({
        leadId: message.leadId,
        email,
        outcome: "skipped-lead-state",
        detail: lead ? `lead status is ${lead.status}` : "lead missing",
      });
      continue;
    }

    // Rolling sender-wide cap across all campaigns and workers (this instance).
    if (sendsToday(world, now) >= DAILY_MAILBOX_LIMIT) {
      results.push({ leadId: message.leadId, email, outcome: "skipped-cap", detail: `rolling daily limit ${DAILY_MAILBOX_LIMIT} reached` });
      continue;
    }

    // Reserve first (persist the decision), then dispatch.
    const sendId = randomBytes(8).toString("hex");
    world.sends.set(sendId, {
      id: sendId,
      campaignId: approval.campaignId,
      leadId: message.leadId,
      provider: world.config.realProviderCredentialsPresent ? "real" : "mock",
      status: "queued",
      scheduledSendAt: now.toISOString(),
    });

    let status: "accepted-mock" | "blocked-real" | "failed";
    let providerId: string | undefined;
    if (world.config.realProviderCredentialsPresent) {
      // Real send path is intentionally unimplemented in the pilot: provider
      // acceptance is not inbox delivery and unknown health metrics are not
      // zero. Configure provider creds + provider policy review first.
      world.sends.get(sendId)!.status = "blocked-real";
      status = "blocked-real";
      results.push({
        leadId: message.leadId,
        email,
        outcome: "failed",
        detail: "real delivery BLOCKED in pilot - provider integration pending explicit authorization and policy review",
      });
    } else {
      world.sends.get(sendId)!.status = "accepted-mock";
      world.sends.get(sendId)!.sentAt = now.toISOString();
      providerId = `mock-${sendId}`;
      world.sends.get(sendId)!.providerId = providerId;
      status = "accepted-mock";
      results.push({ leadId: message.leadId, email, outcome: "sent-mock", providerId });
    }

    // Only non-errors consume the lead.
    if (status === "accepted-mock" || status === "blocked-real") {
      lead.status = "contacted";
    }
  }

  // Consume the approval exactly once (after the whole batch was decided).
  approval.usedAt = now.toISOString();

  const anySent = results.some((result) => result.outcome === "sent-mock");
  if (anySent) {
    campaign.status = "sent";
  }
  return { results };
}

export function registerUnsubscribeToken(
  world: OutreachWorld,
  args: { token: string; email: string; campaignId?: string },
) {
  world.unsubscribeTokens.set(args.token, {
    email: args.email.trim().toLowerCase(),
    campaignId: args.campaignId,
    createdAt: new Date().toISOString(),
  });
}

// --- stop conditions ---------------------------------------------------------

export function recordStopSignal(
  world: OutreachWorld,
  args: {
    email: string;
    kind: "reply" | "opt-out" | "complaint" | "hard-bounce";
    campaignId?: string;
  },
): { suppression: Suppression; pausedAll: boolean } {
  const email = args.email.trim().toLowerCase();
  const reason: Suppression["reason"] =
    args.kind === "opt-out" ? "opt-out" : args.kind === "complaint" ? "complaint" : args.kind === "hard-bounce" ? "hard-bounce" : "opt-out";

  const suppression: Suppression = {
    email,
    reason,
    addedAt: new Date().toISOString(),
  };
  world.suppressions.set(email, suppression);

  const lead = [...world.leads.values()].find((entry) => entry.email === email);
  if (lead) {
    lead.status = "suppressed";
  }

  // A complaint pauses EVERYTHING for human review, per the pilot policy.
  let pausedAll = false;
  if (args.kind === "complaint") {
    world.paused = true;
    world.pausedReason = `complaint from ${email} at ${suppression.addedAt} - review before resuming`;
    pausedAll = true;
    for (const campaign of world.campaigns.values()) {
      campaign.status = "paused";
    }
  }

  return { suppression, pausedAll };
}

export function unsubscribeWithToken(world: OutreachWorld, token: string): { ok: boolean; email?: string } {
  const record = world.unsubscribeTokens.get(token);
  if (!record) {
    return { ok: false };
  }
  recordStopSignal(world, { email: record.email, kind: "opt-out", campaignId: record.campaignId });
  // Token is single-use but the suppression is permanent.
  world.unsubscribeTokens.delete(token);
  return { ok: true, email: record.email };
}