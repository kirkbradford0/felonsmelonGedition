"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import UpgradeButton from "../fmkb/UpgradeButton";
import { FMMetaPill } from "../fm/FMProductPrimitives";
import { useFMShellState } from "../fm/useFMShellState";

const NAV_ITEMS = [
  { href: "/recovery-vault", label: "Dashboard" },
  { href: "/recovery-vault/worksheets", label: "Worksheets" },
  { href: "/recovery-vault/modules", label: "Modules" },
  { href: "/recovery-vault/groups", label: "AI Groups" },
  { href: "/recovery-vault/admin", label: "Admin" },
];

type RecoveryVaultShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function RecoveryVaultShell({
  title,
  description,
  children,
}: RecoveryVaultShellProps) {
  const pathname = usePathname();
  const shell = useFMShellState();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#1f2937_0%,#0a0d12_35%,#07090f_80%)] text-white">
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-10 pt-6 sm:px-6">
        <header className="rounded-2xl border border-white/10 bg-black/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-200/80">
                FM Recovery Vault
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                {title}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">{description}</p>
            </div>
            <div className="grid gap-2 text-right">
              <FMMetaPill tone={shell.planStatus === "pro" ? "green" : "blue"}>
                {shell.planStatus === "pro" ? "Premium Active" : "Free Tier"}
              </FMMetaPill>
              <p className="text-xs text-slate-400">Signed in as {shell.userName}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/recovery-vault" && pathname.startsWith(item.href));
              return (
                <Link
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                    active
                      ? "border-amber-300/50 bg-amber-300/15 text-amber-100"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
                  }`}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
            {shell.planStatus !== "pro" ? (
              <div className="ml-auto">
                <UpgradeButton
                  label="Upgrade To Premium"
                  pendingLabel="Opening checkout..."
                  checkoutKind="fm_plus"
                  buttonClassName="rounded-lg bg-amber-300 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-black"
                />
              </div>
            ) : null}
          </div>
        </header>

        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
