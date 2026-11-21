/**
 * Mail pipeline persistence (Supabase service client).
 *
 * Tables (supabase/migrations/20261006_mail_pipeline.sql):
 *   mail_letters: one row per outbound message (msg_id is the app-side key).
 *   mail_batches: one row per provider submission.
 *
 * PAY-FIRST CONTRACT: letters are created with payment_status
 * "pending_payment" and only flip to "captured" through
 * markMailLetterPaid(). Batch eligibility requires "captured".
 */
import { getSupabaseServiceClient } from "../supabase/service";
import type { MailBatch, MailLetter, MailLetterStatus, MailPaymentStatus } from "./batch-queue";

function requireClient() {
  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    throw new Error("Supabase service client unavailable (mail storage).");
  }
  return supabase;
}

export type MailLetterRow = {
  msg_id: string;
  user_id: string;
  campaign_id: string;
  payload: unknown;
  payment_status: MailPaymentStatus;
  letter_status: MailLetterStatus;
  price_id: string | null;
  provider: string | null;
  external_id: string | null;
  created_at?: string;
};

function toLetter(row: MailLetterRow): MailLetter {
  const payload = row.payload as Record<string, unknown>;
  return {
    ...(payload as object),
    msg_id: row.msg_id,
    payment_status: row.payment_status,
    letter_status: row.letter_status,
    price_id: row.price_id,
  } as MailLetter;
}

export async function createMailLetter(letter: {
  msg_id: string;
  user_id: string;
  campaign_id: string;
  payload: unknown;
  price_id?: string | null;
}): Promise<MailLetterRow> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .insert({
      msg_id: letter.msg_id.toLowerCase(),
      user_id: letter.user_id,
      campaign_id: letter.campaign_id,
      payload: letter.payload,
      payment_status: "pending_payment",
      letter_status: "pending_payment",
      price_id: letter.price_id ?? null,
    })
    .select("*")
    .single();
  if (error) throw new Error(`mail_letters insert failed: ${error.message}`);
  return data as MailLetterRow;
}

export async function getMailLetter(msgId: string): Promise<MailLetterRow | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .select("*")
    .eq("msg_id", msgId.toLowerCase())
    .maybeSingle();
  if (error) throw new Error(`mail_letters read failed: ${error.message}`);
  return (data as MailLetterRow) ?? null;
}

export async function listMailLettersForUser(userId: string): Promise<MailLetterRow[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`mail_letters list failed: ${error.message}`);
  return (data ?? []) as MailLetterRow[];
}

/** Batch eligibility = sale captured AND letter still queueable. */
export async function listBatchEligibleLetters(limit = 100): Promise<MailLetterRow[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .select("*")
    .eq("payment_status", "captured")
    .eq("letter_status", "ready")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`mail_letters eligible read failed: ${error.message}`);
  return (data ?? []) as MailLetterRow[];
}

/** Flip a letter to paid -> ready. The ONLY path to batch eligibility. */
export async function markMailLetterPaid(
  msgId: string,
  details: { external_id?: string | null; provider?: string | null } = {},
): Promise<MailLetterRow | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .update({
      payment_status: "captured",
      letter_status: "ready",
      external_id: details.external_id ?? null,
      provider: details.provider ?? null,
    })
    .eq("msg_id", msgId.toLowerCase())
    .select("*")
    .maybeSingle();
  if (error) throw new Error(`mail_letters mark paid failed: ${error.message}`);
  return (data as MailLetterRow) ?? null;
}

export async function updateMailLetterStatus(
  msgId: string,
  letter_status: MailLetterStatus,
  fields: Partial<Pick<MailLetterRow, "provider" | "external_id">> = {},
): Promise<MailLetterRow | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_letters")
    .update({ letter_status, ...fields })
    .eq("msg_id", msgId.toLowerCase())
    .select("*")
    .maybeSingle();
  if (error) throw new Error(`mail_letters status update failed: ${error.message}`);
  return (data as MailLetterRow) ?? null;
}

export async function insertMailBatch(batch: MailBatch): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("mail_batches").insert({
    batch_id: batch.batch_id,
    campaign_id: batch.campaign_id,
    msg_ids: batch.msg_ids,
    price_id: batch.price_id,
    provider: batch.provider,
    created_at: batch.created_at,
  });
  if (error) throw new Error(`mail_batches insert failed: ${error.message}`);
}

export async function updateMailBatchProvider(
  batchId: string,
  provider: string | null,
): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("mail_batches").update({ provider }).eq("batch_id", batchId);
  if (error) throw new Error(`mail_batches provider update failed: ${error.message}`);
}

export async function getMailBatch(batchId: string): Promise<MailBatch | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("mail_batches")
    .select("*")
    .eq("batch_id", batchId)
    .maybeSingle();
  if (error) throw new Error(`mail_batches read failed: ${error.message}`);
  return (data as MailBatch) ?? null;
}

export { toLetter as mailRowToLetter };