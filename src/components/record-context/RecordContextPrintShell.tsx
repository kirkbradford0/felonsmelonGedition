"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { FMDocumentSignatureBlock } from "../fm/document";
import {
  getAudienceLabel,
  getExportLabel,
  getTonePresetLabel,
} from "../../lib/record-context-storage";
import type { RecordContextVersion } from "../../types/record-context";

type RecordContextPrintShellProps = {
  children: ReactNode;
  version: RecordContextVersion | null;
  updatedAt?: string;
  autoFocusPrint?: boolean;
};

export default function RecordContextPrintShell({
  children,
  version,
  updatedAt,
  autoFocusPrint = false,
}: RecordContextPrintShellProps) {
  const printButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (autoFocusPrint) {
      printButtonRef.current?.focus();
    }
  }, [autoFocusPrint]);

  return (
    <section className="rounded-[2rem] border border-black/10 bg-[#f7f2ea] p-4 text-black shadow-2xl shadow-black/20 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none sm:p-8">
      <div className="mx-auto max-w-5xl print:max-w-none">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5 print:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#8a6f24]">
              Record Context Export
            </p>
            <p className="mt-2 text-sm text-black/65">
              {version
                ? `${getExportLabel(version.exportType)} • ${getTonePresetLabel(version.tone)}`
                : "Build a complete narrative, then print or export it from here."}
            </p>
          </div>
          <button
            ref={printButtonRef}
            className="rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white"
            onClick={() => window.print()}
            type="button"
          >
            Print Narrative
          </button>
        </div>

        {version ? (
          <div className="mb-6 rounded-[1.5rem] border border-black/10 bg-white/70 p-5 print:mb-4 print:rounded-none print:border-x-0 print:border-t-0 print:bg-white print:px-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
                  {version.title}
                </p>
                <p className="mt-2 text-sm text-black/65">
                  {version.direction === "inward-facing"
                    ? "Inward Facing"
                    : getAudienceLabel(version.audience)}
                </p>
              </div>
              <div className="space-y-1 text-right text-xs uppercase tracking-[0.18em] text-black/45">
                <p>{getExportLabel(version.exportType)}</p>
                <p>{getTonePresetLabel(version.tone)}</p>
                {version.dateRangeLabel ? <p>{version.dateRangeLabel}</p> : null}
                {updatedAt ? <p>Updated {new Date(updatedAt).toLocaleDateString()}</p> : null}
              </div>
            </div>
          </div>
        ) : null}

        {children}

        {version ? (
          <div className="mt-8">
            <FMDocumentSignatureBlock
              primaryHint="Signature"
              primaryLabel="Prepared By"
              secondaryHint="Date"
              secondaryLabel="Signed On"
            />
          </div>
        ) : null}

        <div className="mt-8 border-t border-black/10 pt-4 text-xs uppercase tracking-[0.22em] text-black/45">
          Generated with Felons Melon
          {updatedAt ? ` • Updated ${new Date(updatedAt).toLocaleDateString()}` : ""}
        </div>
      </div>
    </section>
  );
}
