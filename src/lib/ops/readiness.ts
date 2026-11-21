import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type {
  EnvVarStatus,
  OpsReadinessStatus,
  ReadinessBlock,
  ReadinessState,
  RuntimeStatus,
  SupabaseOpsStatus,
  VercelProjectInfo,
} from "../../types/ops-status";

const PINNED_NODE_ENGINE = "22.x";
const REQUIRED_ENV: EnvVarStatus[] = [
  {
    key: "NEXT_PUBLIC_SUPABASE_URL",
    present: false,
    required: true,
    scope: "public",
    purpose: "Supabase project URL",
  },
  {
    key: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    present: false,
    required: true,
    scope: "public",
    purpose: "Supabase anon client key",
  },
];

const OPTIONAL_ENV: EnvVarStatus[] = [
  {
    key: "NEXT_PUBLIC_APP_URL",
    present: false,
    required: false,
    scope: "public",
    purpose: "Canonical app URL",
  },
  {
    key: "FM_PORTAL_DEVELOPER_EMAILS",
    present: false,
    required: false,
    scope: "server",
    purpose: "Comma-separated emails allowed into the developer portal",
  },
  {
    key: "FM_PORTAL_STATE_EMAILS",
    present: false,
    required: false,
    scope: "server",
    purpose: "Comma-separated emails allowed into the state/partner portal",
  },
  {
    key: "INVESTOR_PIN",
    present: false,
    required: false,
    scope: "server",
    purpose: "4-digit PIN for /investors easter egg deck",
  },
  {
    key: "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    present: false,
    required: false,
    scope: "public",
    purpose: "Stripe client key",
  },
  {
    key: "STRIPE_SECRET_KEY",
    present: false,
    required: false,
    scope: "server",
    purpose: "Stripe server key",
  },
  {
    key: "STRIPE_FM_PLUS_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "FM+ checkout price",
  },
  {
    key: "STRIPE_FOUNDING_MELON_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "FM+ checkout price fallback",
  },
  {
    key: "STRIPE_PACKET_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "PDF packet unlock price",
  },
  {
    key: "STRIPE_EXPORT_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "Legacy PDF packet unlock price fallback",
  },
  {
    key: "STRIPE_SPONSOR_PASS_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "Sponsor checkout price",
  },
  {
    key: "STRIPE_SPONSOR_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "Sponsor checkout fallback price",
  },
  {
    key: "STRIPE_ORG_PILOT_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "Org pilot checkout price",
  },
  {
    key: "STRIPE_PRICE_ID",
    present: false,
    required: false,
    scope: "server",
    purpose: "Legacy Stripe checkout fallback price",
  },
  {
    key: "RESEND_API_KEY",
    present: false,
    required: false,
    scope: "server",
    purpose: "Send onboarding reminder emails",
  },
  {
    key: "FM_REMINDER_FROM_EMAIL",
    present: false,
    required: false,
    scope: "server",
    purpose: "Sender for onboarding reminder emails (default felonsmelon@gmail.com)",
  },
  {
    key: "CRON_SECRET",
    present: false,
    required: false,
    scope: "server",
    purpose: "Authorize Vercel cron for onboarding reminders",
  },
  {
    key: "FM_STRIPE_OPERATOR_EMAIL",
    present: false,
    required: false,
    scope: "server",
    purpose: "Stripe billing operator inbox (default kirkbradford0@gmail.com)",
  },
  {
    key: "FM_STRIPE_OPERATOR_EMAIL_ALT",
    present: false,
    required: false,
    scope: "server",
    purpose: "Alternate Stripe billing inbox (default kirkbradford1@icloud.com)",
  },
];

type PackageJsonShape = {
  engines?: {
    node?: string;
  };
  scripts?: Record<string, string>;
};

type VercelProjectFile = {
  projectId: string;
  orgId: string;
  projectName: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function readJsonFile(filePath: string): unknown | null {
  if (!existsSync(filePath)) {
    return null;
  }

  try {
    return JSON.parse(readFileSync(filePath, "utf8")) as unknown;
  } catch {
    return null;
  }
}

function readPackageJson(): PackageJsonShape {
  const parsed = readJsonFile(path.join(process.cwd(), "package.json"));

  if (!isRecord(parsed)) {
    return {};
  }

  const engines = isRecord(parsed.engines) ? parsed.engines : {};
  const scripts = isRecord(parsed.scripts)
    ? Object.fromEntries(
        Object.entries(parsed.scripts).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : undefined;

  return {
    engines: {
      node: typeof engines.node === "string" ? engines.node : undefined,
    },
    scripts,
  };
}

function parseMajor(version: string | null | undefined) {
  if (!version) {
    return null;
  }

  const match = version.match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

function getRuntimeStatus(packageEngine: string | null): RuntimeStatus {
  const currentVersion = process.version;
  const currentMajor = parseMajor(currentVersion);
  const packageEngineMajor = parseMajor(packageEngine);

  return {
    currentVersion,
    currentMajor,
    packageEngine,
    packageEngineMajor,
    matchesPinnedMajor: Boolean(
      currentMajor && packageEngineMajor && currentMajor === packageEngineMajor,
    ),
  };
}

function resolveEnvVars() {
  const variables = [...REQUIRED_ENV, ...OPTIONAL_ENV].map((variable) => ({
    ...variable,
    present: Boolean(process.env[variable.key]),
  }));
  const requiredReady = variables
    .filter((variable) => variable.required)
    .every((variable) => variable.present);

  return {
    status: requiredReady ? "READY" : "BLOCKED",
    requiredReady,
    variables,
  } satisfies OpsReadinessStatus["env"];
}

function parseVercelProjectFile(value: unknown): VercelProjectFile | null {
  if (!isRecord(value)) {
    return null;
  }

  const projectId = value.projectId;
  const orgId = value.orgId;
  const projectName = value.projectName;

  if (
    typeof projectId !== "string" ||
    typeof orgId !== "string" ||
    typeof projectName !== "string"
  ) {
    return null;
  }

  return { projectId, orgId, projectName };
}

function getVercelProjectInfo(): VercelProjectInfo {
  const localProject = parseVercelProjectFile(
    readJsonFile(path.join(process.cwd(), ".vercel", "project.json")),
  );

  if (localProject) {
    return {
      linked: true,
      projectId: localProject.projectId,
      orgId: localProject.orgId,
      projectName: localProject.projectName,
      environment: process.env.VERCEL_ENV ?? null,
      deploymentUrl: process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : null,
      source: "local-project-file",
    };
  }

  if (process.env.VERCEL) {
    return {
      linked: true,
      projectId: null,
      orgId: null,
      projectName: process.env.VERCEL_PROJECT_PRODUCTION_URL ?? null,
      environment: process.env.VERCEL_ENV ?? null,
      deploymentUrl: process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : null,
      source: "vercel-runtime",
    };
  }

  return {
    linked: false,
    projectId: null,
    orgId: null,
    projectName: null,
    environment: null,
    deploymentUrl: null,
    source: "unavailable",
  };
}

function getBuildReadiness(
  packageJson: PackageJsonShape,
  runtime: RuntimeStatus,
): ReadinessBlock {
  const hasBuildScript = Boolean(packageJson.scripts?.build);
  const hasLintScript = Boolean(packageJson.scripts?.lint);
  const enginePinned = packageJson.engines?.node === PINNED_NODE_ENGINE;
  const status: ReadinessState =
    enginePinned && hasBuildScript && hasLintScript
      ? runtime.matchesPinnedMajor
        ? "READY"
        : "WARN"
      : "BLOCKED";

  return {
    status,
    label: status === "READY" ? "Build ready" : "Build needs attention",
    checks: [
      enginePinned
        ? `Node engine pinned to ${PINNED_NODE_ENGINE}`
        : `Node engine must be ${PINNED_NODE_ENGINE}`,
      hasBuildScript ? "Build script present" : "Missing build script",
      hasLintScript ? "Lint script present" : "Missing lint script",
      runtime.matchesPinnedMajor
        ? `Runtime matches pinned major: ${runtime.currentVersion}`
        : `Runtime mismatch: running ${runtime.currentVersion}, package expects ${packageJson.engines?.node ?? "unset"}`,
    ],
  };
}

function getDeploymentReadiness({
  envReady,
  runtime,
  vercel,
}: {
  envReady: boolean;
  runtime: RuntimeStatus;
  vercel: VercelProjectInfo;
}): ReadinessBlock & { vercel: VercelProjectInfo } {
  const status: ReadinessState = !envReady
    ? "BLOCKED"
    : vercel.linked && runtime.matchesPinnedMajor
      ? "READY"
      : "WARN";

  return {
    status,
    label:
      status === "READY"
        ? "Deployment ready"
        : status === "BLOCKED"
          ? "Deployment blocked"
          : "Deployment partially ready",
    checks: [
      envReady
        ? "Required runtime env vars present"
        : "Missing required runtime env vars",
      vercel.linked
        ? "Vercel project link detected"
        : "Vercel project link unavailable at runtime",
      runtime.matchesPinnedMajor
        ? "Runtime major matches package engine"
        : "Runtime major does not match package engine",
    ],
    vercel,
  };
}

function readMigrationFiles() {
  const migrationsPath = path.join(process.cwd(), "supabase", "migrations");

  if (!existsSync(migrationsPath)) {
    return [];
  }

  return readdirSync(migrationsPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => {
      const filePath = path.join(migrationsPath, entry.name);
      return {
        name: entry.name,
        content: readFileSync(filePath, "utf8"),
      };
    });
}

function getCreatedTables(sql: string) {
  const matches = sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z0-9_]+)/gi);
  return Array.from(matches, (match) => match[1]);
}

function getRlsEnabledTables(sql: string) {
  const matches = sql.matchAll(/alter\s+table\s+(?:public\.)?([a-z0-9_]+)\s+enable\s+row\s+level\s+security/gi);
  return Array.from(matches, (match) => match[1]);
}

function getSupabaseStatus(envReady: boolean): SupabaseOpsStatus {
  const migrationFiles = readMigrationFiles();
  const createdTables = new Set<string>();
  const rlsTables = new Set<string>();
  let policyCount = 0;

  for (const migration of migrationFiles) {
    for (const table of getCreatedTables(migration.content)) {
      createdTables.add(table);
    }

    for (const table of getRlsEnabledTables(migration.content)) {
      rlsTables.add(table);
    }

    policyCount += Array.from(
      migration.content.matchAll(/create\s+policy\s+/gi),
    ).length;
  }

  const migrationsExist = migrationFiles.length > 0;
  const schemaSourceControlled = createdTables.size > 0;
  const rlsSourceControlled = rlsTables.size > 0 && policyCount > 0;
  const status: ReadinessState = !envReady
    ? "BLOCKED"
    : schemaSourceControlled && rlsSourceControlled
      ? "WARN"
      : "UNKNOWN";

  return {
    status,
    envReady,
    migrationsExist,
    migrationCount: migrationFiles.length,
    migrationFiles: migrationFiles.map((migration) => migration.name),
    schemaSourceControlled,
    inferredTables: Array.from(createdTables).sort(),
    rlsEnabledTables: Array.from(rlsTables).sort(),
    policyCount,
    schemaVerification: schemaSourceControlled ? "CONFIRMED" : "STUBBED",
    rlsVerification: rlsSourceControlled ? "CONFIRMED" : "UNKNOWN",
    notes: [
      envReady
        ? "Supabase env vars are present."
        : "Supabase URL/key are missing.",
      migrationsExist
        ? `${migrationFiles.length} Supabase migration file(s) found.`
        : "No Supabase migration files found.",
      schemaSourceControlled
        ? "Schema is source-controlled in migrations."
        : "Schema is not source-controlled yet.",
      rlsSourceControlled
        ? "RLS is declared in migrations. Live database verification is still unknown."
        : "RLS declaration not found in migrations.",
    ],
  };
}

export function getOpsReadinessStatus(): OpsReadinessStatus {
  const packageJson = readPackageJson();
  const packageEngine = packageJson.engines?.node ?? null;
  const runtime = getRuntimeStatus(packageEngine);
  const env = resolveEnvVars();
  const vercel = getVercelProjectInfo();

  return {
    generatedAt: new Date().toISOString(),
    runtime,
    env,
    build: getBuildReadiness(packageJson, runtime),
    deployment: getDeploymentReadiness({
      envReady: env.requiredReady,
      runtime,
      vercel,
    }),
    supabase: getSupabaseStatus(env.requiredReady),
  };
}
