import type { VerificationRecord } from "../types/fmkb-verification";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase";

type VerificationRow = {
  id: string;
  user_id: string;
  session_id: string;
  code: string;
  created_at: string;
  module_id: string | null;
  assignment_id: string | null;
  verification_level: VerificationRecord["verificationLevel"];
  event_hash: string;
  integrity_status: VerificationRecord["integrityStatus"];
  integrity_hash: string;
  witness_name: string | null;
  witness_role: string | null;
  witness_confirmed_at: string | null;
  module_name: string | null;
  assignment: string | null;
  status: string | null;
  reason: string | null;
};

function toRow(record: VerificationRecord): VerificationRow {
  return {
    id: record.id,
    user_id: record.userId,
    session_id: record.sessionId,
    code: record.code,
    created_at: record.createdAt,
    module_id: record.moduleId ?? null,
    assignment_id: record.assignmentId ?? null,
    verification_level: record.verificationLevel,
    event_hash: record.eventHash,
    integrity_status: record.integrityStatus,
    integrity_hash: record.integrityHash,
    witness_name: record.witnessName ?? null,
    witness_role: record.witnessRole ?? null,
    witness_confirmed_at: record.witnessConfirmedAt ?? null,
    module_name: record.moduleName ?? null,
    assignment: record.assignment ?? null,
    status: record.status ?? null,
    reason: record.reason ?? null,
  };
}

function fromRow(row: VerificationRow): VerificationRecord {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    code: row.code,
    createdAt: row.created_at,
    moduleId: row.module_id ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    verificationLevel: row.verification_level,
    eventHash: row.event_hash,
    integrityStatus: row.integrity_status,
    integrityHash: row.integrity_hash,
    witnessName: row.witness_name ?? undefined,
    witnessRole: row.witness_role ?? undefined,
    witnessConfirmedAt: row.witness_confirmed_at ?? undefined,
    moduleName: row.module_name ?? undefined,
    assignment: row.assignment ?? undefined,
    status: row.status ?? undefined,
    reason: row.reason ?? undefined,
  };
}

export async function saveVerificationRecordToDatabase(record: VerificationRecord) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    return null;
  }

  const { data, error } = await client
    .from("verification_records")
    .upsert(toRow(record), { onConflict: "code" })
    .select()
    .single();

  if (error || !data) {
    return null;
  }

  return fromRow(data as VerificationRow);
}

export async function getVerificationRecordByCodeFromDatabase(code: string) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    return null;
  }

  const { data, error } = await client
    .from("verification_records")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return fromRow(data as VerificationRow);
}

export async function updateVerificationWitnessInDatabase(
  code: string,
  data: { name: string; role: string },
) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    return null;
  }

  const witnessConfirmedAt = new Date().toISOString();
  const { data: updated, error } = await client
    .from("verification_records")
    .update({
      witness_name: data.name,
      witness_role: data.role,
      witness_confirmed_at: witnessConfirmedAt,
      verification_level: "witness",
    })
    .eq("code", code)
    .select()
    .maybeSingle();

  if (error || !updated) {
    return null;
  }

  return fromRow(updated as VerificationRow);
}
