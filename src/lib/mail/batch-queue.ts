/**
 * Batch queue engine (Kinloha Slate / Zapier batch manager role).
 *
 * Hard rules:
 * - PAY FIRST: a message never enters a batch unless its sale is captured.
 * - Batch size limits clamp to 50-100 items (min 50, max 100).
 * - Batches throttle: at least 10 hours between provider submissions.
 * - msg_id is stable per message (idempotent); batch_id is unique per compose.
 */
import { randomUUID } from "node:crypto";
import {
  canonicalJson,
  computeMsgId,
  type OutboundMessage,
  type Address,
} from "./mail-schema";
import { createHash } from "node:crypto";

export const BATCH_MIN_ITEMS = 50;
export const BATCH_MAX_ITEMS = 100;
export const BATCH_THROTTLE_HOURS = 10;

export type MailLetterStatus = "pending_payment" | "ready" | "submitted" | "delivered" | "failed";
export type MailPaymentStatus = "pending_payment" | "captured" | "refunded";

export type MailLetter = OutboundMessage & {
  msg_id: string;
  payment_status: MailPaymentStatus;
  letter_status: MailLetterStatus;
  price_id?: string | null;
};

export type MailBatch = {
  batch_id: string;
  campaign_id: string;
  msg_ids: string[];
  price_id: string | null;
  provider: string | null;
  created_at: string;
};

export function clampBatchSize(size: number | undefined | null): number {
  const n = typeof size === "number" && Number.isFinite(size) ? Math.floor(size) : BATCH_MAX_ITEMS;
  return Math.min(BATCH_MAX_ITEMS, Math.max(BATCH_MIN_ITEMS, n));
}

export type ComposeResult = {
  batch: MailBatch;
  included: string[];
  skipped: { msg_id: string; reason: string }[];
};

/**
 * Compose a batch from letters. ONLY letters with payment_status
 * "captured" enter — that is the pay-first gate. msg_id stays stable
 * (idempotent across recomposition); batch_id is unique per call.
 */
export function composeMailBatch(input: {
  campaignId: string;
  letters: MailLetter[];
  batchSize?: number;
  priceId?: string | null;
  composedAt?: Date;
}): ComposeResult {
  const maxItems = clampBatchSize(input.batchSize);
  const included: string[] = [];
  const skipped: { msg_id: string; reason: string }[] = [];

  for (const letter of input.letters) {
    const msgId = (letter.msg_id ?? computeMsgId(letter)).toLowerCase();
    if (letter.payment_status !== "captured") {
      skipped.push({ msg_id: msgId, reason: "payment_not_captured" });
      continue;
    }
    if (included.length >= maxItems) {
      skipped.push({ msg_id: msgId, reason: "batch_full" });
      continue;
    }
    included.push(msgId);
  }

  const batch: MailBatch = {
    batch_id: `bat_${randomUUID()}`,
    campaign_id: input.campaignId,
    msg_ids: included,
    price_id: input.priceId ?? null,
    provider: null,
    created_at: (input.composedAt ?? new Date()).toISOString(),
  };
  return { batch, included, skipped };
}

export type CaptureResult = {
  status: "captured" | "pending";
  captured: string[];
  blocked: { msg_id: string; reason: string }[];
};

/**
 * Batch-time payment verification (belt and suspenders on top of the
 * pay-first gate):
 * 1. Verifies the batch price_id first — with no configured pricing the
 *    charges stay pending and nothing moves.
 * 2. Blocks any letter whose sale is not captured.
 * 3. Moves captured letters to "ready" for provider submission.
 */
export function captureMailPayments(
  batch: MailBatch,
  letters: MailLetter[],
  opts: { expectedPriceId?: string | null; markReady?: (msgId: string) => void } = {},
): CaptureResult {
  const expected = opts.expectedPriceId ?? null;
  if (!expected || !batch.price_id) {
    return {
      status: "pending",
      captured: [],
      blocked: batch.msg_ids.map((msg_id: string) => ({
        msg_id,
        reason: "batch_pricing_unconfigured",
      })),
    };
  }
  if (batch.price_id !== expected) {
    throw new Error(`batch price_id mismatch: got ${batch.price_id}, expected ${expected}`);
  }

  const captured: string[] = [];
  const blocked: { msg_id: string; reason: string }[] = [];
  for (const msgId of batch.msg_ids) {
    const letter = letters.find((l: MailLetter) => (l.msg_id ?? "").toLowerCase() === msgId);
    if (!letter) {
      blocked.push({ msg_id: msgId, reason: "letter_not_found" });
      continue;
    }
    if (letter.payment_status !== "captured") {
      blocked.push({ msg_id: msgId, reason: "payment_not_captured" });
      continue;
    }
    captured.push(msgId);
    opts.markReady?.(msgId);
  }
  return { status: "captured", captured, blocked };
}

/** Attach a provider to the batch. No-op (returns the same batch) without config. */
export function assignMailBatchProvider<T extends MailBatch>(
  batch: T,
  config: { provider?: string | null } | null | undefined,
): T {
  if (!config || !config.provider) {
    return batch;
  }
  return { ...batch, provider: config.provider };
}

/**
 * Next allowed throttle window: lastBatchAt + 10 hours. The primary clock
 * (opts.now) wins over the system clock so tests and ops can pin time.
 */
export function nextMailThrottleWindow(
  lastBatchAt: Date | string | null | undefined,
  opts: { gapHours?: number; now?: Date } = {},
): Date | null {
  if (!lastBatchAt) {
    return opts.now ?? new Date();
  }
  const gapHours = opts.gapHours ?? BATCH_THROTTLE_HOURS;
  const last = typeof lastBatchAt === "string" ? new Date(lastBatchAt) : lastBatchAt;
  return new Date(last.getTime() + gapHours * 60 * 60 * 1000);
}

/** Stable hash helper for batch-level idempotency keys. */
export function batchIdempotencyKey(campaignId: string, msgIds: string[]): string {
  return createHash("sha256")
    .update(canonicalJson({ campaign_id: campaignId, msg_ids: [...msgIds].sort() }))
    .digest("hex")
    .slice(0, 32);
}

export type { Address };