/**
 * POST /api/mail/batch — operator/cron composition endpoint.
 * Auth: x-cron-secret (constant-time). Pipeline:
 *   eligible letters (sale captured) -> composeMailBatch (50-100 clamp)
 *   -> captureMailPayments (price_id verified first) -> provider submit.
 * Nothing here charges anyone: the sale already happened at composition.
 */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import {
  captureMailPayments,
  composeMailBatch,
  assignMailBatchProvider,
  nextMailThrottleWindow,
  type MailLetter,
} from "../../../../lib/mail/batch-queue";
import {
  insertMailBatch,
  listBatchEligibleLetters,
  updateMailBatchProvider,
  updateMailLetterStatus,
  mailRowToLetter,
  type MailLetterRow,
} from "../../../../lib/mail/mail-storage";
import {
  getPrintMailConfig,
  submitMailBatch,
} from "../../../../lib/mail/print-mail-provider";
import {
  buildProviderRequest,
  type ProviderRequest,
} from "../../../../lib/mail/mail-schema";
import {
  buildDefaultVerifiedPlacementBundle,
  verifyWhiteLabelLetterAgainstLegwork,
} from "../../../../lib/intake/kinloa-gdrive-bridge";

function authorized(request: Request): boolean {
  const expected = process.env.CRON_SECRET ?? null;
  const provided = request.headers.get("x-cron-secret");
  if (!expected || !provided || expected.length !== provided.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { campaignId?: string; batchSize?: number } = {};
  try {
    body = ((await request.json()) as { campaignId?: string; batchSize?: number }) ?? {};
  } catch {
    body = {};
  }

  const rows: MailLetterRow[] = await listBatchEligibleLetters(200);
  const rawLetters: MailLetter[] = rows.map((r: MailLetterRow) => mailRowToLetter(r));
  const placementBundle = buildDefaultVerifiedPlacementBundle();
  const legworkHeldMsgIds: string[] = [];
  const letters: MailLetter[] = rawLetters.filter((l: MailLetter) => {
    const check = verifyWhiteLabelLetterAgainstLegwork({
      letter: {
        msgId: String(l.msg_id ?? ""),
        channel: "white_label_print_mail",
        senderUserId: "batch-user",
        recipientName: String(l.recipient?.name ?? ""),
        subject: String(l.content?.subject ?? ""),
        bodyText: String(l.content?.body_text ?? ""),
      },
      verifiedPlacementBundle: placementBundle,
    });
    if (!check.allowWhiteLabelSend) {
      legworkHeldMsgIds.push(String(l.msg_id ?? ""));
      return false;
    }
    return true;
  });
  const priceId = process.env.STRIPE_MAIL_LETTER_PRICE_ID ?? null;

  const { batch, included, skipped } = composeMailBatch({
    campaignId: body.campaignId ?? "mail-queue",
    letters,
    batchSize: body.batchSize,
    priceId,
  });

  const capture = captureMailPayments(batch, letters, { expectedPriceId: priceId });

  if (included.length === 0 || capture.status === "pending") {
    return NextResponse.json({
      batch_id: batch.batch_id,
      composed: included.length,
      skipped,
      capture,
      submitted: false,
      reason: capture.status === "pending" ? "batch_pricing_unconfigured" : "nothing_eligible",
    });
  }

  // Throttle: record the window for observability (enforcement is cron cadence).
  const window = nextMailThrottleWindow(batch.created_at);

  const config = getPrintMailConfig();
  const bounded = assignMailBatchProvider(batch, config);
  const requests: ProviderRequest[] = letters
    .filter((l: MailLetter) => included.includes((l.msg_id ?? "").toLowerCase()))
    .map((l: MailLetter) => buildProviderRequest(l));

  const submission = await submitMailBatch(bounded, requests);

  await insertMailBatch(bounded);
  if (submission.status === "submitted") {
    await updateMailBatchProvider(bounded.batch_id, bounded.provider);
    for (const msgId of capture.captured) {
      await updateMailLetterStatus(msgId, "submitted", { provider: bounded.provider });
    }
  }

  return NextResponse.json({
    batch_id: bounded.batch_id,
    composed: included.length,
    captured: capture.captured.length,
    blocked: capture.blocked,
    skipped,
    submitted: submission.status === "submitted",
    submission,
    next_window: window?.toISOString() ?? null,
  });
}