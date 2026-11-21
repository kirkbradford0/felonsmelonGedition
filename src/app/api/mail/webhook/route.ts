/**
 * POST /api/mail/webhook — print-and-mail provider events.
 * Auth: HMAC signature over the RAW body (X-Click2Mail-Signature /
 * X-Lob-Signature: hex sha256 with PRINT_MAIL_SIGNING_SECRET).
 * Status flow: external id -> mapped status -> letter row updated.
 */
import { NextResponse } from "next/server";
import {
  getPrintMailConfig,
  mapProviderResponse,
  verifyProviderSignature,
} from "../../../../lib/mail/print-mail-provider";
import type { ProviderWebhook } from "../../../../lib/mail/mail-schema";
import {
  getMailLetter,
  updateMailLetterStatus,
} from "../../../../lib/mail/mail-storage";
import type { MailLetterStatus } from "../../../../lib/mail/batch-queue";

const STATUS_MAP: Record<string, MailLetterStatus> = {
  received: "submitted",
  rendered: "submitted",
  in_transit: "submitted",
  delivered: "delivered",
  returned: "failed",
  failed: "failed",
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-click2mail-signature") ?? request.headers.get("x-lob-signature");

  if (!verifyProviderSignature(rawBody, signature, getPrintMailConfig())) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: ProviderWebhook;
  try {
    payload = mapProviderResponse(JSON.parse(rawBody));
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Invalid webhook body.", detail: err instanceof Error ? err.message : null },
      { status: 400 },
    );
  }

  const updated: string[] = [];
  for (const msgId of payload.external_ids) {
    const row = await getMailLetter(msgId);
    if (!row) continue;
    const status = STATUS_MAP[payload.status] ?? "submitted";
    await updateMailLetterStatus(msgId, status, {
      external_id: msgId,
      provider: row.provider,
    });
    updated.push(msgId);
  }

  return NextResponse.json({ received: true, updated, total: payload.external_ids.length });
}