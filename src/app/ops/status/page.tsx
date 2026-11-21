import { getOpsReadinessStatus } from "../../../lib/ops/readiness";
import FMEventBreadcrumbsPanel from "../../../components/ops/FMEventBreadcrumbsPanel";
import type {
  EnvVarStatus,
  ReadinessBlock,
  ReadinessState,
} from "../../../types/ops-status";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const statusTone: Record<ReadinessState, string> = {
  READY: "border-emerald-400/40 bg-emerald-950/50 text-emerald-200",
  WARN: "border-amber-400/40 bg-amber-950/50 text-amber-200",
  BLOCKED: "border-red-400/40 bg-red-950/50 text-red-200",
  UNKNOWN: "border-white/15 bg-white/10 text-white/70",
};

function StatusBadge({ status }: { status: ReadinessState }) {
  return (
    <span
      className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusTone[status]}`}
    >
      {status}
    </span>
  );
}

function Panel({
  block,
  children,
}: {
  block: ReadinessBlock;
  children?: React.ReactNode;
}) {
  return (
    <section className="border border-white/10 bg-[#101010] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
            {block.label}
          </p>
        </div>
        <StatusBadge status={block.status} />
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-6 text-white/70">
        {block.checks.map((check) => (
          <li key={check}>{check}</li>
        ))}
      </ul>
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}

function EnvRow({ variable }: { variable: EnvVarStatus }) {
  return (
    <tr className="border-t border-white/10">
      <td className="py-3 pr-4 font-mono text-xs text-white">{variable.key}</td>
      <td className="py-3 pr-4">
        <StatusBadge status={variable.present ? "READY" : variable.required ? "BLOCKED" : "WARN"} />
      </td>
      <td className="py-3 pr-4 text-white/60">
        {variable.required ? "Required" : "Optional"}
      </td>
      <td className="py-3 text-white/60">{variable.purpose}</td>
    </tr>
  );
}

export default function OpsStatusPage() {
  const readiness = getOpsReadinessStatus();

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="border border-white/10 bg-[#101010] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
            FM Ops
          </p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-white sm:text-4xl">
                Deployment readiness
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-white/65">
                Internal status surface for runtime parity, env readiness,
                Vercel link detection, and Supabase launch checks.
              </p>
            </div>
            <p className="font-mono text-xs text-white/45">
              {readiness.generatedAt}
            </p>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Panel block={readiness.build} />
          <Panel block={readiness.deployment}>
            <div className="grid gap-2 text-sm text-white/65">
              <p>
                Project:{" "}
                <span className="text-white">
                  {readiness.deployment.vercel.projectName ?? "Unavailable"}
                </span>
              </p>
              <p>
                Source:{" "}
                <span className="text-white">
                  {readiness.deployment.vercel.source}
                </span>
              </p>
              <p>
                Environment:{" "}
                <span className="text-white">
                  {readiness.deployment.vercel.environment ?? "Local"}
                </span>
              </p>
            </div>
          </Panel>
          <Panel
            block={{
              status: readiness.supabase.status,
              label: "Supabase readiness",
              checks: readiness.supabase.notes,
            }}
          >
            <div className="grid gap-2 text-sm text-white/65">
              <p>
                Migrations:{" "}
                <span className="text-white">
                  {readiness.supabase.migrationsExist
                    ? readiness.supabase.migrationCount
                    : "None"}
                </span>
              </p>
              <p>
                Schema source-controlled:{" "}
                <span className="text-white">
                  {readiness.supabase.schemaSourceControlled ? "Yes" : "No"}
                </span>
              </p>
              <p>
                RLS verification:{" "}
                <span className="text-white">
                  {readiness.supabase.rlsVerification}
                </span>
              </p>
            </div>
          </Panel>
        </section>

        <section className="border border-white/10 bg-[#101010] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
                Runtime
              </p>
              <p className="mt-2 text-xl font-bold text-white">
                {readiness.runtime.currentVersion}
              </p>
            </div>
            <StatusBadge
              status={readiness.runtime.matchesPinnedMajor ? "READY" : "WARN"}
            />
          </div>
          <p className="mt-4 text-sm leading-6 text-white/65">
            package.json requires Node{" "}
            <span className="font-mono text-white">
              {readiness.runtime.packageEngine ?? "unset"}
            </span>
            . Local/dev runtime should match Vercel before deploy.
          </p>
        </section>

        <section className="border border-white/10 bg-[#101010] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
              Environment
            </p>
            <StatusBadge status={readiness.env.status} />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.18em] text-white/40">
                <tr>
                  <th className="pb-3 pr-4">Variable</th>
                  <th className="pb-3 pr-4">Presence</th>
                  <th className="pb-3 pr-4">Tier</th>
                  <th className="pb-3">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {readiness.env.variables.map((variable) => (
                  <EnvRow key={variable.key} variable={variable} />
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="border border-white/10 bg-[#101010] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
            Supabase source-control truth
          </p>
          <div className="mt-4 grid gap-3 text-sm text-white/70 md:grid-cols-2">
            <div className="border border-white/10 bg-black p-4">
              <p className="font-semibold text-white">Migrations</p>
              <p className="mt-2">
                {readiness.supabase.migrationFiles.length
                  ? readiness.supabase.migrationFiles.join(", ")
                  : "No migration files found."}
              </p>
            </div>
            <div className="border border-white/10 bg-black p-4">
              <p className="font-semibold text-white">Schema + RLS</p>
              <p className="mt-2">
                Tables:{" "}
                {readiness.supabase.inferredTables.length
                  ? readiness.supabase.inferredTables.join(", ")
                  : "Unknown"}
              </p>
              <p className="mt-2">
                RLS tables:{" "}
                {readiness.supabase.rlsEnabledTables.length
                  ? readiness.supabase.rlsEnabledTables.join(", ")
                  : "Unknown"}
              </p>
              <p className="mt-2">
                Policies declared: {readiness.supabase.policyCount}
              </p>
            </div>
          </div>
        </section>

        <FMEventBreadcrumbsPanel />
      </div>
    </main>
  );
}
