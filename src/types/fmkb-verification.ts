export type VerificationLevel =
  | "self"
  | "timestamp"
  | "witness"
  | "manual-review"
  | "attendance"
  | "signed-acknowledgment";

export type VerificationAttachment = {
  id: string;
  label: string;
  fileName?: string;
  uploadedAt?: string;
  kind?: "document" | "image" | "pdf" | "other";
};

export type VerificationHookStatus =
  | "not-started"
  | "available"
  | "pending"
  | "confirmed";

export type VerificationRecord = {
  id: string;
  sessionId: string;
  userId: string;
  verificationLevel: VerificationLevel;
  integrityStatus: "verified" | "modified" | "suspicious";
  integrityHash: string;
  code: string;
  createdAt: string;
  eventHash: string;
  moduleId?: string;
  assignmentId?: string;
  witnessName?: string;
  witnessRole?: string;
  witnessConfirmedAt?: string;
  moduleName?: string;
  assignment?: string;
  status?: string;
  reason?: string;
  verificationSource?:
    | "self"
    | "timestamp"
    | "manual-review"
    | "attendance-confirmed"
    | "signed-acknowledgment"
    | "attachment-on-file"
    | "location-time-ready";
  adminVerifiedBy?: string;
  adminVerifiedRole?: string;
  adminVerifiedAt?: string;
  attendanceConfirmedBy?: string;
  attendanceConfirmedAt?: string;
  signedAcknowledgmentBy?: string;
  signedAcknowledgmentAt?: string;
  locationVerifiedAt?: string;
  locationVerificationStatus?: VerificationHookStatus;
  attachments?: VerificationAttachment[];
  attachmentCount?: number;
};
