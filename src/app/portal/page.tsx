import Link from "next/link";
import FMPortalCard from "../../components/portal/FMPortalCard";
import { FM_PORTALS, isFMPortalId } from "../../lib/auth/portals";

type PortalPageProps = {
  searchParams?: Promise<{ denied?: string }>;
};

export default async function PortalPickerPage({ searchParams }: PortalPageProps) {
  const params = (await searchParams) ?? {};
  const deniedPortal = isFMPortalId(params.denied) ? FM_PORTALS[params.denied] : null;
  const portals = [FM_PORTALS.member, FM_PORTALS.developer, FM_PORTALS.state];

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-12 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        {deniedPortal ? (
          <section className="rounded-2xl border border-red-500/25 bg-red-950/20 p-5">
            <p className="text-sm font-semibold text-red-200">
              Access to the {deniedPortal.label} portal is restricted for your account.
            </p>
            <p className="mt-2 text-xs leading-6 text-red-100/80">
              Pick another lane below or ask an admin to add your email to the server allowlist.
            </p>
          </section>
        ) : null}

        <section className="rounded-3xl border border-white/10 bg-[#101010] p-8">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-white/45">
            Felon&apos;s Melon Portals
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
            Three doors. One platform. Different jobs.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/70">
            Members rebuild. Developers ship and debug. State and partners get oversight
            without touching individual user files. Pick the lane that matches why you are here.
          </p>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          {portals.map((portal) => (
            <FMPortalCard key={portal.id} portal={portal} />
          ))}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/45">
            Boundary model
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-4">
              <p className="text-sm font-black text-emerald-200">Members</p>
              <p className="mt-2 text-xs leading-6 text-white/60">
                Full product surface: coaching, intake, proof, jobs, and personal dashboards.
              </p>
            </div>
            <div className="rounded-xl border border-orange-400/20 bg-orange-500/5 p-4">
              <p className="text-sm font-black text-orange-200">Developers</p>
              <p className="mt-2 text-xs leading-6 text-white/60">
                Ops readiness, auth health, deploy signals, and session tooling. No member PII dumps.
              </p>
            </div>
            <div className="rounded-xl border border-sky-400/20 bg-sky-500/5 p-4">
              <p className="text-sm font-black text-sky-200">State &amp; Partners</p>
              <p className="mt-2 text-xs leading-6 text-white/60">
                Aggregated outcomes, compliance posture, and audit-friendly views. Read-only by design.
              </p>
            </div>
          </div>
        </section>

        <Link
          className="text-center text-sm font-semibold text-white/50 transition hover:text-white"
          href="/"
        >
          Back to homepage
        </Link>
      </div>
    </main>
  );
}