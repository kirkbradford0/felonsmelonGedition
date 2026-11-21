import type { LiveJob, LiveJobsResponse } from "./live-jobs-types";

type LiveJobSearchOptions = {
  query: string;
  country: string;
  page: number;
  limit: number;
};

type HimalayasJob = {
  guid?: string;
  title?: string;
  excerpt?: string;
  companyName?: string;
  employmentType?: string;
  minSalary?: number | null;
  maxSalary?: number | null;
  currency?: string;
  locationRestrictions?: string[];
  description?: string;
  pubDate?: string;
  applicationLink?: string;
};

type RemoteJobsOrgJob = {
  id?: string;
  title?: string;
  url?: string;
  apply_url?: string;
  company?: {
    name?: string;
  };
  location?: string;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_text?: string | null;
  type?: string;
  description?: string;
  posted_at?: string;
};

const RECORD_SIGNAL_PATTERNS: Array<[RegExp, string]> = [
  [/\bfair chance\b/i, "fair chance mention"],
  [/\bsecond chance\b/i, "second chance mention"],
  [/\bban the box\b/i, "ban-the-box mention"],
  [/\bjustice[- ]?impacted\b/i, "justice-impacted wording"],
  [/\bbackground check\b/i, "background-check language"],
  [/\bequal opportunity employer\b/i, "equal-opportunity statement"],
];

const RISK_SIGNAL_PATTERNS: Array<[RegExp, string]> = [
  [/\bpay to apply\b/i, "pay-to-apply wording"],
  [/\bwire money\b/i, "wire-money request"],
  [/\bcrypto (deposit|fee|payment)\b/i, "crypto payment request"],
  [/\bcheck[- ]?cashing\b/i, "check-cashing scheme signal"],
  [/\bprocessing fee\b/i, "processing-fee wording"],
];

function stripHtml(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function calculateAgeDays(isoDate: string | null) {
  if (!isoDate) {
    return null;
  }

  const postedMs = new Date(isoDate).getTime();
  if (!Number.isFinite(postedMs)) {
    return null;
  }

  const diffDays = Math.floor((Date.now() - postedMs) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 ? diffDays : 0;
}

function collectSignals(content: string, patterns: Array<[RegExp, string]>) {
  const findings: string[] = [];

  for (const [pattern, label] of patterns) {
    if (pattern.test(content)) {
      findings.push(label);
    }
  }

  return findings;
}

function scoreJob(job: Pick<LiveJob, "ageDays" | "salaryText" | "applyUrl" | "recordSignals" | "riskSignals">) {
  let score = 45;

  if (job.ageDays !== null) {
    if (job.ageDays <= 3) {
      score += 20;
    } else if (job.ageDays <= 7) {
      score += 16;
    } else if (job.ageDays <= 14) {
      score += 12;
    } else if (job.ageDays <= 30) {
      score += 7;
    } else {
      score -= 6;
    }
  }

  if (job.salaryText) {
    score += 10;
  }

  const urlHost = (() => {
    try {
      return new URL(job.applyUrl).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();

  if (urlHost && !urlHost.includes("remotejobs.org") && !urlHost.includes("himalayas.app")) {
    score += 12;
  } else {
    score += 5;
  }

  score += job.recordSignals.length * 4;
  score -= job.riskSignals.length * 18;

  return clamp(score, 1, 99);
}

function formatSalaryText(min: number | null, max: number | null, currency: string | null) {
  if (!min && !max) {
    return null;
  }

  const prefix = currency ? `${currency} ` : "";
  if (min && max) {
    return `${prefix}${min.toLocaleString()} - ${max.toLocaleString()}`;
  }

  if (min) {
    return `${prefix}${min.toLocaleString()}+`;
  }

  return `${prefix}up to ${max!.toLocaleString()}`;
}

function normalizeHimalayasJob(job: HimalayasJob): LiveJob | null {
  const title = (job.title ?? "").trim();
  const company = (job.companyName ?? "").trim();
  const applyUrl = (job.applicationLink ?? "").trim();

  if (!title || !company || !applyUrl) {
    return null;
  }

  const description = stripHtml(job.description ?? "");
  const excerpt = (job.excerpt ?? "").trim() || description.slice(0, 220);
  const location = Array.isArray(job.locationRestrictions) && job.locationRestrictions.length
    ? job.locationRestrictions.join(", ")
    : "Remote";
  const postedAt = job.pubDate ?? null;
  const ageDays = calculateAgeDays(postedAt);

  const searchableText = `${title}\n${company}\n${excerpt}\n${description}`;
  const recordSignals = collectSignals(searchableText, RECORD_SIGNAL_PATTERNS);
  const riskSignals = collectSignals(searchableText, RISK_SIGNAL_PATTERNS);
  const salaryText = formatSalaryText(job.minSalary ?? null, job.maxSalary ?? null, job.currency ?? null);

  const normalized: LiveJob = {
    id: `himalayas:${job.guid ?? `${company}:${title}`}`,
    source: "himalayas",
    title,
    company,
    location,
    employmentType: (job.employmentType ?? "Unknown").trim() || "Unknown",
    remote: true,
    postedAt,
    ageDays,
    salaryText,
    minSalary: job.minSalary ?? null,
    maxSalary: job.maxSalary ?? null,
    currency: job.currency ?? null,
    applyUrl,
    sourceUrl: applyUrl,
    description,
    excerpt,
    trustScore: 0,
    recordSignals,
    riskSignals,
  };

  normalized.trustScore = scoreJob(normalized);
  return normalized;
}

function normalizeRemoteJobsOrgJob(job: RemoteJobsOrgJob): LiveJob | null {
  const title = (job.title ?? "").trim();
  const company = (job.company?.name ?? "").trim();
  const applyUrl = (job.apply_url ?? job.url ?? "").trim();

  if (!title || !company || !applyUrl) {
    return null;
  }

  const description = stripHtml(job.description ?? "");
  const excerpt = description.slice(0, 220);
  const location = (job.location ?? "Remote").trim() || "Remote";
  const postedAt = job.posted_at ?? null;
  const ageDays = calculateAgeDays(postedAt);

  const searchableText = `${title}\n${company}\n${excerpt}\n${description}`;
  const recordSignals = collectSignals(searchableText, RECORD_SIGNAL_PATTERNS);
  const riskSignals = collectSignals(searchableText, RISK_SIGNAL_PATTERNS);

  const normalized: LiveJob = {
    id: `remotejobs:${job.id ?? `${company}:${title}`}`,
    source: "remotejobs",
    title,
    company,
    location,
    employmentType: (job.type ?? "Unknown").trim() || "Unknown",
    remote: /remote/i.test(location),
    postedAt,
    ageDays,
    salaryText: job.salary_text ?? null,
    minSalary: job.salary_min ?? null,
    maxSalary: job.salary_max ?? null,
    currency: null,
    applyUrl,
    sourceUrl: (job.url ?? applyUrl).trim() || applyUrl,
    description,
    excerpt,
    trustScore: 0,
    recordSignals,
    riskSignals,
  };

  normalized.trustScore = scoreJob(normalized);
  return normalized;
}

async function fetchHimalayasJobs(options: LiveJobSearchOptions) {
  const url = new URL("https://himalayas.app/jobs/api/search");
  url.searchParams.set("q", options.query);
  url.searchParams.set("country", options.country);
  url.searchParams.set("sort", "recent");
  url.searchParams.set("page", String(options.page));

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`Himalayas API failed: ${response.status}`);
  }

  const payload = (await response.json()) as { jobs?: HimalayasJob[] };
  return Array.isArray(payload.jobs) ? payload.jobs.map(normalizeHimalayasJob).filter(Boolean) as LiveJob[] : [];
}

async function fetchRemoteJobsOrg(options: LiveJobSearchOptions) {
  const url = new URL("https://remotejobs.org/api/v1/jobs");
  url.searchParams.set("q", options.query);
  url.searchParams.set("limit", String(clamp(options.limit, 1, 50)));
  url.searchParams.set("offset", String((options.page - 1) * options.limit));

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`RemoteJobs API failed: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: RemoteJobsOrgJob[] };
  return Array.isArray(payload.data)
    ? payload.data.map(normalizeRemoteJobsOrgJob).filter(Boolean) as LiveJob[]
    : [];
}

function dedupeJobs(jobs: LiveJob[]) {
  const map = new Map<string, LiveJob>();

  for (const job of jobs) {
    const key = `${job.title.toLowerCase()}|${job.company.toLowerCase()}|${job.location.toLowerCase()}`;
    const existing = map.get(key);

    if (!existing || existing.trustScore < job.trustScore) {
      map.set(key, job);
    }
  }

  return [...map.values()];
}

export async function searchLiveJobs(options: LiveJobSearchOptions): Promise<LiveJobsResponse> {
  const query = options.query.trim() || "warehouse";
  const country = (options.country || "US").trim().toUpperCase();
  const page = clamp(Number.isFinite(options.page) ? options.page : 1, 1, 25);
  const limit = clamp(Number.isFinite(options.limit) ? options.limit : 12, 5, 20);

  const [himalayasResult, remoteJobsResult] = await Promise.allSettled([
    fetchHimalayasJobs({ query, country, page, limit }),
    fetchRemoteJobsOrg({ query, country, page, limit }),
  ]);

  const combined = [
    ...(himalayasResult.status === "fulfilled" ? himalayasResult.value : []),
    ...(remoteJobsResult.status === "fulfilled" ? remoteJobsResult.value : []),
  ];

  const jobs = dedupeJobs(combined)
    .sort((a, b) => b.trustScore - a.trustScore)
    .slice(0, limit);

  return {
    jobs,
    query,
    country,
    page,
    limit,
    fetchedAt: new Date().toISOString(),
    providerAttribution: [
      "Data source: Himalayas (himalayas.app)",
      "Data source: RemoteJobs.org (Powered by RemoteJobs.org)",
    ],
  };
}
