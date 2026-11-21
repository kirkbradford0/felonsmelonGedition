"use client";

import { getSupabaseBrowserClient } from "../supabase";
import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "../fm-user-scope";
import { scoreJob } from "./scoreJob";
import { KIRK_RESUME_PROFILES } from "./seedProfiles";
import { SAMPLE_JOBS } from "./sampleJobs";
import type { JobStatus, NormalizedJob, ResumeProfile } from "./types";

const JOBS_KEY = "fm-job-engine-jobs";
const PROFILES_KEY = "fm-job-engine-profiles";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function withScores(jobs: NormalizedJob[], profiles: ResumeProfile[]) {
  return jobs
    .map((job) => {
      const score = scoreJob(job, profiles);

      return {
        ...job,
        fit_score: score.fit_score,
        risk_level: score.risk_level,
        recommended_action: score.recommended_action,
        resume_profile_used: score.matched_profile?.profile_key ?? null,
        red_flags: score.red_flags,
        status: job.status ?? "SAVED",
      };
    })
    .sort((left, right) => (right.fit_score ?? 0) - (left.fit_score ?? 0));
}

function saveLocalJobs(jobs: NormalizedJob[]) {
  if (!canUseStorage()) {
    return;
  }

  saveScopedStorageValue(JOBS_KEY, JSON.stringify(jobs));
}

export function loadLocalProfiles() {
  if (!canUseStorage()) {
    return KIRK_RESUME_PROFILES;
  }

  const stored = loadScopedStorageValue(PROFILES_KEY);

  if (!stored) {
    saveScopedStorageValue(PROFILES_KEY, JSON.stringify(KIRK_RESUME_PROFILES));
    return KIRK_RESUME_PROFILES;
  }

  return JSON.parse(stored) as ResumeProfile[];
}

export async function seedResumeProfiles(userId: string) {
  const profiles = loadLocalProfiles();
  const client = getSupabaseBrowserClient();

  if (!client || userId === "draft-local") {
    return profiles;
  }

  const { data } = await client
    .from("fm_resume_profiles")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  if (data?.length) {
    return profiles;
  }

  await client.from("fm_resume_profiles").insert(
    profiles.map((profile) => ({
      user_id: userId,
      profile_key: profile.profile_key,
      display_name: profile.display_name,
      summary: profile.summary ?? null,
      skills: profile.skills,
      experience_bullets: profile.experience_bullets,
      keywords: profile.keywords,
      is_default: Boolean(profile.is_default),
    })),
  );

  return profiles;
}

export async function loadJobs(userId = "draft-local") {
  const profiles = loadLocalProfiles();
  const client = getSupabaseBrowserClient();

  if (client && userId !== "draft-local") {
    const { data, error } = await client
      .from("fm_jobs")
      .select("*")
      .eq("user_id", userId)
      .order("fit_score", { ascending: false });

    if (!error && data?.length) {
      return withScores(data as NormalizedJob[], profiles);
    }
  }

  if (!canUseStorage()) {
    return withScores(SAMPLE_JOBS, profiles);
  }

  const stored = loadScopedStorageValue(JOBS_KEY);
  const jobs = stored ? (JSON.parse(stored) as NormalizedJob[]) : SAMPLE_JOBS;

  if (!stored) {
    saveLocalJobs(jobs);
  }

  return withScores(jobs, profiles);
}

export async function updateJobStatus(
  userId: string,
  jobId: string,
  status: JobStatus,
  extra?: Partial<NormalizedJob>,
) {
  const jobs = await loadJobs(userId);
  const updatedAt = new Date().toISOString();
  const nextJobs = jobs.map((job) =>
    job.id === jobId
      ? {
          ...job,
          ...extra,
          status,
          updated_at: updatedAt,
        }
      : job,
  );

  saveLocalJobs(nextJobs);

  const client = getSupabaseBrowserClient();

  if (client && userId !== "draft-local" && !jobId.startsWith("sample-")) {
    await client
      .from("fm_jobs")
      .update({
        status,
        follow_up_date: extra?.follow_up_date ?? null,
        notes: extra?.notes ?? null,
        updated_at: updatedAt,
      })
      .eq("id", jobId)
      .eq("user_id", userId);
  }

  return nextJobs;
}
