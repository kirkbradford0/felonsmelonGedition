import Link from "next/link";
import type { FMPortalDefinition } from "../../lib/auth/portals";
import { buildPortalLoginUrl, buildPortalSignupUrl } from "../../lib/auth/portals";

const ACCENT_STYLES = {
  emerald: {
    border: "border-emerald-400/35",
    bg: "bg-emerald-500/10",
    badge: "text-emerald-300",
    button: "bg-emerald-400 text-slate-950 hover:bg-emerald-300",
    secondary: "border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/10",
  },
  orange: {
    border: "border-orange-400/35",
    bg: "bg-orange-500/10",
    badge: "text-orange-300",
    button: "bg-orange-400 text-slate-950 hover:bg-orange-300",
    secondary: "border-orange-400/30 text-orange-200 hover:bg-orange-500/10",
  },
  sky: {
    border: "border-sky-400/35",
    bg: "bg-sky-500/10",
    badge: "text-sky-300",
    button: "bg-sky-400 text-slate-950 hover:bg-sky-300",
    secondary: "border-sky-400/30 text-sky-200 hover:bg-sky-500/10",
  },
} as const;

export default function FMPortalCard({ portal }: { portal: FMPortalDefinition }) {
  const accent = ACCENT_STYLES[portal.accent];

  return (
    <article
      className={`flex h-full flex-col rounded-3xl border ${accent.border} ${accent.bg} p-6`}
    >
      <p className={`text-xs font-bold uppercase tracking-[0.24em] ${accent.badge}`}>
        {portal.label}
      </p>
      <h2 className="mt-4 text-2xl font-black text-white">{portal.headline}</h2>
      <p className="mt-3 flex-1 text-sm leading-7 text-white/70">{portal.description}</p>

      <div className="mt-6 grid gap-3">
        <Link
          className={`rounded-xl px-5 py-3 text-center text-sm font-black uppercase tracking-[0.12em] transition ${accent.button}`}
          href={buildPortalSignupUrl(portal.id)}
        >
          Enter as {portal.label}
        </Link>
        <Link
          className={`rounded-xl border px-5 py-3 text-center text-sm font-semibold transition ${accent.secondary}`}
          href={buildPortalLoginUrl(portal.id)}
        >
          Sign in
        </Link>
      </div>
    </article>
  );
}