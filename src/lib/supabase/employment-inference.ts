/**
 * Dedicated Employment Inference Supabase Client.
 *
 * MASTER DOCTRINE — STRICT ISOLATION:
 * Core recovery records, substance-use quarantine data, and raw private
 * narratives live exclusively in the Main Recovery DB (`NEXT_PUBLIC_SUPABASE_URL`).
 * Employment inference, job matching, and employer-facing signals use this
 * isolated Employment Inference client (`NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL`)
 * and must never join or query unapproved recovery tables.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "./config";

let employmentAnonClient: SupabaseClient | null = null;
let employmentServiceClient: SupabaseClient | null = null;

function cleanEnvValue(value: string | undefined): string {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

export function getEmploymentSupabaseConfig() {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL);
  const anonKey = cleanEnvValue(process.env.NEXT_PUBLIC_EMPLOYMENT_SUPABASE_ANON_KEY);
  const serviceRoleKey = cleanEnvValue(process.env.EMPLOYMENT_SUPABASE_SERVICE_ROLE_KEY);

  return { url, anonKey, serviceRoleKey };
}

/**
 * Verifies that the Employment Inference client is configured and strictly
 * isolated from the Core Recovery Supabase instance.
 */
export function isEmploymentSupabaseConfigured(): boolean {
  const { url, anonKey } = getEmploymentSupabaseConfig();
  return Boolean(url && anonKey);
}

export function assertEmploymentIsolation(): {
  isolated: boolean;
  reason: string | null;
} {
  const main = getPublicSupabaseConfig();
  const employment = getEmploymentSupabaseConfig();

  if (!employment.url || !employment.anonKey) {
    return {
      isolated: false,
      reason: "Employment Inference Supabase credentials are not configured.",
    };
  }

  if (main.url && employment.url.toLowerCase() === main.url.toLowerCase()) {
    return {
      isolated: false,
      reason:
        "Strict isolation violation: NEXT_PUBLIC_EMPLOYMENT_SUPABASE_URL must not match NEXT_PUBLIC_SUPABASE_URL.",
    };
  }

  return { isolated: true, reason: null };
}

export function getEmploymentSupabaseClient(): SupabaseClient | null {
  const { isolated } = assertEmploymentIsolation();
  if (!isolated) {
    return null;
  }

  const { url, anonKey } = getEmploymentSupabaseConfig();
  if (!employmentAnonClient) {
    employmentAnonClient = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  return employmentAnonClient;
}

export function getEmploymentSupabaseServiceClient(): SupabaseClient | null {
  const { isolated } = assertEmploymentIsolation();
  if (!isolated) {
    return null;
  }

  const { url, serviceRoleKey } = getEmploymentSupabaseConfig();
  if (!url || !serviceRoleKey) {
    return null;
  }

  if (!employmentServiceClient) {
    employmentServiceClient = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  return employmentServiceClient;
}
