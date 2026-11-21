import type { FMProofDomain } from "./fm-proof";

export type FMIdentityStatus =
  | "fragile"
  | "developing"
  | "active"
  | "stable"
  | "unclear";

export type FMIdentityDomainStatus = FMIdentityStatus;

export type FMIdentityTrend = "down" | "flat" | "up";

export type FMIdentityDomainSnapshot = {
  domain: FMProofDomain;
  status: FMIdentityStatus;
  trend: FMIdentityTrend;
  summary: string;
  proofCount30d: number;
  recoverySignal: boolean;
};

export type FMIdentitySnapshot = {
  userId: string;
  createdAt: string;
  overallSummary: string;
  domains: FMIdentityDomainSnapshot[];
  majorStrengths: string[];
  activeRisks: string[];
  nextPriority: string;
};
