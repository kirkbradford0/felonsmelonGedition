"use client";

import {
  FMDocumentSection,
  FMDocumentShell,
  FMDocumentSignatureBlock,
} from "./document";
import SecurityStatusBadge from "../fmkb/SecurityStatusBadge";
import { getIntegrityCopy, getVerificationStatusLabel } from "../../lib/fmkb-verification";
import { getReferral } from "../../lib/fmkb-referrals";
import type { FMGenerationMetadata } from "../../lib/fm-generation-metadata";
import { getStoredAuthUserId } from "../../lib/fm-user-scope";
import type { PlanStatus } from "../../lib/fmkb-subscription";
import type { VerificationRecord } from "../../types/fmkb-verification";
import type { FMProofDocument, FMProofOutputType } from "../../types/fm-proof-engine";

type PrintSheetProps = {
  document: FMProofDocument;
  planStatus: PlanStatus;
  verification: VerificationRecord | null;
  currentState: string;
  selectedVariant: FMProofOutputType;
  sourceMetadata: FMGenerationMetadata;
};

export default function PrintSheet({
  document,
  planStatus,
  verification,
  currentState,
  selectedVariant,
  sourceMetadata,
}: PrintSheetProps) {
  const isPro = planStatus === "pro";
  const referral =
    typeof window === "undefined"
      ? null
      : (() => {
          const userId = getStoredAuthUserId();
          return userId ? getReferral(userId) : null;
        })();
  const printDiscount = Boolean(referral?.rewards.printDiscount);
  const basePrice = 9.95;
  const discountedPrice = printDiscount ? 4.95 : basePrice;
  const locked = document.accessTier === "pro" && !isPro;

  return (
    <div className="relative">
      <div className="relative">
        <FMDocumentShell
          badges={[
            `Variant: ${selectedVariant.replaceAll("-", " ")}`,
            `Tier: ${document.accessTier.toUpperCase()}`,
            `Current state: ${currentState}`,
          ]}
          dateRangeLabel={document.dateRangeLabel}
          eyebrow="Felons Melon Proof Export"
          footerText={
            isPro && verification
              ? `Generated with Felons Melon | Verify at /verify/${verification.code}`
              : "Generated with Felons Melon"
          }
          metadata={sourceMetadata}
          subtitle={document.subtitle}
          title={document.title}
        >
          <div className="mt-8 grid gap-3 text-sm text-black/70 sm:grid-cols-2">
            <p>
              Status:{" "}
              {verification
                ? getVerificationStatusLabel(verification.verificationLevel)
                : "Pending"}
            </p>
            <p>
              Integrity:{" "}
              {verification ? getIntegrityCopy(verification.integrityStatus) : "Pending"}
            </p>
            <p>Verification Code: {verification?.code ?? "Pending"}</p>
            <p>
              Timestamp:{" "}
              {verification ? new Date(verification.createdAt).toLocaleString() : "Pending"}
            </p>
            <p>Proof Print Price: ${discountedPrice.toFixed(2)}</p>
            <p>Variant access: {locked ? "Pro required" : "Ready"}</p>
          </div>

          {verification ? (
            <div className="mt-4">
              <SecurityStatusBadge
                integrityStatus={verification.integrityStatus}
                reason={verification.reason}
              />
            </div>
          ) : null}

          <FMDocumentSection title="Summary" tone="soft">
            <p className="mt-3 text-sm leading-7 text-black/80">{document.summary}</p>
          </FMDocumentSection>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <FMDocumentSection title="Highlights">
              <div className="space-y-3">
                {document.highlightExplanations?.length
                  ? document.highlightExplanations.map((item) => (
                      <div key={item.label} className="border-b border-black/10 pb-3">
                        <p className="text-sm text-black/80">{item.label}</p>
                        <p className="mt-1 text-xs leading-6 text-black/55">
                          Proof usefulness: {item.score}/100. {item.explanation}
                        </p>
                        {item.verificationLabel ? (
                          <p className="mt-1 text-xs uppercase tracking-[0.16em] text-black/45">
                            {item.verificationLabel}
                          </p>
                        ) : null}
                        {item.verificationDetails?.length ? (
                          <p className="mt-1 text-xs leading-6 text-black/45">
                            {item.verificationDetails.slice(0, 3).join(" | ")}
                          </p>
                        ) : null}
                      </div>
                    ))
                  : document.highlights.map((item) => (
                      <p
                        key={item}
                        className="border-b border-black/10 pb-3 text-sm text-black/80"
                      >
                        {item}
                      </p>
                    ))}
              </div>
            </FMDocumentSection>
            <FMDocumentSection title="Emphasis">
              <div className="space-y-3">
                {document.emphasis.map((item) => (
                  <p key={item} className="border-b border-black/10 pb-3 text-sm text-black/80">
                    {item}
                  </p>
                ))}
              </div>
            </FMDocumentSection>
          </div>

          <div className="mt-8 space-y-6">
            {document.sections.map((section) => (
              <div key={section.heading}>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
                  {section.heading}
                </p>
                <p className="mt-3 text-sm leading-7 text-black/80">{section.body}</p>
              </div>
            ))}
          </div>

          <FMDocumentSection title="Chronology">
            <div className="space-y-3">
              {document.chronology.map((entry) => (
                <div
                  key={`${entry.id}-${entry.date}`}
                  className="flex items-center justify-between border-b border-black/10 pb-3 text-sm"
                >
                  <span>{entry.date}</span>
                  <span className="max-w-[70%] text-right text-black/80">{entry.label}</span>
                </div>
              ))}
            </div>
          </FMDocumentSection>

          {printDiscount ? (
            <p className="mt-3 text-sm text-black/70">Referral discount applied</p>
          ) : null}

          <div className={`mt-12 ${isPro ? "opacity-100" : "opacity-40 blur-[1px]"}`}>
            <FMDocumentSignatureBlock
              primaryHint="Signature"
              primaryLabel="Attestation"
              secondaryHint="Date"
              secondaryLabel="Signed On"
            />
          </div>

        </FMDocumentShell>
      </div>
    </div>
  );
}
