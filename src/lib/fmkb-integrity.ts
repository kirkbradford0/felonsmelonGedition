type IntegrityPayload = {
  userId?: string;
  sessionId?: string;
  eventType: string;
  createdAt: string;
  moduleId?: string;
  assignmentId?: string;
  verificationCode?: string;
};

export async function generateIntegrityHash(payload: IntegrityPayload) {
  const normalized = JSON.stringify(payload);

  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const data = new TextEncoder().encode(normalized);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  return btoa(normalized);
}

export async function verifyIntegrityHash(
  payload: IntegrityPayload,
  expectedHash: string,
) {
  const recalculated = await generateIntegrityHash(payload);
  return recalculated === expectedHash;
}
