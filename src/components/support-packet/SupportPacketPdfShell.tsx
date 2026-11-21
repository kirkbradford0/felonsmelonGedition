"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import UpgradeButton from "../fmkb/UpgradeButton";
import { FM_PACKET_BUILDER_OFFER } from "../../features/billing/packet-builder-offer";
import type { PlanStatus } from "../../lib/fmkb-subscription";
import { getSupportPacketPrintStyleLabel } from "../../lib/support-packet-storage";
import type { SupportPacketPrintStyle } from "../../types/support-packet";

type SupportPacketPdfShellProps = {
  children: ReactNode;
  updatedAt?: string;
  printStyle: SupportPacketPrintStyle;
  autoFocusExport?: boolean;
  exportUnlocked?: boolean;
  planStatus: PlanStatus;
  onGeneratePdf: () => Promise<void>;
};

export default function SupportPacketPdfShell({
  children,
  updatedAt,
  printStyle,
  autoFocusExport = false,
  exportUnlocked = false,
  planStatus,
  onGeneratePdf,
}: SupportPacketPdfShellProps) {
  const downloadButtonRef = useRef<HTMLButtonElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canExportPdf = planStatus === "pro" || exportUnlocked;

  useEffect(() => {
    if (autoFocusExport) {
      downloadButtonRef.current?.focus();
    }
  }, [autoFocusExport]);

  const shellTone =
    printStyle === "mitigation"
      ? "rounded-[2rem] border border-black/15 bg-[#f4efe7] p-4 text-black shadow-2xl shadow-black/20"
      : "rounded-[2rem] border border-black/10 bg-[#f7f2ea] p-4 text-black shadow-2xl shadow-black/20";

  async function handleGeneratePdf() {
    setLoading(true);
    setError(null);

    try {
      await onGeneratePdf();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to generate the PDF.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className={`${shellTone} print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none sm:p-8`}
    >
      <div className="mx-auto max-w-4xl print:max-w-none">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5 print:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#8a6f24]">
              Support Packet Preview
            </p>
            <p className="mt-2 text-sm text-black/65">
              {canExportPdf
                ? `${getSupportPacketPrintStyleLabel(printStyle)} layout active. FM PDF download is ready now.`
                : `${getSupportPacketPrintStyleLabel(printStyle)} layout active. ${FM_PACKET_BUILDER_OFFER.previewNote}`}
            </p>
          </div>
          {canExportPdf ? (
            <button
              ref={downloadButtonRef}
              className="rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading}
              onClick={handleGeneratePdf}
              type="button"
            >
              {loading ? "Generating PDF..." : "Download / print PDF"}
            </button>
          ) : (
            <UpgradeButton
              buttonClassName="rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white"
              checkoutKind="export"
              label={`Unlock export / print - ${FM_PACKET_BUILDER_OFFER.priceLabel}`}
            />
          )}
        </div>

        {children}

        {error ? (
          <p className="mt-4 rounded-xl border border-red-300/40 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="mt-8 border-t border-black/10 pt-4 text-xs uppercase tracking-[0.22em] text-black/45">
          Generated with Felons Melon
          {updatedAt ? ` - Updated ${new Date(updatedAt).toLocaleDateString()}` : ""}
        </div>
      </div>
    </section>
  );
}
