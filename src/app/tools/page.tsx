import Link from "next/link";

const toolCards = [
  {
    title: "Free narrative interview",
    status: "Open now — no account",
    body: "Answer the core questions. Get a letter draft on this device. Sign up after if you want FM to keep it.",
    href: "/interview",
    cta: "Start interview",
  },
  {
    title: "Story Translator",
    status: "Open now — no account",
    body: "Paste messy thoughts. Get something you can send. Lives on the homepage.",
    href: "/#fm-translator",
    cta: "Open translator",
  },
  {
    title: "Support Packet Builder",
    status: "Open to browse",
    body: "Assemble proof, narrative context, and export-ready packet structure. Some exports need an account.",
    href: "/support-packet",
    cta: "Open Packet Hub",
  },
  {
    title: "Employment Engine",
    status: "Open to draft",
    body: "Paste a real job. Get a cover-letter draft from proof you already have. Follow-up and interview prep stay behind FM+.",
    href: "/employment",
    cta: "Open Employment",
  },
  {
    title: "Job board",
    status: "Sample layout",
    body: "Scoring and filters so you can see how a board will work. These roles are fixtures, not live openings.",
    href: "/job-board",
    cta: "See sample board",
  },
  {
    title: "FM Tour",
    status: "Open now",
    body: "See how proof, narrative, coaches, opportunity, and packet outputs connect.",
    href: "/tour",
    cta: "Take Tour",
  },
  {
    title: "Proof Dashboard",
    status: "Sign in required",
    body: "Track proof signals, chronology, and verification status. Not a public feed.",
    href: "/login?next=%2Fproof",
    cta: "Sign in for Proof",
  },
  {
    title: "HyperJobs",
    status: "Sign in required",
    body: "Score a posting, tailor a resume, track the send. Not a live public scraper.",
    href: "/login?next=%2Fhyperjobs",
    cta: "Sign in for HyperJobs",
  },
  {
    title: "Job Engine",
    status: "Sign in required",
    body: "Daily ops for saved roles, status tracking, and coach nudges.",
    href: "/login?next=%2Fjob-engine",
    cta: "Sign in for Job Engine",
  },
  {
    title: "FM Coaches",
    status: "Sign in required",
    body: "Nikola, Sparky, and routed sessions. Sign in so the conversation can pick up later.",
    href: "/login?next=%2Fapp%2Fcoach",
    cta: "Sign in for Coach",
  },
  {
    title: "Onboarding + Narrative (saved)",
    status: "Account path",
    body: "After the free interview, sign in so Gate A–C, goals, and the week-one plan can stick to your account.",
    href: "/interview",
    cta: "Start free, then save",
  },
  {
    title: "Narrative Workspace",
    status: "Inside Dashboard",
    body: "Audience versions and record context after you have an account.",
    href: "/login?next=%2Fdashboard",
    cta: "Sign in to Dashboard",
  },
] as const;

const roadmap = [
  "AI automation",
  "Resource navigation",
  "Recovery support",
  "Community matching",
  "Digital literacy",
  "Entrepreneurship support",
] as const;

export default function ToolsPage() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <nav className="border-b border-[var(--fm-border)] px-5 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link className="fm-display text-lg font-semibold text-[var(--fm-cream)]" href="/">
            FelonsMelon <span className="text-[var(--fm-gold)]">Tools</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              className="rounded border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-melon)]"
              href="/network"
            >
              Network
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
        <div className="mx-auto max-w-6xl">
          <p className="fm-kicker">Tools — labeled as they actually work</p>
          <div className="mt-5 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
            <div>
              <h1 className="fm-display text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
                Open what is free. Sign in for what has to stick to you.
              </h1>
            </div>
            <p className="text-base leading-8 text-[var(--fm-muted)]">
              Nothing on this page is deleted. Every tool is still here. The labels now match the
              gate you will actually hit — so nobody gets bounced to signup after being told it was
              already available.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--fm-border)] px-5 py-16">
        <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
          {toolCards.map((tool) => (
            <article
              className="flex min-h-[310px] flex-col rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 transition hover:-translate-y-1 hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
              key={tool.title}
            >
              <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-[var(--fm-gold-light)]">
                {tool.status}
              </p>
              <h2 className="mt-4 text-xl font-semibold text-[var(--fm-cream)]">
                {tool.title}
              </h2>
              <p className="mt-4 flex-1 text-sm leading-7 text-[var(--fm-muted)]">
                {tool.body}
              </p>
              <Link
                className="fm-button-secondary mt-6 inline-flex items-center justify-center rounded px-5 py-3 text-sm font-semibold uppercase"
                href={tool.href}
              >
                {tool.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <p className="fm-kicker">Feature roadmap</p>
            <h2 className="fm-display mt-4 text-3xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-4xl">
              Built like infrastructure, released in useful pieces.
            </h2>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {roadmap.map((item) => (
              <div
                className="rounded border border-[var(--fm-border)] bg-[rgba(17,19,24,0.72)] px-4 py-4 text-sm font-semibold text-[var(--fm-body)]"
                key={item}
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
