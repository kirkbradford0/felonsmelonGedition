import type { ReactNode } from "react";
import Link from "next/link";

const NAV_ITEMS = [
  { href: "/modules", label: "Modules" },
  { href: "/progress", label: "Progress" },
  { href: "/proof", label: "Proof" },
  { href: "/profile", label: "Profile" },
] as const;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <div className="border-b border-white/10 bg-black/35 px-5 py-4 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
              FM Cognitive OS
            </p>
            <p className="mt-2 text-sm text-[var(--fm-muted)]">
              Modules, progress, proof, and profile stay in one lane.
            </p>
          </div>
          <nav className="flex flex-wrap gap-2">
            {NAV_ITEMS.map((item) => (
              <Link
                className="rounded-full border border-white/10 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[var(--fm-muted)] transition hover:border-[var(--fm-melon)] hover:text-[var(--fm-cream)]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div>{children}</div>
    </div>
  );
}

