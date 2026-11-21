import Link from "next/link";
import PlanFeatureCallout from "../../components/fm/PlanFeatureCallout";
import TrackedLink from "../../components/fm/TrackedLink";

import SupportPacketHero from "../../components/support-packet/SupportPacketHero";
import SupportPacketSectionCard from "../../components/support-packet/SupportPacketSectionCard";

const resumeNarrativeCards = [
  {
    body: "Turn work history into plain language that sounds steady, not staged.",
    title: "Resume bullets",
  },
  {
    body: "Keep your answer short when the interviewer only needs the clean version.",
    title: "Interview talking points",
  },
  {
    body: "Give a direct explanation for review situations without sounding defensive.",
    title: "Court / support explanation",
  },
  {
    body: "Show housing or work readiness with proof, routine, and follow-through.",
    title: "Housing / work readiness story",
  },
] as const;

export default function SupportPacketPage() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)] sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <SupportPacketHero />

        <div className="grid gap-6 md:grid-cols-2">
          <SupportPacketSectionCard
            description="Start free, see what counts, and keep the pressure low while you decide what needs to be built next."
            title="Free proof preview"
          >
            <div className="space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              <p>Capture progress, goals, and follow-through without a monthly bill.</p>
              <p>Preview the re-entry module and the packet flow before you unlock anything.</p>
              <p>Move at the speed of the real world, not the speed of a sales page.</p>
            </div>
          </SupportPacketSectionCard>

          <SupportPacketSectionCard
            description="When the packet needs to leave your phone, the unlock keeps the good parts together in one exportable version."
            title="Full packet unlock"
          >
            <div className="space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              <p>Resume + narrative builder, proof organization, and cleaner handoff language.</p>
              <p>Export or share the packet when work, housing, court, or support needs the full picture.</p>
              <p>One-time payment. No monthly plan.</p>
            </div>
          </SupportPacketSectionCard>
        </div>

        <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          <SupportPacketSectionCard
            description="Felons Melon includes re-entry tools like Just Left Prison?, a practical module that helps translate prison survival into outside-world survival: first 72 hours, destination training, information safety, threat dial, daily reset, and proof-building."
            title="Built for the first days outside"
          >
            <div className="flex flex-wrap gap-3">
              <TrackedLink
                className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-5 py-3 text-sm font-semibold uppercase"
                detail="support packet page"
                event="click_preview_reentry_module"
                href="/just-left-prison"
              >
                Preview the Re-Entry Module
              </TrackedLink>
              <Link
                className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-5 py-3 text-sm font-semibold uppercase"
                href="/intake"
              >
                Start Free Proof Preview
              </Link>
            </div>
          </SupportPacketSectionCard>

          <SupportPacketSectionCard
            description="The packet grows into the story people need to see when they ask what changed."
            title="Resume + Narrative Builder"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {resumeNarrativeCards.map((card) => (
                <div
                  className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4"
                  key={card.title}
                >
                  <p className="text-sm font-semibold text-[var(--fm-cream)]">{card.title}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">{card.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-5 py-3 text-sm font-semibold uppercase"
                href="/narrative"
              >
                Open Narrative Builder
              </Link>
              <Link
                className="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border)] px-5 py-3 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-gold)] hover:text-[var(--fm-gold-light)]"
                href="/support-packet/preview"
              >
                Preview packet
              </Link>
            </div>
          </SupportPacketSectionCard>
        </section>

        <div className="grid gap-6 md:grid-cols-[1.05fr_0.95fr]">
          <SupportPacketSectionCard
            description="The free preview stays open so people can see the structure before they spend money."
            title="Free Proof Preview"
            tone="paper"
          >
            <div className="space-y-3 text-sm leading-7 text-black/80">
              <p>Start your proof packet.</p>
              <p>Preview the re-entry module.</p>
              <p>Capture progress and organize goals.</p>
              <p>Preview your story.</p>
              <p>No monthly bill.</p>
            </div>
          </SupportPacketSectionCard>

        </div>

        <section className="flex flex-wrap gap-4">
          <Link
            className="rounded-[18px] bg-[#f97316] px-6 py-4 text-base font-semibold text-black transition hover:bg-[#fb923c]"
            href="/intake"
          >
            Start Free Proof Preview
          </Link>
          <Link
            className="rounded-[18px] border border-[var(--fm-border)] px-6 py-4 text-base font-semibold text-[var(--fm-muted)] transition hover:border-[var(--fm-gold)] hover:text-[var(--fm-gold-light)]"
            href="/support-packet/preview"
          >
            Preview packet
          </Link>
        </section>

        <PlanFeatureCallout
          eyebrow="One-time unlock"
          feature="premium-packet-builder"
        />
      </div>
    </main>
  );
}
