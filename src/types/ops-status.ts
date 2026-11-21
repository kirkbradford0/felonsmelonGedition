export type ReadinessState = "READY" | "WARN" | "BLOCKED" | "UNKNOWN";
export type VerificationState = "CONFIRMED" | "UNKNOWN" | "STUBBED";

export type EnvVarStatus = {
  key: string;
  present: boolean;
  required: boolean;
  scope: "public" | "server";
  purpose: string;
};

export type RuntimeStatus = {
  currentVersion: string;
  currentMajor: number | null;
  packageEngine: string | null;
  packageEngineMajor: number | null;
  matchesPinnedMajor: boolean;
};

export type VercelProjectInfo = {
  linked: boolean;
  projectId: string | null;
  orgId: string | null;
  projectName: string | null;
  environment: string | null;
  deploymentUrl: string | null;
  source: "local-project-file" | "vercel-runtime" | "unavailable";
};

export type ReadinessBlock = {
  status: ReadinessState;
  label: string;
  checks: string[];
};

export type SupabaseOpsStatus = {
  status: ReadinessState;
  envReady: boolean;
  migrationsExist: boolean;
  migrationCount: number;
  migrationFiles: string[];
  schemaSourceControlled: boolean;
  inferredTables: string[];
  rlsEnabledTables: string[];
  policyCount: number;
  schemaVerification: VerificationState;
  rlsVerification: VerificationState;
  notes: string[];
};

export type OpsReadinessStatus = {
  generatedAt: string;
  runtime: RuntimeStatus;
  env: {
    status: ReadinessState;
    requiredReady: boolean;
    variables: EnvVarStatus[];
  };
  build: ReadinessBlock;
  deployment: ReadinessBlock & {
    vercel: VercelProjectInfo;
  };
  supabase: SupabaseOpsStatus;
};
