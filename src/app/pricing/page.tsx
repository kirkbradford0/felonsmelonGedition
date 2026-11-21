import Link from "next/link";
import UpgradeButton from "../../components/fmkb/UpgradeButton";
import FMStripeBillingContact from "../../components/billing/FMStripeBillingContact";
import { PUBLIC_SUPPORT_EMAIL } from "../../lib/public-site-copy";
import { FM_TRIAL_DAYS } from "../../lib/fm-trial";

const freeFeatures = [
  "Consent + entrance flow (Nikola, Sparky, quarantine)",
  "Core modules and daily check-in",
  "7-day reset plan and one-move checklist",
  "Basic proof preview",
  "Emergency don't-crash page",
] as const;

const fmPlusFeatures = [
  "Everything in Free",
  "Full proof timeline and FM Score detail",
  "Narrative workspace and audience versions",
  "Support packet export and defense letter builder",
  "Coach memory, routing metrics, and weekly reports",
] as const;

const sponsorFeatures = [
  "Sponsor one person's FM plan for a month",
  "No account access to their private notes",
  "Built for family, churches, mutual aid, and supporters",
] as const;

const orgFeatures = [
  "Private reset plans for your people",
  "Appointment reminders and stability check-ins",
  "Anonymous weekly outcome reporting",
  "Built for sober living, reentry, churches, and peer coaches",
] as const;

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)] sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <section className="rounded-md border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 shadow-2xl shadow-black/25 sm:p-8">
          <p className="fm-kicker">FM access</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
            Free gets you moving. FM+ builds the full proof picture.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
            Crisis help and the core reset stay free forever. FM+ adds narrative depth, packet export,
            coach memory, and employer-grade detail — with a {FM_TRIAL_DAYS}-day trial so you know
            what you are buying before billing starts.
          </p>
        </section>

        <section className="grid gap-4 lg:grid-cols-4">
          <article className="rounded-md border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Free
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
              Reset lane
            </h2>
            <p className="mt-3 text-4xl font-semibold text-white">$0</p>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              {freeFeatures.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <Link
              className="fm-button-secondary mt-6 inline-flex items-center justify-center rounded-md px-5 py-3 text-sm font-semibold uppercase"
              href="/interview"
            >
              Start free
            </Link>
          </article>

          <article className="rounded-md border border-[#00ff41]/20 bg-[#111318] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              FM+ Pro
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
              Full picture
            </h2>
            <p className="mt-3 text-4xl font-semibold text-[#00ff41]">
              $19.95<span className="text-base text-[var(--fm-muted)]">/mo</span>
            </p>
            <p className="mt-2 text-xs font-semibold text-[#FFD046]">
              50% off ($9.98/mo) via monthly CBT module completion or Bring Your Own AI Key
            </p>
            <p className="mt-2 text-sm text-[#00ff41]/80">
              {FM_TRIAL_DAYS}-day free trial · cancel before day {FM_TRIAL_DAYS + 1} = $0
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              {fmPlusFeatures.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="mt-6">
              <UpgradeButton
                buttonClassName="rounded-md bg-[#00ff41] px-5 py-4 text-sm font-semibold text-black"
                checkoutKind="fm_plus"
                label={`Start ${FM_TRIAL_DAYS}-day trial`}
                pendingLabel="Opening trial checkout..."
                requiresTrialConsent
                showHelperText
                helperText="Card saved today. No charge until day 15 if you keep FM+."
              />
            </div>
          </article>

          <article className="rounded-md border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Sponsor pass
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
              Help someone
            </h2>
            <p className="mt-3 text-4xl font-semibold text-white">$19</p>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              {sponsorFeatures.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="mt-6">
              <UpgradeButton
                buttonClassName="rounded-md border border-[var(--fm-border)] px-5 py-4 text-sm font-semibold text-white"
                checkoutKind="sponsor"
                label="Sponsor a plan"
                pendingLabel="Opening sponsor checkout..."
              />
            </div>
          </article>

          <article className="rounded-md border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Org pilot
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
              Small team
            </h2>
            <p className="mt-3 text-4xl font-semibold text-white">
              $49<span className="text-base text-[var(--fm-muted)]">/mo</span>
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-muted)]">
              {orgFeatures.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="mt-6">
              <UpgradeButton
                buttonClassName="rounded-md border border-[var(--fm-border)] px-5 py-4 text-sm font-semibold text-white"
                checkoutKind="org_pilot"
                label="Start org pilot"
                pendingLabel="Opening org checkout..."
              />
            </div>
          </article>
        </section>

        <section className="rounded-md border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-6 text-sm leading-7 text-[var(--fm-muted)] shadow-2xl shadow-black/20">
          <h2 className="text-xl font-semibold text-[var(--fm-cream)]">
            Trial terms — plain language
          </h2>
          <p className="mt-3">
            FM+ trial lasts {FM_TRIAL_DAYS} days. Your card is saved at signup, but you are not
            charged until the trial ends. Cancel anytime before then through billing settings and you
            pay nothing. One trial per account.
          </p>
          <p className="mt-3">
            FM is not a law firm, lender, employer, medical provider, emergency service, or reporting
            tool. Outputs are drafting, planning, and organization support.
          </p>
          <p className="mt-3">
            FM does not automatically share progress with parole, probation, law enforcement,
            sponsors, partners, or third parties.
          </p>
          <p className="mt-3">
            Payment or billing questions: use billing settings in your dashboard, or email{" "}
            <FMStripeBillingContact className="text-[var(--fm-cream)] underline" />
            . Product help:{" "}
            <a className="text-[var(--fm-cream)] underline" href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}>
              {PUBLIC_SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}