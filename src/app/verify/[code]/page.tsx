"use client";

import SecurityStatusBadge from "../../../components/fmkb/SecurityStatusBadge";
import {
  getIntegrityCopy,
  getVerificationStatusLabel,
} from "../../../lib/fmkb-verification";
import { verifyIntegrityHash } from "../../../lib/fmkb-integrity";
import {
  getVerificationRecord,
  saveSecurityEvent,
  updateVerificationWitness,
} from "../../../lib/fmkb-storage";
import {
  getVerificationRecordByCodeFromDatabase,
  updateVerificationWitnessInDatabase,
} from "../../../lib/fmkb-verification-db";
import type { VerificationRecord } from "../../../types/fmkb-verification";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function VerifyCodePage() {
  const params = useParams<{ code: string }>();
  const code = Array.isArray(params?.code) ? params.code[0] : params?.code;
  const [record, setRecord] = useState<VerificationRecord | undefined>();
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [integrityValid, setIntegrityValid] = useState<boolean | null>(null);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }

    const loadRecord = async () => {
      const databaseRecord = await getVerificationRecordByCodeFromDatabase(code);
      const loaded = databaseRecord ?? getVerificationRecord(code);
      setRecord(loaded);

      if (loaded) {
        const result = await verifyIntegrityHash(
          {
            userId: loaded.userId,
            sessionId: loaded.sessionId,
            eventType: "verification",
            createdAt: loaded.createdAt,
            moduleId: loaded.moduleId,
            assignmentId: loaded.assignmentId,
            verificationCode: loaded.code,
          },
          loaded.integrityHash,
        );
        setIntegrityValid(result);

        saveSecurityEvent({
          id: crypto.randomUUID(),
          eventType: "verification",
          sessionId: loaded.sessionId,
          createdAt: new Date().toISOString(),
          integrityStatus: loaded.integrityStatus,
          reason: databaseRecord ? "verify_lookup_remote" : "verify_lookup_local",
        });
      }

      setLoading(false);
    };

    void loadRecord();
  }, [code]);

  const handleWitnessConfirm = async () => {
    if (!code || !name.trim() || !role.trim()) {
      return;
    }

    updateVerificationWitness(code, { name: name.trim(), role: role.trim() });
    const updated =
      (await updateVerificationWitnessInDatabase(code, {
        name: name.trim(),
        role: role.trim(),
      })) ?? getVerificationRecord(code);
    setRecord(updated);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050505] px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#111111] p-8">
          Loading verification...
        </div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="min-h-screen bg-[#050505] px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#111111] p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
            Verification Status
          </p>
          <h1 className="mt-4 text-3xl font-bold">Record not found</h1>
          <p className="mt-3 text-white/60">
            We could not find a verification record for this code.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-6 py-12 text-white">
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#111111] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
          Verification Status
        </p>
        <h1 className="mt-4 text-3xl font-bold">{getVerificationStatusLabel(record.verificationLevel)}</h1>
        <div className="mt-4">
          <SecurityStatusBadge
            integrityStatus={record.integrityStatus}
            reason={record.reason}
          />
        </div>

        <div className="mt-8 space-y-3 text-sm text-white/75">
          <p>Integrity Status: {getIntegrityCopy(record.integrityStatus)}</p>
          <p>Verification Code: {record.code}</p>
          <p>Recorded Timestamp: {new Date(record.createdAt).toLocaleString()}</p>
          <p>Assignment: {record.assignment ?? "Not attached"}</p>
          <p>Module: {record.moduleName ?? "Assignment proof"}</p>
          <p>Event Hash: {record.eventHash}</p>
          <p>
            Integrity Check:{" "}
            {integrityValid === null
              ? "Checking..."
              : integrityValid
                ? "Integrity Check Passed"
                : "Record Modified"}
          </p>
          {record.witnessName ? <p>Witness: {record.witnessName}</p> : null}
          {record.witnessRole ? <p>Witness Role: {record.witnessRole}</p> : null}
          {record.witnessConfirmedAt ? (
            <p>
              Witness Status: Confirmed on{" "}
              {new Date(record.witnessConfirmedAt).toLocaleString()}
            </p>
          ) : null}
        </div>

        {!record.witnessConfirmedAt ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-5">
            <p className="text-sm font-semibold text-white">Optional witness confirmation</p>
            <div className="mt-4 space-y-3">
              <input
                className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setName(event.currentTarget.value)}
                placeholder="Witness name"
                value={name}
              />
              <input
                className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setRole(event.currentTarget.value)}
                placeholder="Witness role"
                value={role}
              />
              <button
                className="rounded-xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
                onClick={handleWitnessConfirm}
                type="button"
              >
                Confirm as witness
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
