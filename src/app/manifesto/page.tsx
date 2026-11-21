import Link from "next/link";
import { DOWNSTREAM_ACTIVATION_REGISTER } from "../../lib/cohort/operation-first-100";

export const metadata = {
  title: "The World Is Changing. Who Gets Left Behind This Time? | Felon's Melon",
  description:
    "Founder's Launch Manifesto by Kirk Bradford — Clarity, Transparency, and Accountability in the age of AI and reentry.",
};

const SOCIOTECHNICAL_COMPONENTS = [
  "Training Data",
  "Training Methods",
  "Model Weights",
  "System Instructions",
  "Inference Context",
  "Deployment Policies",
  "Institutional Incentives",
];

export default function FounderManifestoPage() {
  return (
    <main className="min-h-screen bg-[#070b07] px-4 py-12 text-[#e8f0e8] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2a1e] pb-6">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-[#00FF41]">
              FOUNDER&apos;S LAUNCH STATEMENT · FELONSMELON.COM
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#8a9a8a]">
              By Kirk Bradford, Founder · Clarity · Transparency · Accountability
            </p>
          </div>
          <Link
            href="/start/triage"
            className="rounded-xl bg-[#00FF41] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#070b07] transition hover:brightness-110"
          >
            Start Free 10×10 Triage →
          </Link>
        </div>

        {/* Title */}
        <header className="mt-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            THE WORLD IS CHANGING.{" "}
            <span className="text-[#00FF41]">WHO GETS LEFT BEHIND THIS TIME?</span>
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-[#c9a84c]">
            A Message From the Founder of Felons Melon
          </p>
        </header>

        {/* Body */}
        <article className="mt-10 space-y-6 text-base leading-relaxed text-[#c8d4c8]">
          <p className="text-lg font-medium text-white">
            The Facebook kids are graduating college.
          </p>
          <p>
            They&apos;re entering the workforce, chasing the American Dream, and discovering
            something the generations before them already knew.
          </p>
          <p className="font-semibold text-white">The dream comes with paperwork.</p>
          <p>
            Applications. Background checks. Credit reports. Insurance premiums. Personality
            assessments. Hiring algorithms. Automated rejections.
          </p>
          <p>
            An entire civilization of people trying to prove they&apos;re worth giving a chance—while
            the narrative around who you are risks becoming as dry and bureaucratic as waiting in
            line at the DMV based on sixteen personality letters and nine years of social media
            exhaust.
          </p>
          <p className="font-semibold text-white">
            And now artificial intelligence has arrived.
          </p>
          <p>
            Some people are terrified of it. Some are making fortunes from it. Millions are still
            trying to understand what it means for their futures.
          </p>
          <p>
            But here&apos;s what concerns me: we&apos;re handing increasingly powerful technology the
            responsibility of evaluating human beings before we&apos;ve adequately addressed the
            flaws in how we evaluate one another.
          </p>
          <p>
            For years, we&apos;ve allowed algorithms, financial incentives, institutional policies,
            and poorly understood systems to shape the opportunities available to ordinary people.
            Now we&apos;re introducing AI into those same environments—and we&apos;re surprised when
            bias, inconsistency, and distrust follow us.
          </p>
          <p className="rounded-xl border border-[#00FF41]/30 bg-[#0d150d] p-5 text-white">
            Artificial intelligence didn&apos;t invent discrimination. It inherited information from
            a world where discrimination already existed. That doesn&apos;t make AI the enemy. It
            makes <strong>accountability</strong> more important than ever.
          </p>

          {/* Sociotechnical Decision Equation */}
          <div className="my-8 rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#00FF41]">
              THE SOCIOTECHNICAL ACCOUNTABILITY MODEL
            </p>
            <p className="mt-2 text-xs text-[#9aab9a]">
              Where accountability can fail if left unexamined—and where every rule must be
              auditable:
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
              {SOCIOTECHNICAL_COMPONENTS.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="rounded-lg border border-[#00FF41]/30 bg-[#070b07] px-3 py-1.5 font-semibold text-[#00FF41]">
                    {item}
                  </span>
                  {idx < SOCIOTECHNICAL_COMPONENTS.length - 1 && (
                    <span className="text-[#5a6a5a]">+</span>
                  )}
                </span>
              ))}
            </div>
            <p className="mt-4 border-t border-[#1e2a1e] pt-3 text-xs leading-relaxed text-[#e8f0e8]">
              <strong>Operating Principle:</strong> For every rule used to evaluate somebody, Felons
              Melon documents its purpose, justification, impact, and appeal process. Rules that
              cannot meet that standard are reviewed for removal rather than automatically inherited.
            </p>
          </div>

          <p>
            The people building, deploying, and profiting from these systems should be able to
            explain the decisions those systems influence. And I include myself in that
            responsibility.
          </p>
          <p className="font-mono text-sm font-bold uppercase tracking-wider text-[#00FF41]">
            Clarity. Transparency. Accountability. Not marketing slogans—operating requirements.
          </p>

          <h2 className="pt-4 text-2xl font-bold text-white">
            Now imagine entering that world with a criminal record.
          </h2>
          <p>
            Housing costs more than you can afford. Transportation costs money you don&apos;t have.
            Employment applications ask questions about a past you cannot change. Court
            requirements, treatment appointments, drug testing, supervision conditions, and
            financial obligations compete for the same limited time and resources.
          </p>
          <p>
            You may be expected to demonstrate stability while navigating a system that makes
            stability extraordinarily difficult to achieve.
          </p>
          <p>
            And what have we traditionally offered? Another class. Another meeting. Another
            motivational speech. Sometimes those things help. Sometimes they save lives. But
            encouragement alone doesn&apos;t pay rent, create employment opportunities, or resolve a
            transportation problem.
          </p>
          <blockquote className="border-l-4 border-[#c9a84c] pl-5 italic text-white">
            &ldquo;We cannot keep confusing participation in a program with evidence of actual
            progress. Going to church doesn&apos;t automatically make somebody a Christian. Going to
            a garage doesn&apos;t make somebody a mechanic. And attending another meeting
            doesn&apos;t automatically mean someone&apos;s life is getting better.&rdquo;
          </blockquote>

          <h2 className="pt-4 text-2xl font-bold text-white">
            So what are we going to do differently?
          </h2>
          <p>
            We&apos;re building <strong>Felons Melon</strong>—a system designed to help people
            represent themselves through more than a background check, a classification, or somebody
            else&apos;s interpretation of their history:
          </p>
          <ul className="list-disc space-y-2 pl-6 text-white">
            <li>Tell your story in your own words.</li>
            <li>Identify your three most important goals.</li>
            <li>Document the three biggest barriers standing in your way.</li>
            <li>Develop an actionable plan around your real schedule.</li>
            <li>Build an auditable record of meaningful progress.</li>
            <li>
              Where you choose, give employers and decision-makers a clearer, consent-based picture
              of who you are and what you can actually do.
            </li>
          </ul>

          <p>
            The same transparency we demand from institutions must apply to us:
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-4 text-sm">
              <p className="font-bold text-[#00FF41]">No Meaningless Badges</p>
              <p className="mt-1 text-xs text-[#9aab9a]">
                No manufactured achievements or engagement traps. The metric isn&apos;t how long you
                talk to Sparky—it&apos;s whether your life becomes easier to navigate.
              </p>
            </div>
            <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-4 text-sm">
              <p className="font-bold text-[#00FF41]">No Hidden Billing Surprises</p>
              <p className="mt-1 text-xs text-[#9aab9a]">
                Start free ($0). Pay $19.95/mo to keep tracking. Cut it in half ($9.98/mo) by
                completing one module or bringing your own AI key.
              </p>
            </div>
            <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-4 text-sm">
              <p className="font-bold text-[#00FF41]">Warrant-Safe Privacy Membrane</p>
              <p className="mt-1 text-xs text-[#9aab9a]">
                Open cases are auto-flushed and routed to defense counsel. Your official record in
                Column 3 is never sent to employers or landlords.
              </p>
            </div>
            <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-4 text-sm">
              <p className="font-bold text-[#00FF41]">Standards You Can Challenge</p>
              <p className="mt-1 text-xs text-[#9aab9a]">
                No pretending a computer-generated assessment is an unquestionable statement of
                truth. Every inference is labeled and correctable by you.
              </p>
            </div>
          </div>

          <p className="pt-4">
            We&apos;re not asking artificial intelligence to become our judge. We&apos;re asking
            whether it can help us build something better than the systems we&apos;ve inherited.
          </p>
          <p className="font-semibold text-white">
            Not another motivational speech. Not another meaningless badge. Not another promise that
            disappears when life gets difficult.
          </p>
          <p className="text-xl font-bold text-[#00FF41]">
            Your past is part of your story. It doesn&apos;t have to write the rest of it.
          </p>
          <p className="font-mono text-sm text-white">
            Welcome to Felons Melon. — Kirk Bradford, Founder (felonsmelon.com)
          </p>
        </article>

        {/* Operation First 100 Downstream Transparency Register */}
        <section className="mt-12 rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#c9a84c]">
                OPERATION FIRST 100 · DOWNSTREAM TRANSPARENCY REGISTER
              </p>
              <h2 className="mt-1 text-lg font-bold text-white">
                What Is Live Today vs. Phase-Gated Institutional Placeholders (Jan–Jul 2027)
              </h2>
            </div>
            <span className="rounded-full bg-[#00FF41]/15 px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#00FF41]">
              Stream A Active · Stream B/C Phase-Gated
            </span>
          </div>
          <p className="mt-2 text-xs text-[#9aab9a]">
            In keeping with our operating requirement of full transparency, institutional and
            state-cohort capabilities remain explicitly dormant until their external agreements,
            legal reviews, and participant consent gates are verified:
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {DOWNSTREAM_ACTIVATION_REGISTER.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#1e2a1e] bg-[#070b07] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{item.component}</span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                      item.status === "PLACEHOLDER"
                        ? "bg-[#c9a84c]/15 text-[#c9a84c]"
                        : "bg-red-500/15 text-red-300"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#8a9a8a]">
                  <strong>Gate:</strong> {item.whenToActivate} · <strong>Why:</strong>{" "}
                  {item.whyItExists}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Action Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#1e2a1e] pt-6">
          <div className="flex flex-wrap gap-3">
            <Link
              href="/start/triage"
              className="rounded-xl bg-[#00FF41] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#070b07] transition hover:brightness-110"
            >
              Launch 10×10 Triage →
            </Link>
            <Link
              href="/app/dashboard"
              className="rounded-xl border border-[#00FF41]/40 bg-[#111811] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#00FF41] transition hover:bg-[#00FF41]/10"
            >
              Open 3-Column Membrane Dashboard →
            </Link>
            <Link
              href="/app/dossier"
              className="rounded-xl border border-[#c9a84c]/40 bg-[#111811] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#c9a84c] transition hover:bg-[#c9a84c]/10"
            >
              Proof of Character Dossier →
            </Link>
            <Link
              href="/kit"
              className="rounded-xl border border-[#2a3a2a] bg-[#111811] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-white/40"
            >
              $79 Narrative Kit Direct →
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
