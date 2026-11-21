"use client";

import { FM_TRIAL_DAYS, formatTrialChargeDate, getTrialConsentBullets } from "../../lib/fm-trial";

type FMTrialConsentModalProps = {
  open: boolean;
  loading?: boolean;
  error?: string | null;
  priceLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function FMTrialConsentModal({
  open,
  loading = false,
  error = null,
  priceLabel = "$19.99/mo",
  onCancel,
  onConfirm,
}: FMTrialConsentModalProps) {
  if (!open) {
    return null;
  }

  const chargeDate = formatTrialChargeDate(
    new Date(Date.now() + FM_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6">
      <button
        aria-label="Close trial consent"
        className="absolute inset-0 bg-black/75"
        onClick={onCancel}
        type="button"
      />
      <section className="relative w-full max-w-lg rounded-2xl border border-[#00ff41]/25 bg-[#0b120d] p-6 shadow-2xl shadow-black/50 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#00ff41]">
          Before you start
        </p>
        <h2 className="mt-3 text-2xl font-black text-white">
          14 days free. No charge today.
        </h2>
        <p className="mt-3 text-sm leading-7 text-white/70">
          You are starting an FM+ trial. Stripe saves your card now so access stays smooth, but
          billing does not start until <span className="text-white">{chargeDate}</span> unless you
          cancel first.
        </p>

        <ul className="mt-5 space-y-3">
          {getTrialConsentBullets(priceLabel).map((item) => (
            <li
              className="rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm leading-6 text-white/75"
              key={item}
            >
              {item}
            </li>
          ))}
        </ul>

        <p className="mt-5 text-xs leading-5 text-white/45">
          By continuing, you agree to start the trial and authorize future billing only if you keep
          FM+ after day {FM_TRIAL_DAYS}. Cancel anytime from Settings or Stripe billing.
        </p>

        {error ? (
          <p className="mt-4 rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            className="rounded-xl border border-white/15 px-5 py-4 text-sm font-semibold text-white/80 transition hover:border-white/30 hover:text-white"
            disabled={loading}
            onClick={onCancel}
            type="button"
          >
            Not now
          </button>
          <button
            className="rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.12em] text-black transition hover:bg-[#00e63a] disabled:opacity-50"
            disabled={loading}
            onClick={onConfirm}
            type="button"
          >
            {loading ? "Opening checkout..." : "I understand — start trial"}
          </button>
        </div>
      </section>
    </div>
  );
}