import { detectRedFlags } from "./redFlagDetector";
import type { JobScore, NormalizedJob, ResumeProfile } from "./types";

function textIncludesAny(source: string, values: string[]) {
  const normalized = source.toLowerCase();
  return values.some((value) => normalized.includes(value.toLowerCase()));
}

function getDaysSincePosted(postedAt?: string | null) {
  if (!postedAt) {
    return Number.POSITIVE_INFINITY;
  }

  const posted = new Date(postedAt).getTime();

  if (Number.isNaN(posted)) {
    return Number.POSITIVE_INFINITY;
  }

  return (Date.now() - posted) / (1000 * 60 * 60 * 24);
}

function getProfileMatch(job: NormalizedJob, profiles: ResumeProfile[]) {
  const haystack = `${job.title} ${job.company} ${job.raw_description}`.toLowerCase();
  const ranked = profiles
    .map((profile) => {
      const profileTerms = Array.from(
        new Set([...profile.skills, ...profile.keywords].map((item) => item.toLowerCase())),
      );
      const matchedKeywords = profileTerms.filter((keyword) => haystack.includes(keyword));

      return {
        profile,
        matchedKeywords,
      };
    })
    .sort((left, right) => right.matchedKeywords.length - left.matchedKeywords.length);

  return ranked[0] ?? { profile: null, matchedKeywords: [] };
}

export function scoreJob(job: NormalizedJob, profiles: ResumeProfile[]): JobScore {
  const redFlags = detectRedFlags(job.raw_description);
  const { profile, matchedKeywords } = getProfileMatch(job, profiles);
  const hasStrongKeywordMatch = matchedKeywords.length >= 2;
  const hasFlexibleSignal =
    job.job_type === "part_time" ||
    textIncludesAny(job.raw_description, ["flexible", "remote"]);
  const hasSmallCompanySignal =
    job.source === "direct" ||
    textIncludesAny(job.raw_description, ["small team", "family-owned", "privately owned", "local company"]);
  const highFlags = redFlags.filter((flag) => flag.severity === "high");
  const mediumFlags = redFlags.filter((flag) => flag.severity === "medium");

  let score = 3;

  if (hasStrongKeywordMatch) {
    score += 3;
  }

  if ((job.pay_min ?? 0) >= 1800) {
    score += 2;
  }

  if (hasFlexibleSignal) {
    score += 2;
  }

  if (hasSmallCompanySignal) {
    score += 1;
  }

  if (getDaysSincePosted(job.posted_at) <= 7) {
    score += 1;
  }

  if (redFlags.length) {
    score -= 3;
  }

  if (highFlags.length) {
    score -= 5;
  }

  const fit_score = Math.min(10, Math.max(1, score));
  const risk_level = fit_score >= 7 ? "LOW" : fit_score >= 4 ? "MEDIUM" : "HIGH";
  const recommended_action =
    fit_score <= 3 || highFlags.length
      ? "SKIP"
      : fit_score >= 7 && redFlags.length === 0
        ? "APPLY"
        : fit_score >= 5 && mediumFlags.length <= 1
          ? "APPLY_WITH_NOTE"
          : "REVIEW";

  return {
    fit_score,
    risk_level,
    recommended_action,
    matched_profile: profile,
    matched_keywords: matchedKeywords,
    red_flags: redFlags,
  };
}
