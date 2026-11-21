"use client";

import { useState } from "react";
import FMTrialConsentModal from "../billing/FMTrialConsentModal";
import { FM_PACKET_BUILDER_OFFER } from "../../features/billing/packet-builder-offer";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";
import { loadScopedStorageValue } from "../../lib/fm-user-scope";
import { getSessionAccessToken } from "../../lib/supabase";

type UpgradeButtonProps = {
  label?: string;
  buttonClassName?: string;
  containerClassName?: string;
  pendingLabel?: string;
  showHelperText?: boolean;
  helperText?: string;
  checkoutKind?: "fm_plus" | "sponsor" | "org_pilot" | "pro" | "export" | "mail_letter";
  proofIncompleteMessage?: string;
  requiresProofCompletion?: boolean;
  requiresTrialConsent?: boolean;
  trialPriceLabel?: string;
};

export default function UpgradeButton({
  label = `${FM_PACKET_BUILDER_OFFER.shortCta} - ${FM_PACKET_BUILDER_OFFER.priceLabel}`,
  buttonClassName = "rounded-xl bg-white px-5 py-3 font-semibold text-black",
  containerClassName = "",
  pendingLabel = "Opening checkout...",
  showHelperText = false,
  helperText = FM_PACKET_BUILDER_OFFER.checkoutDescription,
  checkoutKind = "fm_plus",
  proofIncompleteMessage = "Finish the free proof flow first, then unlock the full packet when it needs to travel.",
  requiresProofCompletion = false,
  requiresTrialConsent = false,
  trialPriceLabel = "$19.99/mo",
}: UpgradeButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [canDeveloperUnlock, setCanDeveloperUnlock] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);

  const hasFreeProof = Boolean(loadScopedStorageValue("fm-intake"));

  const startCheckout = async () => {
    if (requiresProofCompletion && !hasFreeProof) {
      setError(proofIncompleteMessage);
      setDetail("Felon's Melon keeps payment behind a real free proof pass when that signal is available.");
      return;
    }

    setLoading(true);
    setError(null);
    setDetail(null);
    recordFMEventBreadcrumb("checkout_started", checkoutKind);

    try {
      const token = await getSessionAccessToken();
      const response = await fetch("/api/stripe/checkout", {
        body: JSON.stringify({ kind: checkoutKind }),
        headers: {
          ...(token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {}),
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          detail?: string;
          canDeveloperUnlock?: boolean;
          requiresSignIn?: boolean;
          trialAlreadyUsed?: boolean;
        } | null;
        setDetail(data?.detail ?? null);
        setCanDeveloperUnlock(Boolean(data?.canDeveloperUnlock));
        if (data?.requiresSignIn) {
          const next =
            checkoutKind === "export" ? "/support-packet/preview" : "/pricing";
          // Login first (existing accounts); signup still one click away from login page.
          window.location.href = `/login?next=${encodeURIComponent(next)}`;
          return;
        }
        if ((data as { alreadyActive?: boolean } | null)?.alreadyActive) {
          window.location.href = "/dashboard?billing=already-active";
          return;
        }
        if (data?.trialAlreadyUsed) {
          setDetail(data.detail ?? null);
        }
        throw new Error(data?.error ?? "Unable to start checkout.");
      }

      const data = (await response.json()) as { url?: string };

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      throw new Error("Missing checkout URL.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to start checkout.");
      setLoading(false);
    }
  };

  const handleUpgrade = () => {
    if (requiresTrialConsent && checkoutKind === "fm_plus") {
      setConsentOpen(true);
      return;
    }

    void startCheckout();
  };

  const handleDeveloperUnlock = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/stripe/dev-unlock", {
        method: "POST",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Unable to enable local FM+ access.");
      }

      window.location.href =
        checkoutKind === "export"
          ? "/support-packet/preview?export=unlocked&dev=true"
          : "/coaches/sparky?success=true&dev=true";
    } catch (issue) {
      setError(
        issue instanceof Error ? issue.message : "Unable to enable local FM+ access.",
      );
      setLoading(false);
    }
  };

  return (
    <div className={containerClassName}>
      <FMTrialConsentModal
        error={error}
        loading={loading}
        onCancel={() => {
          setConsentOpen(false);
          setError(null);
        }}
        onConfirm={() => {
          setConsentOpen(false);
          void startCheckout();
        }}
        open={consentOpen}
        priceLabel={trialPriceLabel}
      />
      <button
        className={buttonClassName}
        disabled={loading}
        onClick={handleUpgrade}
        type="button"
      >
        {loading ? pendingLabel : label}
      </button>
      {showHelperText ? <p className="mt-2 text-sm text-white/70">{helperText}</p> : null}
      {error ? <p className="mt-2 text-sm text-red-300">{error}</p> : null}
      {detail ? <p className="mt-2 text-sm text-white/55">{detail}</p> : null}
      {canDeveloperUnlock ? (
        <button
          className="mt-3 rounded border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
          onClick={handleDeveloperUnlock}
          type="button"
        >
          Unlock locally for testing
        </button>
      ) : null}
    </div>
  );
}
