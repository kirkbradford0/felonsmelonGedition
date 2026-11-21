import Link from "next/link";

const EFFECTIVE = "2026-10-03";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-black tracking-tight text-white">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-7 text-white/70">{children}</div>
    </section>
  );
}

function Row({ what, why }: { what: string; why: string }) {
  return (
    <li className="border-l-2 border-white/10 pl-4">
      <span className="font-bold text-white/90">{what}</span>
      <span className="text-white/60"> — {why}</span>
    </li>
  );
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#050505] px-4 py-12 text-white sm:px-6">
      <article className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#101010] p-6 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00FF41]">
          Data Policy
        </p>
        <h1 className="mt-4 text-4xl font-black tracking-tight">
          Your record is yours. Here is exactly what we do with it.
        </h1>
        <p className="mt-4 text-sm text-white/50">
          Felon&apos;s Melon · felonsmelon.com · Effective {EFFECTIVE} · Version 1.0
        </p>

        <div className="mt-8 rounded-2xl border border-[#00FF41]/30 bg-[#00FF41]/5 p-5">
          <p className="text-sm font-bold text-[#00FF41]">The short version</p>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-white/80">
            <li>We show <strong>you</strong> your own information. We do not describe you to employers or landlords.</li>
            <li>We never sell your data, and we never buy or harvest contact lists.</li>
            <li>When you say delete, it is deleted — and we have automated tests that fail our build if that stops being true.</li>
            <li>We do not send marketing texts, and we do not cold-call anyone about their record.</li>
          </ul>
        </div>

        <Section title="1. Two legal regimes, not one">
          <p>
            Most privacy policies blend European and American rules into one
            paragraph that is wrong in both places. We are not going to do that.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/15 text-white/90">
                  <th className="py-2 pr-4 font-black"></th>
                  <th className="py-2 pr-4 font-black">If you are in the US</th>
                  <th className="py-2 font-black">If you are in the EU or UK</th>
                </tr>
              </thead>
              <tbody className="text-white/60">
                <tr className="border-b border-white/5">
                  <td className="py-2 pr-4 font-bold text-white/80">Governed by</td>
                  <td className="py-2 pr-4">Federal law (CAN-SPAM, FCRA, FTC Act) and your state&apos;s law</td>
                  <td className="py-2">GDPR / UK GDPR</td>
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-2 pr-4 font-bold text-white/80">Email marketing</td>
                  <td className="py-2 pr-4">Opt-out. One click, honored immediately.</td>
                  <td className="py-2">Consent required before we market to you</td>
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-2 pr-4 font-bold text-white/80">Legitimate interest</td>
                  <td className="py-2 pr-4">
                    <strong className="text-white/80">Not a concept in US law.</strong> We do not claim it here.
                  </td>
                  <td className="py-2">A recognized basis under Art. 6(1)(f). You may object.</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-bold text-white/80">Marketing texts</td>
                  <td className="py-2 pr-4">Prior express written consent required. So we don&apos;t send them.</td>
                  <td className="py-2">Consent required</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="2. What we collect and why">
          <ul className="space-y-3">
            <Row what="Account details you type" why="to create your account and contact you about it" />
            <Row what="Documents you upload" why="to help you build your narrative and record summary" />
            <Row what="Your narrative and worksheet" why="this is the product, and it is yours" />
            <Row what="Counts of visits and clicks" why="to know what works — counts only, never letter content, never record details, never in a URL" />
            <Row what="A payment token from our processor" why="to charge you and to refund you. We never store card numbers." />
            <Row what="Your consent records" why="to prove what you agreed to and when" />
          </ul>
        </Section>

        <Section title="3. What we never do">
          <p>These are enforced in code, not just written here.</p>
          <ul className="space-y-2">
            <li>· We do not buy contact lists.</li>
            <li>· We do not harvest email addresses from sites that say not to.</li>
            <li>· We do not cold-call or cold-text people about their records.</li>
            <li>· We do not sell your data — not to brokers, not to background check companies, not to anyone.</li>
            <li>· We do not describe you to an employer or a landlord.</li>
            <li>· We do not put your letter content, record details, or narrative into analytics, logs, URLs, or error reports.</li>
          </ul>
        </Section>

        <Section title="4. Deletion — we say delete, we mean delete">
          <p>
            When you ask us to delete your information, it is deleted. Not archived,
            not flagged, not kept &ldquo;for quality purposes.&rdquo;
          </p>
          <p>
            This is verifiable. We maintain an automated test suite that fails our
            build if classified content is sent over the network, appears in analytics
            or error tracking, is written to browser storage, or survives a page
            reload. The tests are part of the product, not a promise about it.
          </p>
          <p className="text-white/50">
            What we cannot delete: records a court or agency holds. We never held
            those, and deleting our copy does not delete theirs.
          </p>
        </Section>

        <Section title="5. Your record, and the law that governs it">
          <p className="text-white/85">
            This matters more than anything else on this page, and almost nobody
            tells you.
          </p>
          <p>
            Under the Fair Credit Reporting Act, 15 U.S.C. § 1681c(a):
          </p>
          <ul className="space-y-2">
            <li>· <strong className="text-white/85">Arrest records older than seven years</strong> may not be reported by a consumer reporting agency. The period runs from the date of entry, <strong className="text-white/85">or until the governing statute of limitations expires — whichever is longer.</strong> A short limitations period does not shorten it; a long one extends it.</li>
            <li>· <strong className="text-white/85">Bankruptcies</strong> may not be reported more than ten years from the date of the order for relief.</li>
            <li>· <strong className="text-white/85">Other adverse items older than seven years</strong> may not be reported — with one exception: <strong className="text-white/85">convictions have no time limit.</strong></li>
            <li>· <strong className="text-white/85">Non-convictions</strong> — dismissals, dropped charges, arrests that never became a case — older than seven years are in the category that may not be reported at all.</li>
          </ul>
          <p>
            The oldest and most damaging items on a typical background check are
            often the items that may not legally be there. You are allowed to ask.
          </p>
          <p>
            <strong className="text-white/85">
              There is one big exception, and it matters.
            </strong>{" "}
            The seven-year limits above do <strong className="text-white/85">not</strong>{" "}
            apply when a report is used for employment at a salary of{" "}
            <strong className="text-white/85">$75,000 or more</strong> (15 U.S.C.
            § 1681c(b)(3)). For a high-salary role, old arrests and non-convictions
            can lawfully appear. If you are applying at that level, the shield
            described above does not protect you.
          </p>
          <p>
            <strong className="text-white/85">We are not a consumer reporting agency.</strong>{" "}
            We do not furnish reports about you to anyone. We show <em>you</em> your
            own information. That is the entire product.
          </p>
        </Section>

        <Section title="6. Email and text messages">
          <p>
            <strong className="text-white/85">Email.</strong> We contact people who
            gave us their address: people who signed up, people referred by a reentry
            organization, and people who contacted us first. Every marketing email
            identifies itself, includes our postal address, and carries a working
            one-click unsubscribe.
          </p>
          <p>
            <strong className="text-white/85">Text messages.</strong> We do not send
            marketing texts and we do not send automated texts. If we ever text you,
            it is because you asked for that specific message, and STOP ends it.
          </p>
          <p className="text-white/50">
            We say this plainly because the law here is strict. Marketing texts and
            calls to cell phones can require prior written consent, and getting it
            wrong carries significant penalties. We would rather not send texts at
            all than get it wrong.
          </p>
        </Section>

        <Section title="7. Your rights">
          <p>
            Whatever your state or country requires, we extend the same rights to
            everyone: see what we hold, correct it, delete it, export it, object to a
            use, and withdraw any consent as easily as you gave it.
          </p>
          <p>Ask at privacy@felonsmelon.com. We respond within 30 days.</p>
        </Section>

        <div className="mt-12 rounded-2xl border border-white/10 bg-black/40 p-5">
          <p className="text-xs leading-6 text-white/40">
            This document is not legal advice and is not a substitute for it. If a
            particular provision matters to your situation, talk to a lawyer in your
            state. When this policy changes materially we will say so on the site and
            email the people affected — we will not quietly broaden what we do with
            your information.
          </p>
        </div>

        <Link
          className="mt-8 inline-flex rounded-xl bg-[#00FF41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
          href="/letter"
        >
          Start my free letter
        </Link>
      </article>
    </main>
  );
}
