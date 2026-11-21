/**
 * FelonsMelon print-and-mail pipeline schemas.
 *
 * Flow: FelonsMelon (pay-first) -> SparkPost / Kinloha Slate batching
 *   -> white-label print-and-mail REST (Lob / Click2Mail)
 *   -> USPS / Utah DOC processing -> scanned & delivered to inmate.
 *
 * PAY-FIRST CONTRACT: validateOutboundMessage is the app-side acceptance
 * gate. Storage (mail-storage.ts) and batching (batch-queue.ts) refuse any
 * message whose sale is not captured.
 */
import { z } from "zod";
import { createHash } from "node:crypto";

export const AddressSchema = z.object({
  name: z.string().min(1),
  address_line1: z.string().min(1),
  address_line2: z.string().max(200).optional(),
  city: z.string().min(1),
  state: z.string().min(2).max(2),
  postal_code: z.string().min(5).max(10),
});
export type Address = z.infer<typeof AddressSchema>;

export const RecipientSchema = z.object({
  name: z.string().min(1),
  inmate_id: z.string().max(64).optional(),
  facility_name: z.string().max(200).optional(),
  address_line1: z.string().min(1).optional(),
  address_line2: z.string().max(200).optional(),
  city: z.string().min(1).optional(),
  state: z.string().min(2).max(2).optional(),
  postal_code: z.string().min(5).max(10).optional(),
});
export type Recipient = z.infer<typeof RecipientSchema>;

export const OutboundMessageSchema = z.object({
  campaign_id: z.string().min(1),
  msg_id: z.string().max(128).optional(),
  sender: z.object({
    user_id: z.string().min(1),
    return_address: AddressSchema,
  }),
  recipient: RecipientSchema,
  content: z.object({
    subject: z.string().max(200),
    body_text: z.string().min(1).max(20000),
    body_html: z.string().max(40000).optional(),
    attachments: z
      .array(z.object({ filename: z.string().min(1), url: z.string().url() }))
      .max(5)
      .optional(),
  }),
});
export type OutboundMessage = z.infer<typeof OutboundMessageSchema>;

/** Stable canonical JSON (sorted keys) so hashes survive key reordering. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key: string, val: unknown) =>
    val && typeof val === "object" && !Array.isArray(val)
      ? Object.keys(val as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc: Record<string, unknown>, k: string) => {
            acc[k] = (val as Record<string, unknown>)[k];
            return acc;
          }, {})
      : val,
  );
}

/** Deterministic, idempotent msg_id derived from message identity. */
export function computeMsgId(message: OutboundMessage): string {
  const identity = canonicalJson({
    campaign_id: message.campaign_id,
    sender: message.sender,
    recipient: message.recipient,
    content: message.content,
  });
  return `msg_${createHash("sha256").update(identity).digest("hex").slice(0, 32)}`;
}

/**
 * Validate + normalize. msg_id is lowercased when supplied and otherwise
 * derived deterministically, so re-validating the same payload yields an
 * equal canonical result (idempotent).
 */
export function validateOutboundMessage(input: unknown): OutboundMessage {
  const parsed = OutboundMessageSchema.parse(input);
  const msgId = (parsed.msg_id ?? computeMsgId(parsed)).toLowerCase();
  return { ...parsed, msg_id: msgId };
}

/** Webhook payload from the print-and-mail provider (normalized). */
export const ProviderWebhookSchema = z.object({
  external_ids: z.array(z.string()).default([]),
  status: z.enum(["received", "rendered", "in_transit", "delivered", "returned", "failed"]),
  delivered: z.boolean().optional(),
  tracking_number: z.string().optional(),
  failure_reason: z.string().optional(),
});
export type ProviderWebhook = z.infer<typeof ProviderWebhookSchema>;

/**
 * What the white-label provider receives — normalized across Lob /
 * Click2Mail so both are thin adapters over one shape.
 */
export type ProviderRequest = {
  campaign_id: string;
  from: Address;
  to: {
    name: string;
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    postal_code: string;
  };
  content: { subject: string; body_text: string; body_html?: string };
  external_id: string;
};

export function buildProviderRequest(message: OutboundMessage): ProviderRequest {
  const { recipient } = message;
  if (!recipient.address_line1 || !recipient.city || !recipient.state || !recipient.postal_code) {
    throw new Error("recipient mailing address incomplete");
  }
  return {
    campaign_id: message.campaign_id,
    from: message.sender.return_address,
    to: {
      name: recipient.name,
      address_line1: recipient.address_line1,
      ...(recipient.address_line2 ? { address_line2: recipient.address_line2 } : {}),
      city: recipient.city,
      state: recipient.state,
      postal_code: recipient.postal_code,
    },
    content: {
      subject: message.content.subject,
      body_text: message.content.body_text,
      ...(message.content.body_html ? { body_html: message.content.body_html } : {}),
    },
    external_id: message.msg_id as string,
  };
}