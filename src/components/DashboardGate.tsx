"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import UpgradeButton from "./fmkb/UpgradeButton";

type DashboardGateProps = {
  isPro: boolean;
  narrativeComplete: boolean;
  narrativeProgressLabel?: string;
  onVisibilityChange?: (visible: boolean) => void;
  proofComplete: boolean;
  proofProgressLabel?: string;
  savedPlan: boolean;
};

type GateStep = {
  body: string;
  eyebrow: string;
  href?: string;
  label: string;
  status: "active" | "complete" | "locked" | "pending";
  title: string;
};

const STATUS_CLASSES: Record<GateStep["status"], string> = {
  active: "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]",
  complete: "border-[rgba(var(--fm-melon-rgb),0.24)] bg-[rgba(var(--fm-melon-rgb),0.07)] text-[var(--fm-melon)]",
  locked: "border-[var(--fm-border)] bg-black/35 text-[var(--fm-muted)]",
  pending: "border-[rgba(201,168,76,0.28)] bg-[rgba(201,168,76,0.08)] text-[var(--fm-gold-light)]",
};

function getProgressPercent({
  narrativeComplete,
  proofComplete,
  savedPlan,
}: {
  narrativeComplete: boolean;
  proofComplete: boolean;
  savedPlan: boolean;
}) {
  const completed = [savedPlan, proofComplete, narrativeComplete].filter(Boolean).length;
  return Math.round((completed / 3) * 100);
}

export default function DashboardGate({
  isPro,
  narrativeComplete,
  narrativeProgressLabel,
  onVisibilityChange,
  proofComplete,
  proofProgressLabel,
  savedPlan,
}: DashboardGateProps) {
  const [dismissed, setDismissed] = useState(false);
  const reportedVisibilityRef = useRef<boolean | null>(null);
  const router = useRouter();
  const allClear = savedPlan && proofComplete && (narrativeComplete || !isPro);
  const visible = !dismissed && !allClear;
  const progressPercent = getProgressPercent({
    narrativeComplete,
    proofComplete,
    savedPlan,
  });

  const primaryAction = useMemo(() => {
    if (!savedPlan) {
      return {
        href: "/coaches/sparky",
        label: "Start with Sparky",
        title: "Start clean with Sparky.",
      };
    }

    if (!proofComplete) {
      return {
        href: "/proof",
        label: "Build Proof Packet",
        title: "Your Proof Packet needs one more clean pass.",
      };
    }

    if (isPro && !narrativeComplete) {
      return {
        href: "/record-context",
        label: "Finish Narrative",
        title: "Your Proof is started. Finish the Narrative layer.",
      };
    }

    return {
      href: undefined,
      label: "Open Dashboard",
      title: "You are ready to use the dashboard.",
    };
  }, [isPro, narrativeComplete, proofComplete, savedPlan]);

  const steps: GateStep[] = [
    {
      body: savedPlan
        ? "Sparky has enough signal to keep routing the next move."
        : "Answer Sparky first so FM knows what proof should be built.",
      eyebrow: "Step 01",
      href: "/coaches/sparky",
      label: savedPlan ? "Started" : "Start",
      status: savedPlan ? "complete" : "active",
      title: "Sparky signal",
    },
    {
      body: proofComplete
        ? "Recent proof exists and can support your next output."
        : "Build the receipts: actions, follow-through, and visible progress.",
      eyebrow: "Step 02",
      href: "/proof",
      label: proofProgressLabel ?? (proofComplete ? "Complete" : "Pending"),
      status: proofComplete ? "complete" : savedPlan ? "active" : "pending",
      title: "Proof Packet",
    },
    {
      body: isPro
        ? narrativeComplete
          ? "The explanation layer is ready to shape for the right audience."
          : "Finish the context that explains what happened and what changed."
        : "Upgrade when you need the explanation layer beside your proof.",
      eyebrow: "Step 03",
      href: isPro ? "/record-context" : undefined,
      label: isPro
        ? narrativeProgressLabel ?? (narrativeComplete ? "Complete" : "Pending")
        : "14-day trial to unlock",
      status: isPro
        ? narrativeComplete
          ? "complete"
          : proofComplete
            ? "active"
            : "pending"
        : "locked",
      title: "Narrative",
    },
  ];

  useEffect(() => {
    if (reportedVisibilityRef.current === visible) {
      return;
    }

    reportedVisibilityRef.current = visible;
    onVisibilityChange?.(visible);
  }, [onVisibilityChange, visible]);

  if (!visible) {
    return null;
  }

  const handlePrimary = () => {
    if (primaryAction.href) {
      router.push(primaryAction.href);
      return;
    }

    setDismissed(true);
  };

  return (
    <section
      aria-label="Returning user dashboard gate"
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
    >
      <div className="absolute inset-0 bg-[rgba(10,11,13,0.74)] backdrop-blur-[2px]" />
      <div className="relative w-full max-w-xl rounded border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] p-6 shadow-[0_28px_90px_rgba(0,0,0,0.72),0_0_40px_rgba(var(--fm-melon-rgb),0.07)] sm:p-8">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,var(--fm-melon),transparent)]" />

        <p className="font-[var(--font-fm-mono)] text-[11px] uppercase tracking-[0.14em] text-[var(--fm-melon)]">
          Returning User
        </p>
        <h1 className="mt-4 text-2xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-3xl">
          {primaryAction.title}
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
          Keep the dashboard clean by finishing the path that makes the packet useful:
          Sparky signal, Proof Packet, and Narrative when FM+ is active.
        </p>

        <div className="mt-6 rounded border border-[var(--fm-border)] bg-black/30 p-4">
          <div className="flex items-center justify-between gap-4 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--fm-muted)]">
            <span>Readiness</span>
            <span className="text-[var(--fm-melon)]">{progressPercent}%</span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded bg-[var(--fm-surface-soft)]">
            <div
              className="h-full rounded bg-[var(--fm-melon)] shadow-[0_0_12px_rgba(var(--fm-melon-rgb),0.42)] transition-[width] duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-3">
          {steps.map((step) => (
            <button
              className={`rounded border p-4 text-left transition hover:border-[var(--fm-melon)] ${STATUS_CLASSES[step.status]}`}
              disabled={!step.href && step.status === "locked"}
              key={step.title}
              onClick={() => {
                if (step.href) {
                  router.push(step.href);
                }
              }}
              aria-disabled={!step.href && step.status === "locked"}
              type="button"
            >
              <span className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] opacity-80">
                  {step.eyebrow}
                </span>
                <span className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em]">
                  {step.label}
                </span>
              </span>
              <span className="mt-2 block text-base font-semibold text-[var(--fm-cream)]">
                {step.title}
              </span>
              <span className="mt-1 block text-sm leading-6 text-[var(--fm-muted)]">
                {step.body}
              </span>
            </button>
          ))}
        </div>

        {!isPro ? (
          <div className="mt-4 rounded border border-[rgba(201,168,76,0.24)] bg-[rgba(201,168,76,0.07)] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-gold-light)]">
                  FM+ Narrative
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--fm-muted)]">
                  Add audience-ready Narrative for court, work, housing, and trust repair.
                </p>
              </div>
              <UpgradeButton
                buttonClassName="fm-button-secondary inline-flex shrink-0 items-center justify-center rounded px-4 py-3 text-xs font-semibold uppercase"
                label="Start 14-day trial"
                pendingLabel="Opening..."
                requiresTrialConsent
              />
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
          <button
            className="fm-button-primary rounded px-5 py-4 text-sm font-semibold uppercase"
            onClick={handlePrimary}
            type="button"
          >
            {primaryAction.label}
          </button>
          <button
            className="rounded border border-[var(--fm-border)] px-5 py-4 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-strong)] hover:text-[var(--fm-cream)]"
            onClick={() => setDismissed(true)}
            type="button"
          >
            View dashboard anyway
          </button>
        </div>
      </div>
    </section>
  );
}
