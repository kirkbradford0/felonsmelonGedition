export type IntegrityStatus = "verified" | "modified" | "suspicious";

export type SecurityEvent = {
  id: string;
  eventType: "meeting" | "module" | "assignment" | "print" | "verification";
  sessionId?: string;
  createdAt: string;
  integrityStatus: IntegrityStatus;
  reason?: string;
};

export type RateLimitResult = {
  allowed: boolean;
  reason?: string;
};
