/**
 * White-label print-and-mail provider client (Lob / Click2Mail REST).
 *
 * Config (Vercel env, names only — never commit values):
 *   PRINT_MAIL_PROVIDER        "lob" | "click2mail" (optional; inferred from key)
 *   PRINT_MAIL_API_KEY         bearer/api key for the chosen provider
 *   PRINT_MAIL_SIGNING_SECRET  webhook HMAC secret
 *   PRINT_MAIL_BASE_URL        optional override (test sandbox)
 *
 * The provider layer never sells anything: it only submits batches whose
 * letters are already paid (enforced upstream in batch-queue.ts).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ProviderRequest, ProviderWebhook } from "./mail-schema";
import { ProviderWebhookSchema } from "./mail-schema";
import type { MailBatch } from "./batch-queue";

export type PrintMailProvider = "lob" | "click2mail";

export type PrintMailConfig = {
  provider: PrintMailProvider | null;
  apiKey: string | null;
  baseUrl: string;
  signingSecret: string | null;
};

export function getPrintMailConfig(): PrintMailConfig {
  const key = process.env.PRINT_MAIL_API_KEY ?? null;
  const explicit = process.env.PRINT_MAIL_PROVIDER ?? null;
  const provider: PrintMailProvider | null =
    explicit === "lob" || explicit === "click2mail" ? explicit : key ? "lob" : null;
  return {
    provider,
    apiKey: key,
    baseUrl:
      process.env.PRINT_MAIL_BASE_URL ??
      (provider === "click2mail"
        ? "https://api.click2mail.com/v1"
        : "https://api.lob.com/v1"),
    signingSecret: process.env.PRINT_MAIL_SIGNING_SECRET ?? null,
  };
}

export type ProviderSubmitResult = {
  status: "submitted" | "skipped" | "failed";
  provider: PrintMailProvider | null;
  external_ids: string[];
  reason?: string;
  raw?: unknown;
};

/**
 * Submit a batch of provider requests. Without provider config the batch is
 * SKIPPED (no throw) so dev/cron flows stay green — the caller records the
 * skip and the batch retries on the next window.
 */
export async function submitMailBatch(
  batch: MailBatch,
  requests: ProviderRequest[],
): Promise<ProviderSubmitResult> {
  const config = getPrintMailConfig();
  if (!config.provider || !config.apiKey) {
    return {
      status: "skipped",
      provider: config.provider,
      external_ids: [],
      reason: "provider_not_configured",
    };
  }

  const url = `${config.baseUrl}/letters`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      batch_id: batch.batch_id,
      letters: requests,
    }),
  });

  if (!response.ok) {
    return {
      status: "failed",
      provider: config.provider,
      external_ids: [],
      reason: `provider_http_${response.status}`,
    };
  }

  const raw = (await response.json()) as Record<string, unknown>;
  return {
    status: "submitted",
    provider: config.provider,
    external_ids: Array.isArray(raw.external_ids) ? (raw.external_ids as string[]) : [],
    raw,
  };
}

/** Normalize either provider's webhook body into one shape. */
export function mapProviderResponse(raw: unknown): ProviderWebhook {
  const record = (raw ?? {}) as Record<string, unknown>;
  const external = Array.isArray(record.external_ids)
    ? (record.external_ids as unknown[]).filter((v: unknown): v is string => typeof v === "string")
    : Array.isArray(record.data)
      ? (record.data as Array<Record<string, unknown>>)
          .map((d: Record<string, unknown>) => d?.external_id ?? d?.id)
          .filter((v: unknown): v is string => typeof v === "string")
      : [];
  return ProviderWebhookSchema.parse({
    external_ids: external,
    status: record.status ?? record.event ?? "received",
    delivered: record.delivered,
    tracking_number: record.tracking_number ?? record.tracking,
    failure_reason: record.failure_reason,
  });
}

/**
 * Verify webhook authenticity: hex HMAC-SHA256 of the RAW body with the
 * signing secret, delivered in X-Click2Mail-Signature (or X-Lob-Signature).
 */
export function verifyProviderSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  config: Pick<PrintMailConfig, "signingSecret"> = getPrintMailConfig(),
): boolean {
  if (!config.signingSecret || !signatureHeader) {
    return false;
  }
  const expected = createHmac("sha256", config.signingSecret).update(rawBody).digest("hex");
  const provided = signatureHeader.trim().toLowerCase();
  if (provided.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}