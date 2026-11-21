export type LiveJobSource = "himalayas" | "remotejobs";

export type LiveJobAction = "open" | "save" | "dismiss" | "use_for_tailor";

export interface LiveJob {
  id: string;
  source: LiveJobSource;
  title: string;
  company: string;
  location: string;
  employmentType: string;
  remote: boolean;
  postedAt: string | null;
  ageDays: number | null;
  salaryText: string | null;
  minSalary: number | null;
  maxSalary: number | null;
  currency: string | null;
  applyUrl: string;
  sourceUrl: string;
  description: string;
  excerpt: string;
  trustScore: number;
  recordSignals: string[];
  riskSignals: string[];
}

export interface LiveJobsResponse {
  jobs: LiveJob[];
  query: string;
  country: string;
  page: number;
  limit: number;
  fetchedAt: string;
  providerAttribution: string[];
}
