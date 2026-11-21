"use client";

import Link from "next/link";
import FMPortalAccessGate from "../../../components/portal/FMPortalAccessGate";

const DEV_LINKS = [
  {
    label: "Ops readiness",
    href: "/ops/status",
    description: "Env vars, deploy posture, Supabase wiring, and launch blockers.",
  },
  {
    label: "Auth status API",
    href: "/api/auth/status",
    description: "Runtime auth configuration and password policy.",
  },
  {
    label: "Sparky session log",
    href: "/admin/sessions",
    description: "Training data and coach session review for model iteration.",
  },
  {
    label: "Member dashboard",
    href: "/app/dashboard",
    description: "Jump into the product surface as a member would see it.",
  },
  {
    label: "Portal picker",
    href: "/portal",
    description: "Switch between member, developer, and state lanes.",
  },
] as const;

export default function DeveloperPortalPage() {
  return (
    <FMPortalAccessGate portalId="developer" portalLabel="Developer">
      <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="rounded-3xl border border-orange-400/25 bg-[#1a0d05] p-8 shadow-[0_0_40px_rgba(249,115,22,0.08)]">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-orange-300">
              Developer Portal
            </p>
            <h1 className="mt-4 text-4xl font-black">Ship without breaking auth</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/70">
              This lane is for engineers and operators. Use it to verify deploy health, inspect
              auth wiring, and debug coach sessions without wandering through member flows blind.
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            {DEV_LINKS.map((link) => (
              <Link
                className="rounded-2xl border border-white/10 bg-[#111111] p-5 transition hover:border-orange-400/30 hover:bg-[#151515]"
                href={link.href}
                key={link.href}
              >
                <p className="text-sm font-black text-white">{link.label}</p>
                <p className="mt-2 text-xs leading-6 text-white/60">{link.description}</p>
              </Link>
            ))}
          </section>

          <section className="rounded-2xl border border-orange-400/20 bg-orange-500/5 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">
              Allowlist
            </p>
            <p className="mt-3 text-sm leading-7 text-white/70">
              Access is controlled by <code className="text-orange-200">FM_PORTAL_DEVELOPER_EMAILS</code>{" "}
              on the server. Comma-separated emails. No allowlist means nobody gets in — including you
              until you add yourself.
            </p>
          </section>
        </div>
      </main>
    </FMPortalAccessGate>
  );
}