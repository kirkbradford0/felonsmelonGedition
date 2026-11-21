"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FM_REFERRAL_UNLOCK_COUNT, getFMUnlockLabel } from "../../lib/fm-access";
import type { PlanStatus } from "../../lib/fmkb-subscription";

type FMProductShellProps = {
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
  eyebrow?: string;
  title: string;
  description: string;
  userName?: string;
  planStatus: PlanStatus;
  referralsCount?: number;
  rightSlot?: ReactNode;
};

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Tour", href: "/tour" },
  { label: "PROOF", href: "/proof" },
  { label: "NARRATIVE", href: "/narrative" },
  { label: "Employment", href: "/employment" },
  { label: "Housing", href: "/housing" },
  { label: "Modules", href: "/modules" },
  { label: "FM TOOLS", href: "/fm-tools" },
  { label: "Recovery Vault", href: "/recovery-vault" },
  { label: "HyperJobs", href: "/hyperjobs" },
  { label: "FM Coaches", href: "/coaches" },
  { label: "Event Ledger", href: "/event-ledger" },
  { label: "My Profile", href: "/my-profile" },
  { label: "Resources", href: "/resources" },
  { label: "Learning & Markets", href: "/learning-markets" },
  { label: "Settings", href: "/settings" },
];

export default function FMProductShell({
  backHref,
  backLabel = "Back",
  children,
  eyebrow = "Felon's Melon OS",
  title,
  description,
  userName = "Kirk",
  planStatus,
  referralsCount = 0,
  rightSlot,
}: FMProductShellProps) {
  const pathname = usePathname();
  const remainingReferrals = Math.max(FM_REFERRAL_UNLOCK_COUNT - referralsCount, 0);

  return (
    <div className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <div className="mx-auto grid min-h-screen w-full max-w-[1600px] lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-[var(--fm-border)] bg-[rgba(0,0,0,0.86)] px-4 py-4 backdrop-blur-sm lg:min-h-screen lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <div className="flex items-center justify-between gap-3 lg:block">
            <Link className="group block" href="/">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] text-sm font-black text-[var(--fm-melon)] shadow-[0_0_28px_rgba(var(--fm-melon-rgb),0.08)]">
                  FM
                </div>
                <div>
                  <p className="fm-display text-sm text-[var(--fm-cream)]">
                    Felon's Melon
                  </p>
                  <p className="mt-1 text-[11px] uppercase text-[var(--fm-muted)]">
                    Proof + Narrative
                  </p>
                </div>
              </div>
            </Link>
          </div>

          <div className="fm-card mt-5 rounded-sm p-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-sm border border-white/15 bg-[var(--fm-surface-raised)] text-sm font-black text-white">
                {userName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{userName}</p>
                <p className="truncate text-xs text-[var(--fm-muted)]">
                  Full access
                </p>
              </div>
            </div>
          </div>

          <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  className={`rounded-sm border px-3 py-2.5 text-sm font-semibold uppercase tracking-[0.12em] transition ${
                    active
                      ? "border-white bg-white/[0.04] text-white"
                      : "border-transparent text-[var(--fm-muted)] hover:border-[var(--fm-border)] hover:bg-white/[0.03] hover:text-white"
                  }`}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="fm-card mt-6 hidden rounded-sm p-4 lg:block">
            <p className="fm-kicker">Operating rule</p>
            <p className="mt-3 text-sm leading-6 text-[var(--fm-muted)]">
              Sparky catches first contact. Proof keeps receipts. Narrative shapes the explanation.
            </p>
          </div>
        </aside>

        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <header className="mb-6 border-b border-[var(--fm-border)] pb-5">
            {backHref ? (
              <Link
                className="mb-4 inline-flex items-center rounded border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-[var(--fm-cream)] transition hover:border-[var(--fm-gold)] hover:bg-[rgba(201,168,76,0.08)] hover:text-[var(--fm-gold-light)]"
                href={backHref}
              >
                &larr; {backLabel}
              </Link>
            ) : null}
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-4xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-sm border border-white/20 bg-[var(--fm-melon-dim)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--fm-melon)]">
                    Private beta
                  </span>
                  <span className="rounded-sm border border-[var(--fm-border)] bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                    Readiness OS
                  </span>
                </div>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--fm-muted)]">
                  {eyebrow}
                </p>
                <h1 className="fm-display mt-3 text-3xl leading-[0.95] text-white sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
                  {description}
                </p>
              </div>
              {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
            </div>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
