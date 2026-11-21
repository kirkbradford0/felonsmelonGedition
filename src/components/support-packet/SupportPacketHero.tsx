import Link from "next/link";
import TrackedLink from "../fm/TrackedLink";
import UpgradeButton from "../fmkb/UpgradeButton";
import { FM_PACKET_BUILDER_OFFER } from "../../features/billing/packet-builder-offer";

const heroCards = [
  {
    body: "Answer a few guided questions, capture what already counts, and preview your proof before you pay anything.",
    title: "Free proof preview",
  },
  {
    body: "Translate prison survival into outside-world survival with first 72 hours, destination training, information safety, and a calmer reset.",
    title: "Just Left Prison?",
  },
  {
    body: "Turn work, housing, court, and support history into a clean story that can leave your phone when needed.",
    title: "Resume + Narrative Builder",
  },
] as const;

export default function SupportPacketHero() {
  return (
    <section className="rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 shadow-2xl shadow-black/25 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--fm-gold-light)]">
        Support packet flow
      </p>
      <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
        Show what changed - without turning your life into a pitch.
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--fm-muted)]">
        Felons Melon helps you organize your proof, narrative story, and next
        steps into one clear packet for work, housing, court, support, and life.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {heroCards.map((card) => (
          <div
            className="rounded-[24px] border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-5"
            key={card.title}
          >
            <p className="text-sm font-semibold text-[var(--fm-cream)]">{card.title}</p>
            <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-6 py-4 text-base font-semibold uppercase"
          href="/intake"
        >
          Start Free Proof Preview
        </Link>
        <TrackedLink
          className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-6 py-4 text-base font-semibold uppercase"
          detail="support packet hero"
          event="click_preview_reentry_module"
          href="/just-left-prison"
        >
          Preview Just Left Prison?
        </TrackedLink>
        <UpgradeButton
          buttonClassName="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border)] bg-transparent px-6 py-4 text-base font-semibold uppercase text-[var(--fm-cream)] transition hover:border-[var(--fm-gold)] hover:text-[var(--fm-gold-light)]"
          checkoutKind="export"
          label={`${FM_PACKET_BUILDER_OFFER.shortCta} - ${FM_PACKET_BUILDER_OFFER.priceLabel}`}
          requiresProofCompletion
        />
      </div>
    </section>
  );
}
