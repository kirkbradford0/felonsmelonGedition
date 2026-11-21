"use client";

import Link from "next/link";
import PlanFeatureCallout from "../../components/fm/PlanFeatureCallout";
import PrintSheet from "../../components/fm/PrintSheet";
import {
  buildFMProofEngineResult,
  canAccessFMProofVariant,
  getFMProofVariantOptions,
} from "../../lib/fm-proof-engine";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../lib/fmkb-subscription";
import { getVerificationRecords, saveSecurityEvent } from "../../lib/fmkb-storage";
import { hydrateDraftsForAuthenticatedUser, loadScopedStorageValue } from "../../lib/fm-user-scope";
import type { VerificationRecord } from "../../types/fmkb-verification";
import type { FMProofOutputType } from "../../types/fm-proof-engine";
import { useEffect, useMemo, useState } from "react";

type StoredState = {
  state: string;
};

export default function CertificatePage() {
  const [verification, setVerification] = useState<VerificationRecord | null>(null);
  const [state, setState] = useState("stuck");
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [selectedVariant, setSelectedVariant] = useState<FMProofOutputType>("compact-summary");
  const proofEngine = useMemo(() => buildFMProofEngineResult(), []);
  const variantOptions = useMemo(() => getFMProofVariantOptions(), []);
  const selectedDocument = proofEngine.outputs[selectedVariant];

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser().then(() => {
      const records = getVerificationRecords();
      const latest = records.at(-1) ?? null;
      setVerification(latest);

      const storedState = JSON.parse(
        loadScopedStorageValue("fm-state") ?? '{"state":"stuck"}',
      ) as StoredState;
      setState(storedState.state ?? "stuck");

      if (latest) {
        saveSecurityEvent({
          id: crypto.randomUUID(),
          eventType: "print",
          sessionId: latest.sessionId,
          createdAt: new Date().toISOString(),
          integrityStatus: latest.integrityStatus,
          reason: "print_view",
        });
      }

      void fetchUserPlan().then(setPlanStatus);
    });
  }, []);

  return (
    <main className="min-h-screen bg-[#f3efe6] px-6 py-12 text-black">
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded-3xl border border-black/10 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-black/60">
            Proof Center
          </p>
          <h1 className="mt-4 text-3xl font-bold">Proof Document Variants</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-black/70">
            Shared evidence base. Different proof document variants. Serious, printable, and chronology-first.
          </p>
          <div className="mt-4">
            <div className="flex flex-wrap gap-3">
              <Link
                className="inline-flex rounded-2xl border border-black/10 px-4 py-3 text-sm font-semibold text-black transition hover:bg-black hover:text-white"
                href="/proof"
              >
                Open proof dashboard
              </Link>
              <Link
                className="inline-flex rounded-2xl border border-black/10 px-4 py-3 text-sm font-semibold text-black transition hover:bg-black hover:text-white"
                href="/proof/monthly"
              >
                Open monthly proof packet
              </Link>
            </div>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {variantOptions.map((option) => {
              const selected = selectedVariant === option.id;
              const locked = !canAccessFMProofVariant(option.id, planStatus);

              return (
                <button
                  key={option.id}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-black bg-black text-white"
                      : "border-black/10 bg-white text-black"
                  } ${locked ? "opacity-60" : ""}`}
                  disabled={locked}
                  onClick={() => setSelectedVariant(option.id)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{option.label}</p>
                  </div>
                  <p className={`mt-2 text-sm leading-6 ${selected ? "text-white/80" : "text-black/65"}`}>
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
          {planStatus !== "pro" ? (
            <div className="mt-4">
              <PlanFeatureCallout feature="multiple-proof-variants" />
            </div>
          ) : null}
        </section>

        <PrintSheet
          currentState={state}
          document={selectedDocument}
          planStatus={planStatus}
          selectedVariant={selectedVariant}
          sourceMetadata={proofEngine.metadata}
          verification={verification}
        />
      </div>
    </main>
  );
}
