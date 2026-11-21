"use client";

import {
  SHARED_DOMAIN_LABELS,
  SUPPORT_PERMISSION_LABELS,
  buildConsentSummary,
} from "../../lib/support-circle/support-circle-state";
import type {
  ConsentGrantDraft,
  SupportContactDraft,
} from "../../lib/support-circle/support-circle-types";

type ConsentSummaryBlockProps = {
  contactDraft: SupportContactDraft;
  grantDraft: ConsentGrantDraft;
  onChangeSettings: () => void;
  onConfirm: () => void;
};

export default function ConsentSummaryBlock({
  contactDraft,
  grantDraft,
  onChangeSettings,
  onConfirm,
}: ConsentSummaryBlockProps) {
  const visiblePermissions = Object.entries(SUPPORT_PERMISSION_LABELS)
    .filter(([permission]) => grantDraft[permission as keyof Omit<ConsentGrantDraft, "domains">])
    .map(([, label]) => label);

  return (
    <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
          Step 3
        </p>
        <h2 className="mt-2 text-xl font-black text-white">
          Confirm what you are sharing
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Read this once before access is created. You can revoke it any time.
        </p>
      </div>

      <div className="mt-5 rounded-lg border border-[#00ff41]/20 bg-[#00ff41]/10 p-4">
        <p className="text-sm font-bold text-[#fed7aa]">
          Plain-language consent summary
        </p>
        <p className="mt-2 text-sm leading-6 text-[#e8c96d]">
          {buildConsentSummary(contactDraft, grantDraft)}
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/25 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Domains
          </p>
          <p className="mt-2 text-sm font-bold leading-6 text-white">
            {grantDraft.domains
              .map((domain) => SHARED_DOMAIN_LABELS[domain])
              .join(", ")}
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-black/25 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Visible sections
          </p>
          <p className="mt-2 text-sm font-bold leading-6 text-white">
            {visiblePermissions.join(", ")}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          className="rounded-lg border border-white/10 px-4 py-3 text-sm font-bold text-slate-200 transition hover:border-white/25 hover:bg-white/[0.03] focus:outline-none focus:ring-2 focus:ring-white/30"
          onClick={onChangeSettings}
          type="button"
        >
          Change settings
        </button>
        <button
          className="rounded-lg bg-[#00ff41] px-4 py-3 text-sm font-black text-black transition hover:bg-[#00e63a] focus:outline-none focus:ring-2 focus:ring-[#e8c96d] focus:ring-offset-2 focus:ring-offset-black sm:flex-1"
          onClick={onConfirm}
          type="button"
        >
          Confirm access
        </button>
      </div>
    </section>
  );
}
