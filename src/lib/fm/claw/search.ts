import { searchLiveJobs } from "../../hyperjobs/live-jobs";
import type { LiveJob } from "../../hyperjobs/live-jobs-types";
import {
  buildClawQuery,
  CLAW_MIN_SKILL_LENGTH,
  formatSparkyNarration,
} from "./narration";
import type { ClawJobHit, ClawPersistedResult, ClawSearchResponse } from "./types";

export {
  SKILLS_TOP_QUESTION_ID,
  CLAW_MIN_SKILL_LENGTH,
  CLAW_DEBOUNCE_MS,
  buildClawQuery,
  formatSparkyNarration,
} from "./narration";

export function toClawJobHit(job: LiveJob): ClawJobHit {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    applyUrl: job.applyUrl,
    trustScore: job.trustScore,
    recordSignals: job.recordSignals,
    salaryText: job.salaryText,
    excerpt: job.excerpt,
    description: job.description,
    source: job.source,
  };
}

export async function runClawSearch(input: {
  skill: string;
  cityState?: string;
  employerTarget?: string;
  limit?: number;
}): Promise<ClawSearchResponse> {
  const skill = input.skill.trim();

  if (skill.length < CLAW_MIN_SKILL_LENGTH) {
    return {
      ok: false,
      skill,
      query: "",
      sparkyNarration: "",
      topJob: null,
      jobs: [],
      resultCount: 0,
      fetchedAt: new Date().toISOString(),
      error: "Skill must be at least 3 characters.",
    };
  }

  const query = buildClawQuery(input);
  const results = await searchLiveJobs({
    query,
    country: "US",
    page: 1,
    limit: input.limit ?? 8,
  });

  const jobs = results.jobs.map(toClawJobHit);
  const topJob = jobs[0] ?? null;
  const sparkyNarration = formatSparkyNarration({
    skill,
    topJob,
    cityState: input.cityState,
    resultCount: jobs.length,
  });

  return {
    ok: true,
    skill,
    query,
    sparkyNarration,
    topJob,
    jobs,
    resultCount: jobs.length,
    fetchedAt: results.fetchedAt,
  };
}

export function toClawPersistedResult(
  response: ClawSearchResponse,
  input: { cityState?: string; employerTarget?: string },
): ClawPersistedResult {
  return {
    skill: response.skill,
    cityState: (input.cityState ?? "").trim(),
    employerTarget: (input.employerTarget ?? "").trim(),
    searchedAt: response.fetchedAt,
    sparkyNarration: response.sparkyNarration,
    resultCount: response.resultCount,
    topJob: response.topJob,
  };
}