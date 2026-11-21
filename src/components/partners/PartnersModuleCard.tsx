"use client";

import Link from "next/link";

type PartnersModuleCardProps = {
  title: string;
  description: string;
  href: string;
  completed: boolean;
  shareHref?: string;
};

export default function PartnersModuleCard({
  title,
  description,
  href,
  completed,
  shareHref,
}: PartnersModuleCardProps) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-white">{title}</p>
          <p className="mt-2 text-sm leading-6 text-white/60">{description}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${
            completed
              ? "bg-[#14532d] text-[#bbf7d0]"
              : "bg-white/10 text-white/55"
          }`}
        >
          {completed ? "Completed" : "Open"}
        </span>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          className="rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-semibold text-black"
          href={href}
        >
          {completed ? "Review Module" : "Start Module"}
        </Link>
        {completed && shareHref ? (
          <Link
            className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
            href={shareHref}
          >
            View Share Card
          </Link>
        ) : null}
      </div>
    </div>
  );
}
