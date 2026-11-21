"use client";

// Thin client for the SPINGO member-workflow APIs. All calls are token-authenticated
// with the current Supabase session; nothing here stores or logs credentials.

import { getSessionAccessToken } from "../supabase";
import type {
  CommunicationPreferencesRow,
  EmploymentInterestRow,
  MemberProfileRow,
  NarrativeRow,
  NarrativeSaveInput,
  NarrativeSummary,
} from "../../types/member-workflows";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

async function authedFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<ApiResult<T>> {
  const token = await getSessionAccessToken();

  if (!token) {
    return { ok: false, error: "Sign in to continue.", status: 401 };
  }

  try {
    const response = await fetch(path, {
      method: init?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });

    const data = (await response.json().catch(() => null)) as
      | (T & { ok?: boolean; error?: string })
      | null;

    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error ?? `Request failed (${response.status}).`,
        status: response.status,
      };
    }

    return { ok: true, data: data as T };
  } catch {
    return {
      ok: false,
      error: "Could not reach the server. Check your connection and try again.",
      status: 0,
    };
  }
}

export function fetchMemberProfile() {
  return authedFetch<{
    profile: MemberProfileRow | null;
    nextPath: string;
    notice: string;
  }>("/api/member/profile");
}

export function saveMemberProfile(input: Record<string, unknown>) {
  return authedFetch<{
    profile: MemberProfileRow;
    profileComplete: boolean;
    warnings: string[];
    nextPath: string;
    notice: string;
  }>("/api/member/profile", { method: "PUT", body: input });
}

export function fetchEmploymentInterest() {
  return authedFetch<{
    interest: EmploymentInterestRow | null;
    notice: string;
  }>("/api/employment/interest");
}

export function saveEmploymentInterest(input: Record<string, unknown>) {
  return authedFetch<{
    interest: EmploymentInterestRow;
    submitted: boolean;
    warnings: string[];
    notice: string;
  }>("/api/employment/interest", { method: "POST", body: input });
}

export function listNarratives() {
  return authedFetch<{
    narratives: NarrativeSummary[];
    privacyNotice: string;
    limitsNotice: string;
  }>("/api/narratives");
}

export function createNarrative(input: {
  title?: string;
  narrativeType?: string;
  draftData?: Record<string, unknown>;
}) {
  return authedFetch<{ narrative: NarrativeSummary; privacyNotice: string }>(
    "/api/narratives",
    { method: "POST", body: input },
  );
}

export function getNarrative(id: string) {
  return authedFetch<{ narrative: NarrativeRow; privacyNotice: string }>(
    `/api/narratives/${encodeURIComponent(id)}`,
  );
}

export function saveNarrativeDraft(id: string, input: NarrativeSaveInput) {
  return authedFetch<{
    saved: boolean;
    id: string;
    revision: number;
    savedAt: string;
    privacyNotice: string;
  }>(`/api/narratives/${encodeURIComponent(id)}`, { method: "PUT", body: input });
}

export function narrativeAction(
  id: string,
  input: { action: "complete" | "reopen" | "share" | "unshare"; generatedText?: string; title?: string },
) {
  return authedFetch<{
    id: string;
    action: string;
    revision: number;
    privacyNotice: string;
  }>(`/api/narratives/${encodeURIComponent(id)}`, { method: "POST", body: input });
}

export function deleteNarrative(id: string) {
  return authedFetch<{ deleted: boolean }>(
    `/api/narratives/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export function fetchPreferences() {
  return authedFetch<{
    preferences: CommunicationPreferencesRow;
    unsubscribeUrl: string;
  }>("/api/preferences");
}

export function savePreferences(input: Record<string, unknown>) {
  return authedFetch<{
    preferences: CommunicationPreferencesRow;
    unsubscribeUrl: string;
  }>("/api/preferences", { method: "PUT", body: input });
}
