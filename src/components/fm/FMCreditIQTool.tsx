"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import FMProductShell from "./FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "./FMProductPrimitives";
import { useFMShellState } from "./useFMShellState";

type CreditTier = {
  label: string;
  range: string;
  min: number;
  max: number;
  colorClass: string;
  accentClass: string;
  apr: number;
  lenderMeaning: string;
  fmMove: string;
};

const CREDIT_TIERS: CreditTier[] = [
  {
    label: "Poor",
    range: "300-579",
    min: 300,
    max: 579,
    colorClass: "text-red-300",
    accentClass: "bg-red-500",
    apr: 24.99,
    lenderMeaning: "Most lenders decline. Secured cards and credit-builder products may be the starting lane.",
    fmMove: "Check errors first, then protect every on-time payment.",
  },
  {
    label: "Fair",
    range: "580-669",
    min: 580,
    max: 669,
    colorClass: "text-orange-300",
    accentClass: "bg-orange-500",
    apr: 17.99,
    lenderMeaning: "Some approvals happen, usually with higher rates and tighter limits.",
    fmMove: "Move utilization down and keep new applications limited.",
  },
  {
    label: "Good",
    range: "670-739",
    min: 670,
    max: 739,
    colorClass: "text-yellow-200",
    accentClass: "bg-yellow-400",
    apr: 11.99,
    lenderMeaning: "Most lenders approve. Rates are reasonable, but not usually the best.",
    fmMove: "Protect the score and attack balances that keep rates higher.",
  },
  {
    label: "Very Good",
    range: "740-799",
    min: 740,
    max: 799,
    colorClass: "text-emerald-300",
    accentClass: "bg-emerald-500",
    apr: 8.49,
    lenderMeaning: "Strong approval odds and near-prime rates on many products.",
    fmMove: "Use the score as leverage before taking any new debt.",
  },
  {
    label: "Exceptional",
    range: "800-850",
    min: 800,
    max: 850,
    colorClass: "text-sky-300",
    accentClass: "bg-sky-500",
    apr: 6.49,
    lenderMeaning: "Best-rate territory. Lenders compete harder for your business.",
    fmMove: "Keep the system boring: low balances, on-time payments, and careful applications.",
  },
];

const MOVE_STEPS = [
  {
    title: "Get the number",
    body: "Use a free score tool so you know the baseline before you guess. No hard pull should be needed for a soft-check score.",
  },
  {
    title: "Find what is dragging it",
    body: "Late payments, high balances, collections, thin history, and too many inquiries usually move the needle fastest.",
  },
  {
    title: "Attack utilization",
    body: "If credit card balances are high, lowering them can move a score faster than almost anything else.",
  },
  {
    title: "Protect payment history",
    body: "Autopay minimums, reminders, and due-date tracking keep one missed payment from costing months of progress.",
  },
  {
    title: "Dispute wrong items",
    body: "If the report is wrong, document it and dispute it. Bad data should not be allowed to tax your future.",
  },
];

function getTier(score: number | null) {
  if (score === null) {
    return null;
  }

  return CREDIT_TIERS.find((tier) => score >= tier.min && score <= tier.max) ?? null;
}

function getNextTier(tier: CreditTier | null) {
  if (!tier) {
    return null;
  }

  const index = CREDIT_TIERS.findIndex((item) => item.label === tier.label);

  return CREDIT_TIERS[index + 1] ?? null;
}

function parsePositiveNumber(value: string) {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function calculateMonthlyPayment(principal: number, annualRate: number, months: number) {
  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) {
    return principal / months;
  }

  return (
    (principal * monthlyRate * (1 + monthlyRate) ** months) /
    ((1 + monthlyRate) ** months - 1)
  );
}

function formatMoney(value: number) {
  return new Intl.NumberFormat(undefined, {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value);
}

export default function FMCreditIQTool() {
  const shell = useFMShellState();
  const [scoreInput, setScoreInput] = useState("");
  const [loanAmount, setLoanAmount] = useState("10000");
  const [termMonths, setTermMonths] = useState("60");
  const score = parsePositiveNumber(scoreInput);
  const clampedScore = score ? Math.min(Math.max(Math.round(score), 300), 850) : null;
  const tier = getTier(clampedScore);
  const nextTier = getNextTier(tier);
  const amount = parsePositiveNumber(loanAmount);
  const months = parsePositiveNumber(termMonths);
  const simulator = useMemo(() => {
    if (!tier || !nextTier || !amount || !months) {
      return null;
    }

    const currentMonthly = calculateMonthlyPayment(amount, tier.apr, months);
    const nextMonthly = calculateMonthlyPayment(amount, nextTier.apr, months);
    const monthlySavings = currentMonthly - nextMonthly;

    return {
      currentTotal: currentMonthly * months,
      nextTotal: nextMonthly * months,
      monthlySavings,
      totalSavings: monthlySavings * months,
    };
  }, [amount, months, nextTier, tier]);

  return (
    <FMProductShell
      description="Know your score, understand what moves it, and see why each point can change the real cost of money."
      eyebrow="Credit IQ - Sparky Edition"
      title="Your score is costing you money."
      {...shell}
    >
      <div className="grid gap-4">
        <section className="overflow-hidden rounded-lg border border-[var(--fm-border)] bg-[linear-gradient(180deg,#17170f,#0b0d0b)]">
          <div className="px-5 py-12 text-center sm:px-8 sm:py-16">
            <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Credit IQ - Sparky Edition
            </p>
            <h2 className="mt-5 text-5xl font-black leading-[0.95] text-[var(--fm-cream)] sm:text-7xl">
              Your score is
              <span className="block text-[var(--fm-gold)]">costing you money</span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-[var(--fm-muted)]">
              Five steps. Know your score, understand what moves it, and see what a cleaner score can be worth in real dollars.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                className="rounded-md bg-[var(--fm-gold)] px-5 py-3 text-sm font-black text-black transition hover:brightness-110"
                href="https://www.creditkarma.com/free-credit-score"
                rel="noreferrer"
                target="_blank"
              >
                Open Credit Karma
              </a>
              <Link
                className="rounded-md border border-[var(--fm-border)] px-5 py-3 text-sm font-black text-[var(--fm-cream)] transition hover:border-[var(--fm-border-accent)]"
                href="#dollar-simulator"
              >
                Dollar simulator
              </Link>
            </div>
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Step 1"
              title="Get your free score"
              description="Start with a baseline. A soft-check score is enough to know which lane you are in and what to move first."
              right={<FMMetaPill tone="yellow">No hard pull</FMMetaPill>}
            />
            <div className="grid gap-4 p-4">
              <label>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fm-muted)]">
                  Enter your score
                </span>
                <input
                  className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-4 py-4 text-2xl font-black text-white outline-none focus:border-[var(--fm-border-accent)]"
                  inputMode="numeric"
                  max={850}
                  min={300}
                  onChange={(event) => setScoreInput(event.currentTarget.value)}
                  placeholder="Example: 625"
                  value={scoreInput}
                />
              </label>

              <div className="rounded-md border border-[var(--fm-border)] bg-black/30 p-4">
                <p className="text-sm text-[var(--fm-muted)]">Current lane</p>
                {tier ? (
                  <>
                    <p className={`mt-2 text-3xl font-black ${tier.colorClass}`}>
                      {tier.range} / {tier.label}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--fm-body)]">
                      {tier.lenderMeaning}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--fm-gold-light)]">
                      Sparky move: {tier.fmMove}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                    Put in a score from 300 to 850 to decode the lane.
                  </p>
                )}
              </div>

              <p className="text-xs leading-5 text-[var(--fm-muted)]">
                Educational estimate only. This is not credit repair, legal, lending, or financial advice.
              </p>
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="What you will see"
              title="Credit score lanes"
              description="The score is not identity. It is a pricing signal lenders use, and pricing signals can be improved."
            />
            <div className="grid gap-3 p-4">
              {CREDIT_TIERS.map((item) => (
                <div
                  className={`grid gap-3 rounded-md border border-[var(--fm-border)] bg-black/25 p-4 sm:grid-cols-[8px_110px_1fr] sm:items-center ${
                    tier?.label === item.label ? "ring-1 ring-[var(--fm-melon)]" : ""
                  }`}
                  key={item.label}
                >
                  <span className={`hidden h-10 rounded-full sm:block ${item.accentClass}`} />
                  <p className={`text-2xl font-black ${item.colorClass}`}>{item.range}</p>
                  <div>
                    <p className="font-black text-white">{item.label}</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--fm-muted)]">
                      {item.lenderMeaning}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </FMPanel>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1fr_0.9fr]" id="dollar-simulator">
          <FMPanel>
            <FMPanelHeader
              eyebrow="What to move"
              title="Five moves that usually matter"
              description="Pick one. The point is to create a repeatable money habit, not panic-fix everything in one night."
            />
            <div className="grid gap-3 p-4">
              {MOVE_STEPS.map((step, index) => (
                <article
                  className="rounded-md border border-[var(--fm-border)] bg-black/25 p-4"
                  key={step.title}
                >
                  <p className="font-[var(--font-fm-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--fm-gold-light)]">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-2 text-lg font-black text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">{step.body}</p>
                </article>
              ))}
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="Dollar simulator"
              title="What one tier could cost"
              description="Estimate how much a loan could change if your score moved into the next tier."
              right={<FMMetaPill tone="melon">Local only</FMMetaPill>}
            />
            <div className="grid gap-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fm-muted)]">
                    Loan amount
                  </span>
                  <input
                    className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-4 py-3 text-white outline-none focus:border-[var(--fm-border-accent)]"
                    inputMode="numeric"
                    onChange={(event) => setLoanAmount(event.currentTarget.value)}
                    value={loanAmount}
                  />
                </label>
                <label>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fm-muted)]">
                    Term months
                  </span>
                  <input
                    className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-4 py-3 text-white outline-none focus:border-[var(--fm-border-accent)]"
                    inputMode="numeric"
                    onChange={(event) => setTermMonths(event.currentTarget.value)}
                    value={termMonths}
                  />
                </label>
              </div>

              {simulator && tier && nextTier ? (
                <div className="rounded-md border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fm-melon)]">
                    {tier.label} to {nextTier.label}
                  </p>
                  <p className="mt-3 text-3xl font-black text-white">
                    {formatMoney(simulator.totalSavings)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--fm-body)]">
                    Estimated total difference over {months?.toLocaleString()} months. That is about{" "}
                    {formatMoney(simulator.monthlySavings)} per month.
                  </p>
                  <p className="mt-3 text-xs leading-5 text-[var(--fm-muted)]">
                    Uses example APRs by tier, not lender quotes. Actual offers depend on lender, income, debt, collateral, and report details.
                  </p>
                </div>
              ) : (
                <div className="rounded-md border border-[var(--fm-border)] bg-black/25 p-4 text-sm leading-6 text-[var(--fm-muted)]">
                  Enter a score below 800 plus amount and term to see a next-tier estimate.
                </div>
              )}
            </div>
          </FMPanel>
        </div>
      </div>
    </FMProductShell>
  );
}

