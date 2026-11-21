"use client";

import GenerationSourceNotice from "../GenerationSourceNotice";
import type { FMGenerationMetadata } from "../../../lib/fm-generation-metadata";
import type { ReactNode } from "react";

type FMDocumentShellProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  metadata: FMGenerationMetadata;
  badges?: string[];
  dateRangeLabel?: string;
  children: ReactNode;
  footerText?: string;
};

export default function FMDocumentShell({
  eyebrow,
  title,
  subtitle,
  metadata,
  badges = [],
  dateRangeLabel,
  children,
  footerText,
}: FMDocumentShellProps) {
  return (
    <section className="rounded-3xl border border-black/10 bg-white p-8 text-black print:mx-auto print:max-w-none print:rounded-none print:border-0 print:bg-white print:shadow-none">
      <div className="space-y-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-black/60">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-bold">{title}</h1>
          {subtitle ? (
            <p className="mt-3 max-w-4xl text-sm leading-7 text-black/75">{subtitle}</p>
          ) : null}

          <div className="mt-6">
            <GenerationSourceNotice
              compact
              metadata={metadata}
              title="Document source"
              tone="light"
            />
          </div>

          {dateRangeLabel || badges.length ? (
            <div className="mt-6 flex flex-wrap gap-3 text-sm text-black/70">
              {dateRangeLabel ? (
                <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2">
                  Date range: {dateRangeLabel}
                </span>
              ) : null}
              {badges.map((badge) => (
                <span
                  className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2"
                  key={badge}
                >
                  {badge}
                </span>
              ))}
            </div>
          ) : null}
        </header>

        {children}

        {footerText ? (
          <div className="border-t border-black/10 pt-4 text-xs uppercase tracking-[0.22em] text-black/45">
            {footerText}
          </div>
        ) : null}
      </div>
    </section>
  );
}
