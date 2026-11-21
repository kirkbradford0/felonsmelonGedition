import { decodeSecureData, encodeSecureData } from "./fmkb-crypto";
import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";
import type { SecurityEvent } from "../types/fmkb-security";
import type { VerificationRecord } from "../types/fmkb-verification";

const VERIFICATION_KEY = "fm-verifications";
const SECURITY_EVENT_KEY = "fm-security-events";
const SENSITIVE_PREFIX = "fm-sensitive:";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function saveVerificationRecord(record: VerificationRecord) {
  if (!canUseStorage()) {
    return;
  }

  const existing = JSON.parse(
    loadScopedStorageValue(VERIFICATION_KEY) ?? "[]",
  ) as VerificationRecord[];
  existing.push(record);
  saveScopedStorageValue(VERIFICATION_KEY, JSON.stringify(existing));
}

export function getVerificationRecord(code: string) {
  if (!canUseStorage()) {
    return undefined;
  }

  const records = JSON.parse(
    loadScopedStorageValue(VERIFICATION_KEY) ?? "[]",
  ) as VerificationRecord[];
  return records.find((record) => record.code === code);
}

export function getVerificationRecords() {
  if (!canUseStorage()) {
    return [] as VerificationRecord[];
  }

  return JSON.parse(
    loadScopedStorageValue(VERIFICATION_KEY) ?? "[]",
  ) as VerificationRecord[];
}

export function updateVerificationWitness(
  code: string,
  data: { name: string; role: string },
) {
  if (!canUseStorage()) {
    return;
  }

  const records = JSON.parse(
    loadScopedStorageValue(VERIFICATION_KEY) ?? "[]",
  ) as VerificationRecord[];
  const updated = records.map((record) => {
    if (record.code === code) {
      return {
        ...record,
        witnessName: data.name,
        witnessRole: data.role,
        witnessConfirmedAt: new Date().toISOString(),
        verificationLevel: "witness" as const,
      };
    }

    return record;
  });

  saveScopedStorageValue(VERIFICATION_KEY, JSON.stringify(updated));
}

export function getSecurityEvents() {
  if (!canUseStorage()) {
    return [] as SecurityEvent[];
  }

  return JSON.parse(
    loadScopedStorageValue(SECURITY_EVENT_KEY) ?? "[]",
  ) as SecurityEvent[];
}

export function saveSecurityEvent(event: SecurityEvent) {
  if (!canUseStorage()) {
    return;
  }

  const existing = getSecurityEvents();
  existing.push(event);
  saveScopedStorageValue(SECURITY_EVENT_KEY, JSON.stringify(existing));
}

export function saveSensitiveBlob(key: string, value: unknown) {
  if (!canUseStorage()) {
    return;
  }

  saveScopedStorageValue(`${SENSITIVE_PREFIX}${key}`, encodeSecureData(value));
}

export function getSensitiveBlob<T>(key: string) {
  if (!canUseStorage()) {
    return null;
  }

  const raw = loadScopedStorageValue(`${SENSITIVE_PREFIX}${key}`);
  if (!raw) {
    return null;
  }

  return decodeSecureData<T>(raw);
}
