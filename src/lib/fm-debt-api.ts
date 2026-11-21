"use client";

import { getSupabaseBrowserClient } from "./supabase";
import type {
  DebtApiResponse,
  FMDebtSituationInput,
  FMDebtSituationRecord,
} from "../types/fm-financial";

async function getAuthHeaders() {
  const client = getSupabaseBrowserClient();

  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const {
    data: { session },
  } = await client.auth.getSession();
  const token = session?.access_token;

  if (!token) {
    throw new Error("Sign in to save debt context.");
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function parseDebtResponse(response: Response) {
  const data = (await response.json()) as DebtApiResponse;

  if (!response.ok || !data.ok) {
    throw new Error(data.ok ? "Debt profile request failed." : data.error);
  }

  return data.debtProfile;
}

export async function fetchDebtProfile(): Promise<FMDebtSituationRecord | null> {
  const headers = await getAuthHeaders();
  const response = await fetch("/api/financial/debt", {
    cache: "no-store",
    headers,
  });

  return parseDebtResponse(response);
}

export async function saveDebtProfile(input: FMDebtSituationInput) {
  const headers = await getAuthHeaders();
  const response = await fetch("/api/financial/debt", {
    body: JSON.stringify(input),
    headers,
    method: "POST",
  });

  return parseDebtResponse(response);
}

export async function updateDebtProfile(input: FMDebtSituationInput) {
  const headers = await getAuthHeaders();
  const response = await fetch("/api/financial/debt", {
    body: JSON.stringify(input),
    headers,
    method: "PATCH",
  });

  return parseDebtResponse(response);
}
