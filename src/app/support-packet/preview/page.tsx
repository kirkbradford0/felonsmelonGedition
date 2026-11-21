"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SupportPacketCompletenessMeter from "../../../components/support-packet/SupportPacketCompletenessMeter";
import SupportPacketPreview from "../../../components/support-packet/SupportPacketPreview";
import SupportPacketPdfShell from "../../../components/support-packet/SupportPacketPdfShell";
import { FM_PACKET_BUILDER_OFFER } from "../../../features/billing/packet-builder-offer";
import { recordFMEventBreadcrumb } from "../../../lib/fm-event-breadcrumbs";
import { buildFMProofEngineResult } from "../../../lib/fm-proof-engine";
import { getSupportPacketPdfFilename } from "../../../lib/support-packet-pdf-filename";
import {
  buildRecordContextVersion,
  getRecordContextCompletion,
  loadRecordContextData,
} from "../../../lib/record-context-storage";
import {
  buildSupportPacketDemoData,
  hasSupportPacketContent,
  loadSupportPacketData,
} from "../../../lib/support-packet-storage";
import {
  fetchUserAccess,
  getCachedUserPlan,
  type PlanStatus,
} from "../../../lib/fmkb-subscription";
import { getSessionAccessToken } from "../../../lib/supabase";
import type {
  SupportPacketData,
  SupportPacketPdfAddendum,
  SupportPacketPdfProofSummary,
  SupportPacketPdfRequest,
} from "../../../types/support-packet";

function buildPdfRequest(data: SupportPacketData): SupportPacketPdfRequest {
  const proofEngine = buildFMProofEngineResult();
  const proofSummary = proofEngine.outputs["compact-summary"];
  const recordContext = loadRecordContextData();
  const recordContextCompletion = getRecordContextCompletion(recordContext);
  const recordContextAddendum = recordContextCompletion.isComplete
    ? buildRecordContextVersion(recordContext, {
        direction: "outward-facing",
        audience:
          data.packetMode === "employment" || data.packetMode === "raise"
            ? "employer"
            : data.packetMode === "mitigation"
              ? "attorney"
              : "general-review",
        exportType: "packet-addendum",
        tone: recordContext.preferredTone,
      })
    : null;

  const proofSummaryPayload: SupportPacketPdfProofSummary = {
    summary: proofSummary.summary,
    highlights: proofSummary.highlights,
    highlightExplanations: proofSummary.highlightExplanations,
    metadataLabel: proofEngine.metadata.label,
  };

  const addendumPayload: SupportPacketPdfAddendum | null = recordContextAddendum
    ? {
        label: recordContextAddendum.label,
        sections: recordContextAddendum.sections.map((section) => ({
          heading: section.heading,
          body: section.body,
        })),
      }
    : null;

  return {
    data,
    proofSummary: proofSummaryPayload,
    recordContextAddendum: addendumPayload,
  };
}

export default function SupportPacketPreviewPage() {
  const [data, setData] = useState<SupportPacketData>(buildSupportPacketDemoData());
  const [loaded, setLoaded] = useState(false);
  const [autoFocusExport, setAutoFocusExport] = useState(false);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [exportUnlocked, setExportUnlocked] = useState(false);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = loadSupportPacketData();
      const params = new URLSearchParams(window.location.search);
      setData(hasSupportPacketContent(saved) ? saved : buildSupportPacketDemoData());
      setAutoFocusExport(params.get("built") === "true" || params.get("export") === "unlocked");
      recordFMEventBreadcrumb("packet_previewed");
    } catch {
      setData(buildSupportPacketDemoData());
      setLoadWarning("Preview opened in demo mode because saved packet data could not be loaded on this device.");
    } finally {
      setLoaded(true);
    }

    void fetchUserAccess()
      .then(({ plan, exportUnlocked: unlocked }) => {
        setPlanStatus(plan);
        setExportUnlocked(unlocked);
      })
      .catch(() => {
        setPlanStatus(getCachedUserPlan());
        setExportUnlocked(false);
      });
  }, []);

  // FREE LAUNCH: export is never gated. Plan signals kept for telemetry only.
  const canExportPdf = true;

  async function handleGeneratePdf() {
    setPdfError(null);

    try {
      const token = await getSessionAccessToken();
      const response = await fetch("/api/support-packet/pdf", {
        body: JSON.stringify(buildPdfRequest(data)),
        headers: {
          ...(token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {}),
          "Content-Type": "application/json",
        },
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Unable to generate the PDF.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = getSupportPacketPdfFilename(data);
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      recordFMEventBreadcrumb("packet_exported", "pdf");
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : "Unable to generate the PDF.");
      throw error;
    }
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
              Support Packet Preview
            </p>
            <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">
              Everything you built is here. Export it whenever you are ready.
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/70">
              {canExportPdf
                ? "Full packet unlock active. PDF download and export are ready now."
                : `${FM_PACKET_BUILDER_OFFER.previewNote} ${FM_PACKET_BUILDER_OFFER.checkoutDescription}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
              href="/support-packet"
            >
              Back to hub
            </Link>
            <Link
              className="rounded-2xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black"
              href="/support-packet/intake"
            >
              Edit packet
            </Link>
          </div>
        </div>

        {loadWarning ? (
          <section className="rounded-3xl border border-[#f5c451]/25 bg-[#1b1404] p-5 text-sm leading-6 text-[#f5c451]">
            {loadWarning}
          </section>
        ) : null}

        {pdfError ? (
          <section className="rounded-3xl border border-red-500/25 bg-red-950/40 p-5 text-sm leading-6 text-red-100">
            {pdfError}
          </section>
        ) : null}

        {loaded ? (
          <>
            <SupportPacketCompletenessMeter data={data} />
            <SupportPacketPdfShell
              autoFocusExport={autoFocusExport}
              exportUnlocked={exportUnlocked}
              planStatus={planStatus}
              printStyle={data.printStyle}
              onGeneratePdf={handleGeneratePdf}
              updatedAt={data.updatedAt}
            >
              <SupportPacketPreview data={data} />
            </SupportPacketPdfShell>
          </>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
            Loading support packet preview...
          </div>
        )}
      </div>
    </main>
  );
}
