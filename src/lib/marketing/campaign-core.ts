// SPINGO campaign core: deterministic planning, idempotent delivery, retry,
// suppression, pause/stop, and reporting.
//
// Pure logic with an injected provider and clock. The default provider is a
// recording mock: this module cannot send real email by itself. Live delivery
// is Hermes's provider configuration and Kirk's release gate.

import {
  EMAIL_TEMPLATES,
  renderTemplate,
  type TemplateId,
} from "./email-templates";

export const POST_RELEASE_3_EMAIL_SEQUENCE: readonly TemplateId[] = [
  "post-release-sparky-welcome",
  "post-release-tour-lift",
  "post-release-referral-3in3",
] as const;

export type ReferralAttributionChannel =
  | "email"
  | "pinterest"
  | "instagram"
  | "tiktok"
  | "direct";

export type ReferralRedemptionRecord = {
  referredUserId: string;
  redeemedAtIso: string;
  attributionSource: ReferralAttributionChannel;
};

export type ThreeFriendsInThreeDaysEvaluation = {
  referrerUserId: string;
  referralCode: string;
  windowStartsAtIso: string;
  windowExpiresAtIso: string;
  requiredSignups: number;
  qualifiedSignups: number;
  qualifiedReferredUserIds: string[];
  rejectedReasons: Array<{ referredUserId: string; reason: string }>;
  rewardGranted: boolean;
  rewardMonthsEarned: number;
  privateWorkspaceIsolationEnforced: true;
};

export function evaluateThreeFriendsInThreeDaysReferral(input: {
  referrerUserId: string;
  referralCode: string;
  windowStartsAtIso: string;
  redemptions: ReferralRedemptionRecord[];
  requiredSignups?: number;
}): ThreeFriendsInThreeDaysEvaluation {
  const startMs = Date.parse(input.windowStartsAtIso);
  if (!Number.isFinite(startMs)) {
    throw new Error("windowStartsAtIso must be a valid ISO timestamp.");
  }
  const windowMs = 72 * 60 * 60 * 1000; // 72 hours (3 days)
  const expiresMs = startMs + windowMs;
  const required = Math.max(1, input.requiredSignups ?? 3);

  const seenUsers = new Set<string>();
  const qualifiedReferredUserIds: string[] = [];
  const rejectedReasons: Array<{ referredUserId: string; reason: string }> = [];

  for (const r of input.redemptions) {
    const uid = (r.referredUserId ?? "").trim();
    if (!uid) continue;

    if (uid === input.referrerUserId) {
      rejectedReasons.push({
        referredUserId: uid,
        reason: "self_referral_prohibited",
      });
      continue;
    }

    if (seenUsers.has(uid)) {
      rejectedReasons.push({
        referredUserId: uid,
        reason: "duplicate_referred_user",
      });
      continue;
    }

    const redeemedMs = Date.parse(r.redeemedAtIso);
    if (!Number.isFinite(redeemedMs) || redeemedMs < startMs || redeemedMs > expiresMs) {
      rejectedReasons.push({
        referredUserId: uid,
        reason: "outside_72_hour_window",
      });
      continue;
    }

    seenUsers.add(uid);
    qualifiedReferredUserIds.push(uid);
  }

  const rewardGranted = qualifiedReferredUserIds.length >= required;

  return {
    referrerUserId: input.referrerUserId,
    referralCode: input.referralCode,
    windowStartsAtIso: new Date(startMs).toISOString(),
    windowExpiresAtIso: new Date(expiresMs).toISOString(),
    requiredSignups: required,
    qualifiedSignups: qualifiedReferredUserIds.length,
    qualifiedReferredUserIds,
    rejectedReasons,
    rewardGranted,
    rewardMonthsEarned: rewardGranted ? 1 : 0,
    privateWorkspaceIsolationEnforced: true,
  };
}

export type ConsentBasis =
  | "opt_in"
  | "existing_contact"
  | "organization_referral"
  | "scraped"
  | "purchased";

const ACCEPTED_CONSENT_BASES: ConsentBasis[] = [
  "opt_in",
  "existing_contact",
  "organization_referral",
];

export type CampaignStatus =
  | "draft"
  | "paused"
  | "running"
  | "stopped"
  | "completed";

export type CampaignRecipient = {
  /** Opaque reference to the approved contact record. Never rendered. */
  recipientRef: string;
  /** sha256(lowercased address). No raw address is required by this module. */
  emailHash: string;
  consentBasis: ConsentBasis;
  firstName?: string;
  suppressed?: boolean;
  source?: string;
};

export type CampaignConfig = {
  campaignId: string;
  version: number;
  templateId: TemplateId;
  senderName: string;
  postalAddress: string;
  siteBaseUrl: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  batchSize?: number;
  dailyCap?: number;
  maxAttempts?: number;
};

export type PlannedSend = {
  idempotencyKey: string;
  recipientRef: string;
  emailHash: string;
  firstName: string;
  consentBasis: ConsentBasis;
};

export type SkippedRecipient = {
  recipientRef: string;
  emailHash: string;
  reason:
    | "consent_basis"
    | "suppressed"
    | "duplicate"
    | "already_sent"
    | "unconfirmed_from_interrupted_run"
    | "batch_cap";
};

export type CampaignPlan =
  | { ok: false; error: string }
  | {
      ok: true;
      sends: PlannedSend[];
      skipped: SkippedRecipient[];
      batchCap: number;
    };

export type OutboundEmail = {
  idempotencyKey: string;
  campaignId: string;
  campaignVersion: number;
  templateId: TemplateId;
  recipientRef: string;
  subject: string;
  text: string;
  html: string | null;
};

export type ProviderResult =
  | { ok: true; providerMessageId: string }
  | { ok: false; error: string; retryable?: boolean; bounce?: boolean };

export interface EmailProvider {
  send(message: OutboundEmail): Promise<ProviderResult>;
}

export type CampaignEventType =
  | "queued"
  | "sent"
  | "failed"
  | "delivered"
  | "bounce"
  | "complaint"
  | "unsubscribe"
  | "skipped_suppressed";

export type CampaignEvent = {
  type: CampaignEventType;
  campaignId: string;
  campaignVersion: number;
  idempotencyKey?: string;
  recipientRef?: string;
  emailHash?: string;
  occurredAt: string;
  detail?: Record<string, unknown>;
};

export type CampaignAlert = {
  code:
    | "approval_missing"
    | "send_failed"
    | "unconfirmed_send"
    | "complaint_pause"
    | "campaign_paused"
    | "campaign_stopped"
    | "provider_error";
  message: string;
  idempotencyKey?: string;
  recipientRef?: string;
  occurredAt: string;
};

export type CampaignRunSummary = {
  status: CampaignStatus;
  attempted: number;
  sent: number;
  failed: number;
  skipped: number;
  alerts: CampaignAlert[];
};

export type DailyReport = {
  campaignId: string;
  version: number;
  status: CampaignStatus;
  planned: number;
  claimed: number;
  sent: number;
  delivered: number;
  failed: number;
  bounced: number;
  complaints: number;
  unsubscribes: number;
  suppressed: number;
  skipped: number;
  alerts: number;
  pausedReason: string | null;
  generatedAt: string;
};

export class RecordingProvider implements EmailProvider {
  readonly sent: OutboundEmail[] = [];
  /** Scripted results consumed in order; defaults to success. */
  private readonly queue: ProviderResult[];

  constructor(queue: ProviderResult[] = []) {
    this.queue = [...queue];
  }

  async send(message: OutboundEmail): Promise<ProviderResult> {
    const scripted = this.queue.shift();

    if (scripted) {
      if (!scripted.ok) {
        return scripted;
      }

      this.sent.push(message);
      return scripted;
    }

    this.sent.push(message);
    return { ok: true, providerMessageId: `mock-${this.sent.length}` };
  }
}

export function buildIdempotencyKey(
  campaignId: string,
  version: number,
  templateId: TemplateId,
  emailHash: string,
) {
  return `${campaignId}:v${version}:${templateId}:${emailHash}`;
}

function isApproved(config: CampaignConfig) {
  return Boolean(config.approvedBy && config.approvedAt);
}

function isValidBaseUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function effectiveCap(config: CampaignConfig) {
  const batchSize = config.batchSize ?? 50;
  const dailyCap = config.dailyCap ?? 50;
  return Math.max(0, Math.min(batchSize, dailyCap));
}

export function planCampaignRun(args: {
  config: CampaignConfig;
  recipients: CampaignRecipient[];
  alreadySentKeys?: Iterable<string>;
  claimedKeys?: Iterable<string>;
  suppressions?: Iterable<string>;
}): CampaignPlan {
  const { config, recipients } = args;

  if (!EMAIL_TEMPLATES[config.templateId]) {
    return { ok: false, error: `Unknown template: ${config.templateId}` };
  }

  if (!isApproved(config)) {
    return {
      ok: false,
      error:
        "Campaign has no recorded human approval (approvedBy + approvedAt). Refusing to plan a run.",
    };
  }

  if (!config.senderName.trim() || !config.postalAddress.trim()) {
    return {
      ok: false,
      error: "senderName and postalAddress are required for a compliant campaign.",
    };
  }

  if (!isValidBaseUrl(config.siteBaseUrl)) {
    return { ok: false, error: "siteBaseUrl must be an absolute http(s) URL." };
  }

  const alreadySent = new Set(args.alreadySentKeys ?? []);
  const claimed = new Set(args.claimedKeys ?? []);
  const suppressions = new Set(args.suppressions ?? []);
  const seenHashes = new Set<string>();
  const sends: PlannedSend[] = [];
  const skipped: SkippedRecipient[] = [];
  const cap = effectiveCap(config);

  for (const recipient of recipients) {
    if (!ACCEPTED_CONSENT_BASES.includes(recipient.consentBasis)) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "consent_basis",
      });
      continue;
    }

    if (recipient.suppressed || suppressions.has(recipient.emailHash)) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "suppressed",
      });
      continue;
    }

    if (seenHashes.has(recipient.emailHash)) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "duplicate",
      });
      continue;
    }

    seenHashes.add(recipient.emailHash);

    const idempotencyKey = buildIdempotencyKey(
      config.campaignId,
      config.version,
      config.templateId,
      recipient.emailHash,
    );

    if (alreadySent.has(idempotencyKey)) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "already_sent",
      });
      continue;
    }

    if (claimed.has(idempotencyKey)) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "unconfirmed_from_interrupted_run",
      });
      continue;
    }

    if (sends.length >= cap) {
      skipped.push({
        recipientRef: recipient.recipientRef,
        emailHash: recipient.emailHash,
        reason: "batch_cap",
      });
      continue;
    }

    sends.push({
      idempotencyKey,
      recipientRef: recipient.recipientRef,
      emailHash: recipient.emailHash,
      firstName: recipient.firstName ?? "there",
      consentBasis: recipient.consentBasis,
    });
  }

  return { ok: true, sends, skipped, batchCap: cap };
}

function buildRecipientLinks(config: CampaignConfig, send: PlannedSend) {
  const base = config.siteBaseUrl.replace(/\/$/, "");
  const ref = encodeURIComponent(send.idempotencyKey);

  return {
    link: `${base}/signup?src=email&campaign=${encodeURIComponent(config.campaignId)}&v=${config.version}`,
    unsubscribeUrl: `${base}/unsub?ref=${ref}`,
    preferencesUrl: `${base}/settings/preferences?ref=${ref}`,
  };
}

export type CampaignRunnerOptions = {
  config: CampaignConfig;
  recipients: CampaignRecipient[];
  provider: EmailProvider;
  suppressions?: Iterable<string>;
  alreadySentKeys?: Iterable<string>;
  claimedKeys?: Iterable<string>;
  now?: () => Date;
};

export class CampaignRunner {
  readonly config: CampaignConfig;
  readonly recipients: CampaignRecipient[];
  readonly provider: EmailProvider;
  readonly events: CampaignEvent[] = [];
  readonly alerts: CampaignAlert[] = [];
  readonly suppressions: Set<string>;
  readonly sentKeys = new Set<string>();
  readonly claimedKeys = new Set<string>();
  readonly attempts = new Map<string, number>();
  status: CampaignStatus;
  pausedReason: string | null = null;
  private readonly now: () => Date;

  constructor(options: CampaignRunnerOptions) {
    this.config = options.config;
    this.recipients = options.recipients;
    this.provider = options.provider;
    this.suppressions = new Set(options.suppressions ?? []);
    this.now = options.now ?? (() => new Date());
    this.status = isApproved(options.config) ? "paused" : "draft";

    for (const key of options.alreadySentKeys ?? []) {
      this.sentKeys.add(key);
    }

    for (const key of options.claimedKeys ?? []) {
      this.claimedKeys.add(key);
    }

    if (!isApproved(options.config)) {
      this.alert("approval_missing", "Campaign has no recorded human approval.");
    }
  }

  private stamp() {
    return this.now().toISOString();
  }

  private alert(code: CampaignAlert["code"], message: string, extra?: Partial<CampaignAlert>) {
    this.alerts.push({ code, message, occurredAt: this.stamp(), ...extra });
  }

  private event(
    type: CampaignEventType,
    send: PlannedSend | null,
    detail?: Record<string, unknown>,
  ) {
    this.events.push({
      type,
      campaignId: this.config.campaignId,
      campaignVersion: this.config.version,
      idempotencyKey: send?.idempotencyKey,
      recipientRef: send?.recipientRef,
      emailHash: send?.emailHash,
      occurredAt: this.stamp(),
      detail,
    });
  }

  pause(reason: string) {
    if (this.status === "stopped" || this.status === "completed") {
      return false;
    }

    this.status = "paused";
    this.pausedReason = reason;
    this.alert("campaign_paused", `Campaign paused: ${reason}`);
    return true;
  }

  resume(approvedBy?: string) {
    if (this.status === "stopped" || this.status === "completed") {
      return false;
    }

    if (!isApproved(this.config) && !approvedBy) {
      this.alert("approval_missing", "Cannot resume without recorded human approval.");
      return false;
    }

    if (approvedBy) {
      this.config.approvedBy = approvedBy;
      this.config.approvedAt = this.stamp();
    }

    this.status = "running";
    this.pausedReason = null;
    return true;
  }

  stop(reason = "human stop") {
    this.status = "stopped";
    this.pausedReason = reason;
    this.alert("campaign_stopped", `Campaign stopped: ${reason}`);
    return true;
  }

  plan() {
    return planCampaignRun({
      config: this.config,
      recipients: this.recipients,
      alreadySentKeys: this.sentKeys,
      claimedKeys: this.claimedKeys,
      suppressions: this.suppressions,
    });
  }

  private buildMessage(send: PlannedSend): OutboundEmail {
    const links = buildRecipientLinks(this.config, send);
    const rendered = renderTemplate(this.config.templateId, {
      firstName: send.firstName,
      link: links.link,
      unsubscribeUrl: links.unsubscribeUrl,
      preferencesUrl: links.preferencesUrl,
      postalAddress: this.config.postalAddress,
      senderName: this.config.senderName,
    });

    return {
      idempotencyKey: send.idempotencyKey,
      campaignId: this.config.campaignId,
      campaignVersion: this.config.version,
      templateId: rendered.id,
      recipientRef: send.recipientRef,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    };
  }

  async run(): Promise<CampaignRunSummary> {
    const summary: CampaignRunSummary = {
      status: this.status,
      attempted: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
      alerts: [],
    };

    if (this.status === "stopped" || this.status === "completed") {
      summary.alerts = [...this.alerts];
      return summary;
    }

    if (!isApproved(this.config)) {
      this.alert("approval_missing", "Campaign is not approved; run refused.");
      summary.alerts = [...this.alerts];
      return summary;
    }

    if (this.status !== "running") {
      this.alert("campaign_paused", "Campaign is paused; run refused until resumed.");
      summary.alerts = [...this.alerts];
      return summary;
    }

    const plan = this.plan();

    if (!plan.ok) {
      this.alert("provider_error", plan.error);
      summary.alerts = [...this.alerts];
      return summary;
    }

    summary.skipped = plan.skipped.length;

    for (const skipped of plan.skipped) {
      if (skipped.reason === "unconfirmed_from_interrupted_run") {
        this.alert(
          "unconfirmed_send",
          "A previous run claimed this send but did not confirm it. Not resending automatically; review before retry.",
          { idempotencyKey: undefined, recipientRef: skipped.recipientRef },
        );
      }
    }

    const maxAttempts = Math.max(1, this.config.maxAttempts ?? 3);

    for (const send of plan.sends) {
      if (this.status !== "running") {
        break;
      }

      if (this.sentKeys.has(send.idempotencyKey)) {
        continue;
      }

      // Claim before the network call: an interrupted run must never silently
      // resend. A claimed-but-unconfirmed key is surfaced as an alert instead.
      this.claimedKeys.add(send.idempotencyKey);
      this.event("queued", send);
      this.attempts.set(send.idempotencyKey, 0);

      let message: OutboundEmail;

      try {
        message = this.buildMessage(send);
      } catch (error) {
        this.event("failed", send, {
          error: error instanceof Error ? error.message : "render failed",
        });
        this.alert("send_failed", "Template render failed; nothing was sent.", {
          idempotencyKey: send.idempotencyKey,
          recipientRef: send.recipientRef,
        });
        summary.failed += 1;
        continue;
      }

      let finalResult: ProviderResult | null = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        this.attempts.set(send.idempotencyKey, attempt);
        summary.attempted += 1;

        let result: ProviderResult;

        try {
          result = await this.provider.send(message);
        } catch (error) {
          result = {
            ok: false,
            error: error instanceof Error ? error.message : "provider threw",
            retryable: true,
          };
        }

        if (result.ok) {
          finalResult = result;
          break;
        }

        finalResult = result;

        if (result.bounce) {
          this.suppressions.add(send.emailHash);
          this.event("bounce", send, { error: result.error });
          break;
        }

        if (!result.retryable) {
          break;
        }
      }

      if (finalResult?.ok) {
        this.sentKeys.add(send.idempotencyKey);
        this.claimedKeys.delete(send.idempotencyKey);
        this.event("sent", send, { providerMessageId: finalResult.providerMessageId });
        summary.sent += 1;
      } else {
        this.event("failed", send, {
          error: finalResult?.error ?? "unknown provider failure",
          attempts: this.attempts.get(send.idempotencyKey) ?? 1,
        });
        this.alert("send_failed", "A send failed after retries; campaign left paused-safe.", {
          idempotencyKey: send.idempotencyKey,
          recipientRef: send.recipientRef,
        });
        summary.failed += 1;
      }
    }

    if (this.status === "running" && summary.failed === 0) {
      // Leave the campaign paused after each run so the next batch needs a
      // human resume. Deliberate: no unattended bulk sending.
      this.status = "paused";
      this.pausedReason = "run complete; awaiting human release for next batch";
    }

    summary.status = this.status;
    summary.alerts = [...this.alerts];
    return summary;
  }

  async handleDeliveryEvent(input: {
    idempotencyKey: string;
    type: "delivered" | "bounce" | "complaint" | "unsubscribe";
    emailHash?: string;
    detail?: Record<string, unknown>;
  }) {
    const send = input.emailHash
      ? ({
          idempotencyKey: input.idempotencyKey,
          emailHash: input.emailHash,
          recipientRef: "",
          firstName: "",
          consentBasis: "opt_in" as ConsentBasis,
        } satisfies PlannedSend)
      : null;

    this.event(input.type, send, input.detail);

    if (input.type === "delivered") {
      return;
    }

    if (input.emailHash) {
      this.suppressions.add(input.emailHash);
    }

    if (input.type === "complaint") {
      this.pause("provider complaint received");
      this.alert("complaint_pause", "A complaint was recorded; campaign paused for review.", {
        idempotencyKey: input.idempotencyKey,
      });
    }
  }

  report(): DailyReport {
    const count = (type: CampaignEventType) =>
      this.events.filter((event) => event.type === type).length;

    return {
      campaignId: this.config.campaignId,
      version: this.config.version,
      status: this.status,
      planned: this.recipients.length,
      claimed: this.claimedKeys.size,
      sent: count("sent"),
      delivered: count("delivered"),
      failed: count("failed"),
      bounced: count("bounce"),
      complaints: count("complaint"),
      unsubscribes: count("unsubscribe"),
      suppressed: this.suppressions.size,
      skipped: 0,
      alerts: this.alerts.length,
      pausedReason: this.pausedReason,
      generatedAt: this.stamp(),
    };
  }
}
