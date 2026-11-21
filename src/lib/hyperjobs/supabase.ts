import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  HyperJobsApplication,
  HyperJobsRecommendation,
  HyperJobsStatus,
} from "./types";

type HyperJobsApplicationInsert = {
  fm_user_id: string;
  job_title: string;
  company: string;
  job_url: string | null;
  job_description: string;
  fit_score: number;
  recommendation: HyperJobsRecommendation;
  status: HyperJobsStatus;
  tailored_resume: string;
  cover_letter: string;
  ats_keywords: string[];
  match_reasons: string[];
  gap_reasons: string[];
  record_friendly: boolean;
  remote: boolean;
  salary_floor: number | null;
  record_statement_used: boolean;
  notes?: string | null;
};

type HyperJobsApplicationUpdate = {
  status: HyperJobsStatus;
  notes?: string | null;
};

const TABLE_NAME = "hyperjobs_applications";

export async function listHyperJobsApplications(client: SupabaseClient) {
  const { data, error } = await client
    .from(TABLE_NAME)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as HyperJobsApplication[];
}

export async function createHyperJobsApplication(
  client: SupabaseClient,
  payload: HyperJobsApplicationInsert,
) {
  const now = new Date().toISOString();

  const { data, error } = await client
    .from(TABLE_NAME)
    .insert({
      ...payload,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as HyperJobsApplication;
}

export async function getHyperJobsApplication(
  client: SupabaseClient,
  id: string,
) {
  const { data, error } = await client
    .from(TABLE_NAME)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data ?? null) as HyperJobsApplication | null;
}

export async function updateHyperJobsApplication(
  client: SupabaseClient,
  id: string,
  updates: HyperJobsApplicationUpdate,
) {
  const nextValues: Record<string, unknown> = {
    status: updates.status,
    updated_at: new Date().toISOString(),
  };

  if (updates.notes !== undefined) {
    nextValues.notes = updates.notes;
  }

  if (updates.status === "applied") {
    nextValues.applied_at = new Date().toISOString();
  }

  const { data, error } = await client
    .from(TABLE_NAME)
    .update(nextValues)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Application not found.");
  }

  return data as HyperJobsApplication;
}
