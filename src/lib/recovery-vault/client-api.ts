"use client";

import { getSessionAccessToken } from "../supabase";

export async function getRecoveryVaultAuthHeaders() {
  const token = await getSessionAccessToken();

  if (!token) {
    throw new Error("Sign in to use FM Recovery Vault.");
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}
