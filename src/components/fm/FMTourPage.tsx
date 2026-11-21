import Image from "next/image";
import Link from "next/link";
import CoachNetworkSection from "./CoachNetworkSection";

const narrativeSteps = [
  "Resume or starting record",
  "Target and audience",
  "Story and proof points",
  "Three-document narrative packet",
] as const;

const hyperJobsStages = [
  {
    title: "Master resume vault",
    detail: "Resume, brag bank, skills matrix, and record statement live in one source.",
    tone: "border-[#00ff41]/25 bg-[#00ff41]/10 text-[#00ff41]",
  },
  {
    title: "Job discovery",
    detail: "Roles are collected, filtered, deduped, and saved before any tailoring happens.",
    tone: "border-teal-300/25 bg-teal-300/10 text-teal-100",
  },
  {
    title: "AI fit scorer",
    detail: "Every role gets scored before FM spends effort on the application kit.",
    tone: "border-[rgba(201,168,76,0.25)] bg-[rgba(201,168,76,0.1)] text-[var(--fm-gold-light)]",
  },
  {
    title: "Tailoring engine",
    detail: "Resume, 3Cs cover letter, ATS language, gap analysis, and narrative insertions.",
    tone: "border-sky-300/25 bg-sky-300/10 text-sky-100",
  },
  {
    title: "Integrity gate",
    detail: "Blocks duplicate companies, weak scores, generic letters, missing proof, and rushed submissions.",
    tone: "border-red-300/25 bg-red-300/10 text-red-100",
  },
  {
    title: "Tracker and follow-up",
    detail: "Applications become a managed sequence instead of a scattered job hunt.",
    tone: "border-violet-300/25 bg-violet-300/10 text-violet-100",
  },
] as const;

export default function FMTourPage() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <nav className="sticky top-0 z-30 border-b border-[var(--fm-border)] bg-[rgba(10,11,13,0.94)] px-5 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link
            aria-label="Go to FM home"
            className="group flex items-center gap-3"
            href="/dashboard"
          >
            <span className="grid h-11 w-11 place-items-center rounded border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] text-sm font-black text-[var(--fm-melon)] shadow-[0_0_28px_rgba(var(--fm-melon-rgb),0.08)] transition group-hover:border-[var(--fm-melon)] group-hover:bg-[var(--fm-melon-dim)]">
              FM
            </span>
            <span className="hidden sm:block">
              <span className="fm-display text-lg font-semibold text-[var(--fm-cream)]">
                Felon&apos;s Melon
              </span>
              <span className="ml-1 text-lg font-semibold text-[var(--fm-gold)]">
                FM
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              className="rounded border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-melon)]"
              href="/coaches"
            >
              Coaches
            </Link>
            <Link
              className="rounded bg-[var(--fm-melon)] px-3 py-2 text-[11px] font-black uppercase text-black transition hover:bg-[#00e63a]"
              href="/coaches/sparky"
            >
              Start
            </Link>
          </div>
        </div>
      </nav>

      <section className="border-b border-[var(--fm-border)] px-5 py-14 sm:py-18">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="fm-kicker">FM Tour</p>
            <h1 className="fm-display mt-5 text-4xl font-semibold leading-[1.02] text-[var(--fm-cream)] sm:text-6xl">
              Proof, narrative, coaches, and the network people can plug into.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--fm-muted)]">
              The tour now treats proof as a real coach artifact. Joyce&apos;s
              card shows the standard: a person, their value, the mission fit,
              and the next integration move. Narrative gets its own warmer
              document feel, and HyperJobs shows where opportunity plugs into FM.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="fm-button-primary inline-flex items-center justify-center rounded px-6 py-4 text-sm font-semibold uppercase"
                href="/coaches/sparky"
              >
                Start with Sparky
              </Link>
              <Link
                className="fm-button-secondary inline-flex items-center justify-center rounded px-6 py-4 text-sm font-semibold uppercase"
                href="/coaches"
              >
                View coach network
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-lg border border-[var(--fm-border)] bg-[#f6f0e7] p-2 shadow-[0_24px_70px_rgba(0,0,0,0.42)]">
              <Image
                alt="Proof of concept card for Joyce Callister"
                className="h-auto w-full rounded-md"
                height={1369}
                priority
                src="/proof-joyce.png"
                width={1149}
              />
            </div>
          </div>
        </div>
      </section>

      <CoachNetworkSection />

      <section className="border-b border-[var(--fm-border)] bg-[#0e0c09] px-5 py-14">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="order-2 lg:order-1">
            <div className="rounded-lg border border-[#3c3326] bg-[#17120d] p-4 shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
              <div className="rounded-md border border-[#3a3024] bg-[#0b0907] p-4">
                <div className="flex items-center justify-between border-b border-[#3a3024] pb-4">
                  <div>
                    <p className="fm-display text-xl text-[#f0ead8]">Recruit Kirk</p>
                    <p className="mt-1 font-[var(--font-fm-mono)] text-[10px] uppercase text-[var(--fm-melon)]">
                      Sparky Edition / FM HyperJobs
                    </p>
                  </div>
                  <span className="rounded border border-[#3a3024] px-3 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase text-[#9a8f7d]">
                    The Chair
                  </span>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-[0.88fr_1.12fr] md:items-center">
                  <div>
                    <p className="font-[var(--font-fm-mono)] text-[10px] uppercase text-[var(--fm-melon)]">
                      Kirk is ready
                    </p>
                    <h3 className="fm-display mt-3 text-4xl leading-tight text-[#f0ead8]">
                      Have a seat. Let&apos;s get you hired.
                    </h3>
                    <p className="mt-4 text-sm leading-7 text-[#a39a8b]">
                      A recruiter voice reads the story, builds the packet, and
                      helps the employer meet the person before the background
                      check becomes the whole conversation.
                    </p>
                    <div className="mt-5 flex gap-1.5">
                      {narrativeSteps.map((step, index) => (
                        <span
                          aria-label={step}
                          className={`h-1.5 w-10 rounded ${
                            index === 0
                              ? "bg-[var(--fm-melon)]"
                              : index === 1
                                ? "bg-[var(--fm-gold)]"
                                : "bg-[#3a3024]"
                          }`}
                          key={step}
                          title={step}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="rounded-md bg-[#f7f2ea] p-5 text-[#16130f] shadow-[0_20px_45px_rgba(0,0,0,0.45)]">
                    <div className="flex items-end justify-between border-b-2 border-[#16130f] pb-3">
                      <div>
                        <p className="fm-display text-sm font-semibold uppercase">
                          Recruit Kirk
                        </p>
                        <p className="mt-1 font-[var(--font-fm-mono)] text-[8px] uppercase text-[#7d7468]">
                          Professional Advocacy
                        </p>
                      </div>
                      <p className="font-[var(--font-fm-mono)] text-[8px] uppercase text-[#7d7468]">
                        Page 1 of 3
                      </p>
                    </div>
                    <div className="mt-5 space-y-2">
                      {[100, 92, 96, 72, 88, 94].map((width, index) => (
                        <div
                          className="h-2 rounded bg-[#16130f]/10"
                          key={`${width}-${index}`}
                          style={{ width: `${width}%` }}
                        />
                      ))}
                    </div>
                    <div className="mt-5 rounded border border-[#c9a84c]/35 bg-[#fff9ef] p-4">
                      <p className="font-[var(--font-fm-mono)] text-[10px] font-semibold uppercase text-[#8a6f24]">
                        Your Narrative
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[#1f1b15]/75">
                        Three pages that work together: cover letter, edited
                        resume, and professional advocacy letter.
                      </p>
                    </div>
                    <div className="mt-6 flex items-end justify-between">
                      <div>
                        <div className="h-px w-28 bg-[#16130f]" />
                        <p className="fm-display mt-2 text-sm italic">Your name here</p>
                      </div>
                      <p className="font-[var(--font-fm-mono)] text-[9px] uppercase text-[#7d7468]">
                        FM Narrative
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <p className="fm-kicker">Tour Item 02</p>
            <h2 className="fm-display mt-4 text-3xl font-semibold leading-tight text-[#f0ead8] sm:text-4xl">
              Narrative should feel like representation, not a dashboard.
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#a39a8b]">
              The narrative tour moves into a warmer, document-forward space:
              the person sits down, the target is named, the story is shaped,
              and the output looks like something an employer, landlord, or
              advocate can actually read.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--fm-border)] px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <p className="fm-kicker">Tour Item 03</p>
            <h2 className="fm-display mt-4 text-3xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-4xl">
              HyperJobs becomes the opportunity arm.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[var(--fm-muted)]">
              The pipeline belongs in the tour because it shows the next FM
              promise: proof and narrative do not just sit in a packet. They
              help people find, score, send, track, and follow up on real
              opportunities with guardrails.
            </p>
          </div>

          <div className="mt-8 grid gap-3 lg:grid-cols-3">
            {hyperJobsStages.map((stage, index) => (
              <article
                className={`rounded-lg border p-5 ${stage.tone}`}
                key={stage.title}
              >
                <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase opacity-70">
                  Stage {index + 1}
                </p>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {stage.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-current opacity-80">
                  {stage.detail}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-lg border border-red-300/20 bg-red-300/10 p-5">
            <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase text-red-100">
              Narrative Integrity Gate
            </p>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-red-100/80">
              Score before tailoring. Scan for generic output. Require proof on
              submission. Enforce a delay between sends. The tour shows that FM
              is not trying to spray applications. It is trying to protect the
              user&apos;s reputation while opportunity moves.
            </p>
          </div>
        </div>
      </section>

    </main>
  );
}
