import type { LiveJob } from "../../hyperjobs/live-jobs-types";

export type ClawJobHit = Pick<
  LiveJob,
  | "id"
  | "title"
  | "company"
  | "location"
  | "applyUrl"
  | "trustScore"
  | "recordSignals"
  | "salaryText"
  | "excerpt"
  | "description"
  | "source"
>;

export type ClawPersistedResult = {
  skill: string;
  cityState: string;
  employerTarget: string;
  searchedAt: string;
  sparkyNarration: string;
  resultCount: number;
  topJob: ClawJobHit | null;
};

export type ClawSearchResponse = {
  ok: boolean;
  skill: string;
  query: string;
  sparkyNarration: string;
  topJob: ClawJobHit | null;
  jobs: ClawJobHit[];
  resultCount: number;
  fetchedAt: string;
  error?: string;
};