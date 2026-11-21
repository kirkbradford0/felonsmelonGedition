"use client";

import Link from "next/link";
import FMPortalAccessGate from "../../../components/portal/FMPortalAccessGate";

const STATE_PANELS = [
  {
    title: "Outcomes summary",
    href: "/api/outcomes/summary",
    body: "Aggregated outcome signals for partner reporting. No raw member narratives in this lane.",
  },
  {
    title: "Compliance boundary",
    href: "/privacy",
    body: "Privacy posture, consent model, and what FM will not expose without explicit member permission.",
  },
  {
    title: "Recovery vault admin",
    href: "/recovery-vault/admin",
    body: "Facilitator and program administration surface. Restricted operational tooling.",
  },
  {
    title: "Partner network",
    href: "/partners",
    body: "Relationship and partner-facing surfaces for sponsor and organization workflows.",
  },
] as const;

const AUDIT_RULES = [
  "No bulk member export from this portal.",
  "No silent access to personal proof packets.",
  "Every share event requires explicit member consent.",
  "Aggregates only unless a lawful access workflow is defined later.",
] as const;

export default function StatePortalPage() {
  return (
    <FMPortalAccessGate portalId="state" portalLabel="State & Partners">
      <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="rounded-3xl border border-sky-400/25 bg-[#071018] p-8 shadow-[0_0_40px_rgba(56,189,248,0.08)]">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-sky-300">
              State &amp; Partner Portal
            </p>
            <h1 className="mt-4 text-4xl font-black">Oversight without screwing people over</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/70">
              This lane is for agencies, auditors, and institutional partners who need visibility
              into program health — not a back door into private member lives.
            </p>
          </section>

          <section className="rounded-2xl border border-sky-400/20 bg-sky-500/5 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
              Audit posture
            </p>
            <ul className="mt-4 space-y-2 text-sm leading-7 text-white/75">
              {AUDIT_RULES.map((rule) => (
                <li className="flex gap-3" key={rule}>
                  <span className="text-sky-300">—</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            {STATE_PANELS.map((panel) => (
              <Link
                className="rounded-2xl border border-white/10 bg-[#111111] p-5 transition hover:border-sky-400/30 hover:bg-[#151515]"
                href={panel.href}
                key={panel.href}
              >
                <p className="text-sm font-black text-white">{panel.title}</p>
                <p className="mt-2 text-xs leading-6 text-white/60">{panel.body}</p>
              </Link>
            ))}
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#101010] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">
              Allowlist
            </p>
            <p className="mt-3 text-sm leading-7 text-white/70">
              Access is controlled by <code className="text-sky-200">FM_PORTAL_STATE_EMAILS</code> on
              the server. Add agency or partner emails there. Empty list means locked down.
            </p>
          </section>
        </div>
      </main>
    </FMPortalAccessGate>
  );
}