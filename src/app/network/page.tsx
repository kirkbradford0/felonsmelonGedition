import Link from "next/link";
import FoundingNetworkSignup from "../../components/fm/FoundingNetworkSignup";

const networkSignals = [
  "Email signup",
  "Optional state/location",
  "Interest tagging",
  "Future Discord compatibility",
] as const;

const communityPaths = [
  {
    title: "Rebuilding with people who get it",
    body: "A network for justice-impacted people trading resources, practical next steps, and the kind of support that does not require explaining your whole life first.",
  },
  {
    title: "Opportunity and resource signal",
    body: "Interests and location tags help FelonsMelon understand where jobs, recovery support, housing help, legal resources, and technology help are needed most.",
  },
  {
    title: "Community layer, built carefully",
    body: "The onboarding shape is designed to plug into Discord or another community system later without forcing that integration before the foundation is ready.",
  },
] as const;

export default function NetworkPage() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <nav className="border-b border-[var(--fm-border)] px-5 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link className="fm-display text-lg font-semibold text-[var(--fm-cream)]" href="/">
            FelonsMelon <span className="text-[var(--fm-gold)]">Network</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              className="rounded border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-melon)]"
              href="/tools"
            >
              Tools
            </Link>
            <Link
              className="rounded bg-[var(--fm-melon)] px-3 py-2 text-[11px] font-black uppercase text-black transition hover:bg-[#00e63a]"
              href="/interview"
            >
              Start free letter
            </Link>
          </div>
        </div>
      </nav>

      <section className="border-b border-[var(--fm-border)] px-5 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          <div>
            <p className="fm-kicker">Community onboarding</p>
            <h1 className="fm-display mt-5 text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
              Join the justice-impacted network FelonsMelon is building around momentum.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-[var(--fm-muted)]">
              This is the entry point for people who just heard about FelonsMelon
              and want to stay connected as the community, resource, and
              opportunity layers come online.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {networkSignals.map((signal) => (
                <div
                  className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] px-4 py-3 text-sm font-semibold text-[var(--fm-body)]"
                  key={signal}
                >
                  {signal}
                </div>
              ))}
            </div>
          </div>
          <FoundingNetworkSignup source="network" />
        </div>
      </section>

      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <p className="fm-kicker">What the network is for</p>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {communityPaths.map((item) => (
              <article
                className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6"
                key={item.title}
              >
                <h2 className="text-xl font-semibold text-[var(--fm-cream)]">
                  {item.title}
                </h2>
                <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
