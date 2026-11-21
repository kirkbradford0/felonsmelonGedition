import type { ClawJobHit } from "./types";

export const FM_CLAW_PREFILL_KEY = "fm-claw-prefill-v1";

export type FMClawPrefill = {
  skill: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  jobDescription: string;
  savedAt: string;
};

export function saveClawPrefill(skill: string, job: ClawJobHit) {
  if (typeof window === "undefined") {
    return;
  }

  const payload: FMClawPrefill = {
    skill,
    jobTitle: job.title,
    company: job.company,
    jobUrl: job.applyUrl,
    jobDescription: job.description || job.excerpt,
    savedAt: new Date().toISOString(),
  };

  window.localStorage.setItem(FM_CLAW_PREFILL_KEY, JSON.stringify(payload));
}

export function readClawPrefill(): FMClawPrefill | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(FM_CLAW_PREFILL_KEY);
    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as FMClawPrefill;
  } catch {
    return null;
  }
}

export function clearClawPrefill() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(FM_CLAW_PREFILL_KEY);
}