import IntroExampleCard from "../../components/fm/IntroExampleCard";
import IntroNikolaGuide from "../../components/fm/IntroNikolaGuide";
import EmailCaptureForm from "../../components/fm/EmailCaptureForm";
import SupportButton from "../../components/fm/SupportButton";
import { introLandingContent } from "../../lib/fm-intro-content";
import Link from "next/link";

export default function IntroPage() {
  const content = introLandingContent;

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <IntroNikolaGuide coach={content.nikola} />

        <section className="grid gap-4 lg:grid-cols-2">
          <IntroExampleCard
            example={content.examples.narrative}
            variant="narrative"
          />
          <IntroExampleCard example={content.examples.proof} variant="proof" />
        </section>

        <section className="rounded-lg border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#f97316]">
              {content.howItWorks.label}
            </p>
            <h2 className="mt-3 text-2xl font-black leading-tight text-white sm:text-3xl">
              {content.howItWorks.headline}
            </h2>
          </div>

          <div className="mt-7 grid gap-3 md:grid-cols-2">
            {content.howItWorks.cards.map((card, index) => (
              <div
                className="rounded-lg border border-white/10 bg-black/35 p-5"
                key={card.title}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#fdba74]">
                  0{index + 1}
                </p>
                <p className="mt-3 text-base font-semibold leading-7 text-white">
                  {card.title}
                </p>
                <p className="mt-2 text-sm leading-6 text-white/55">{card.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-[#f97316]/25 bg-[#1a0d05] p-6 shadow-2xl shadow-black/35 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-black leading-tight text-white sm:text-3xl">
                {content.cta.headline}
              </h2>
              <p className="mt-3 text-sm font-semibold leading-6 text-[#fdba74]">
                Nikola: {content.cta.coachLine}
              </p>
            </div>
            <Link
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#f97316] px-6 py-4 text-base font-bold text-black transition hover:bg-[#fb923c] sm:w-auto"
              href={content.cta.href}
            >
              {content.cta.primaryLabel}
            </Link>
          </div>
        </section>

        {/* SPARKY EDITION - Email capture. This list is the asset. */}
        <section className="rounded-lg border border-white/10 bg-[#111111] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#f97316]">
            Stay in the loop
          </p>
          <h2 className="mt-3 text-xl font-black text-white">
            New tools drop regularly. Be the first to know.
          </h2>
          <p className="mt-2 text-sm text-white/55">
            No spam. Just updates when something useful ships.
          </p>
          <div className="mt-5">
            <EmailCaptureForm source="intro" />
          </div>
        </section>

        {/* SPARKY EDITION - Support/donation button. Ties to existing Stripe checkout. */}
        <section className="rounded-lg border border-white/10 bg-[#111111] p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#f97316]">
                Support the mission
              </p>
              <h2 className="mt-2 text-xl font-black text-white">
                Help keep FelonsMelon free for people who need it.
              </h2>
              <p className="mt-2 text-sm text-white/55">
                Pro membership funds the infrastructure and keeps the free tier open.
              </p>
            </div>
            <SupportButton />
          </div>
        </section>

      </div>
    </main>
  );
}
