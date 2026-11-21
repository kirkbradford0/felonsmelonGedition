"use client";

import type {
  VerificationHookStatus,
  VerificationLevel,
  VerificationRecord,
} from "../types/fmkb-verification";
import type {
  FMProofVerificationHooks,
  FMProofVerificationStatus,
} from "../types/fm-proof-engine";

function getHookLabel(status: VerificationHookStatus, label: string) {
  if (status === "confirmed") {
    return `${label} confirmed`;
  }

  if (status === "pending") {
    return `${label} pending`;
  }

  if (status === "available") {
    return `${label} available`;
  }

  return `${label} not started`;
}

export function normalizeVerificationStatus(
  verificationLevel?: VerificationLevel,
): FMProofVerificationStatus {
  if (verificationLevel === "witness" || verificationLevel === "manual-review") {
    return "witness-verified";
  }

  if (verificationLevel === "timestamp" || verificationLevel === "attendance") {
    return "timestamp-verified";
  }

  if (verificationLevel === "signed-acknowledgment") {
    return "documented";
  }

  if (verificationLevel === "self") {
    return "self-logged";
  }

  return "unverified";
}

export function getVerificationStatusLabel(level: VerificationLevel) {
  if (level === "witness") {
    return "Witness confirmed";
  }

  if (level === "manual-review") {
    return "Manual review confirmed";
  }

  if (level === "attendance") {
    return "Attendance confirmed";
  }

  if (level === "signed-acknowledgment") {
    return "Signed acknowledgment";
  }

  if (level === "timestamp") {
    return "Timestamp verified";
  }

  return "Self logged";
}

export function buildProofVerificationHooks(
  record?: Partial<VerificationRecord>,
): FMProofVerificationHooks {
  const attachmentCount = record?.attachmentCount ?? record?.attachments?.length ?? 0;
  const manualReviewStatus: VerificationHookStatus =
    record?.adminVerifiedAt || record?.verificationLevel === "manual-review"
      ? "confirmed"
      : "available";
  const timestampStatus: VerificationHookStatus =
    record?.verificationLevel === "timestamp" || record?.createdAt ? "confirmed" : "available";
  const attachmentStatus: VerificationHookStatus =
    attachmentCount > 0 ? "confirmed" : "available";
  const attendanceStatus: VerificationHookStatus =
    record?.attendanceConfirmedAt || record?.verificationLevel === "attendance"
      ? "confirmed"
      : "available";
  const signedAcknowledgmentStatus: VerificationHookStatus =
    record?.signedAcknowledgmentAt || record?.verificationLevel === "signed-acknowledgment"
      ? "confirmed"
      : "available";
  const locationTimeStatus =
    record?.locationVerificationStatus ??
    (record?.locationVerifiedAt ? "confirmed" : "available");

  const detailLabels = [
    getHookLabel(manualReviewStatus, "Manual review"),
    getHookLabel(timestampStatus, "Timestamp"),
    attachmentCount > 0
      ? `${attachmentCount} attachment${attachmentCount === 1 ? "" : "s"} on file`
      : getHookLabel(attachmentStatus, "Attachments"),
    getHookLabel(attendanceStatus, "Attendance"),
    getHookLabel(signedAcknowledgmentStatus, "Signed acknowledgment"),
    getHookLabel(locationTimeStatus, "Location/time"),
  ];

  return {
    statusLabel:
      record?.verificationLevel != null
        ? getVerificationStatusLabel(record.verificationLevel)
        : "Verification hooks available",
    detailLabels,
    manualReviewStatus,
    timestampStatus,
    attachmentStatus,
    attendanceStatus,
    signedAcknowledgmentStatus,
    locationTimeStatus,
    attachmentCount,
  };
}
