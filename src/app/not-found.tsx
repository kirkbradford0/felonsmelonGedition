import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found — Felons Melon",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4 py-24 text-[#F5F5F5]">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.02] px-6 py-10 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">404</p>
        <h1 className="mt-3 font-mono text-3xl font-bold leading-tight sm:text-4xl">
          That page is not here.
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#9a9a9a]">
          The link may be old, or the address may have a typo. Nothing was lost — start
          from one of these instead.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="rounded-xl bg-[#00FF41] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#00FF41]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/60"
          >
            Go home
          </Link>
          <Link
            href="/narrative/interview"
            className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white/85 transition hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/40"
          >
            Answer three questions
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white/85 transition hover:border-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF41]/40"
          >
            Contact
          </Link>
        </div>
      </div>
    </main>
  );
}
