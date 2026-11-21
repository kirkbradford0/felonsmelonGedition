"use client";

import {
  SHARED_DOMAIN_LABELS,
  SHARED_DOMAINS,
  SUPPORT_PERMISSION_HELP,
  SUPPORT_PERMISSION_LABELS,
} from "../../lib/support-circle/support-circle-state";
import type {
  ConsentGrantDraft,
  ConsentGrantValidation,
  SharedDomain,
} from "../../lib/support-circle/support-circle-types";

type PermissionKey = keyof Omit<ConsentGrantDraft, "domains">;

type ConsentSettingsPanelProps = {
  draft: ConsentGrantDraft;
  errors: ConsentGrantValidation;
  onChange: (draft: ConsentGrantDraft) => void;
  onBack: () => void;
  onReview: () => void;
};

const PERMISSION_KEYS: PermissionKey[] = [
  "canReceiveWeeklySummary",
  "canSeeCriticals",
  "canSeeProofFeed",
  "canSeeGoals",
  "canSeeDriftSignals",
  "canSeeMessages",
];

export default function ConsentSettingsPanel({
  draft,
  errors,
  onChange,
  onBack,
  onReview,
}: ConsentSettingsPanelProps) {
  function toggleDomain(domain: SharedDomain): void {
    onChange({
      ...draft,
      domains: draft.domains.includes(domain)
        ? draft.domains.filter((item) => item !== domain)
        : [...draft.domains, domain],
    });
  }

  function togglePermission(permission: PermissionKey): void {
    onChange({
      ...draft,
      [permission]: !draft[permission],
    });
  }

  return (
    <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
          Step 2
        </p>
        <h2 className="mt-2 text-xl font-black text-white">Choose access</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Domains control the life areas this person can see. Legal and drift
          signals stay off unless you select them.
        </p>
      </div>

      <div className="mt-6">
        <p className="text-sm font-bold text-white">Domains</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {SHARED_DOMAINS.map((domain) => {
            const isLegal = domain === "legal";

            return (
              <label
                className={`flex items-start gap-3 rounded-lg border px-3 py-3 text-sm font-semibold ${
                  draft.domains.includes(domain)
                    ? "border-[#00ff41]/40 bg-[#00ff41]/10 text-white"
                    : "border-white/10 bg-black/25 text-slate-200"
                }`}
                key={domain}
              >
                <input
                  checked={draft.domains.includes(domain)}
                  className="mt-0.5 h-4 w-4 accent-[#00ff41]"
                  onChange={() => toggleDomain(domain)}
                  type="checkbox"
                />
                <span>
                  <span className="block">{SHARED_DOMAIN_LABELS[domain]}</span>
                  {isLegal ? (
                    <span className="mt-1 block text-xs font-medium text-slate-500">
                      Explicit opt-in only.
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
        {errors.domains ? (
          <p className="mt-2 text-xs font-semibold text-red-200">{errors.domains}</p>
        ) : null}
      </div>

      <div className="mt-6">
        <p className="text-sm font-bold text-white">What they can see</p>
        <div className="mt-3 grid gap-2">
          {PERMISSION_KEYS.map((permission) => (
            <label
              className={`flex items-start gap-3 rounded-lg border px-3 py-3 ${
                draft[permission]
                  ? "border-[#00ff41]/40 bg-[#00ff41]/10"
                  : "border-white/10 bg-black/25"
              }`}
              key={permission}
            >
              <input
                checked={draft[permission]}
                className="mt-1 h-4 w-4 accent-[#00ff41]"
                onChange={() => togglePermission(permission)}
                type="checkbox"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-100">
                  {SUPPORT_PERMISSION_LABELS[permission]}
                </span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {SUPPORT_PERMISSION_HELP[permission]}
                </span>
              </span>
            </label>
          ))}
        </div>
        {errors.permissions ? (
          <p className="mt-2 text-xs font-semibold text-red-200">
            {errors.permissions}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          className="rounded-lg border border-white/10 px-4 py-3 text-sm font-bold text-slate-200 transition hover:border-white/25 hover:bg-white/[0.03] focus:outline-none focus:ring-2 focus:ring-white/30"
          onClick={onBack}
          type="button"
        >
          Back
        </button>
        <button
          className="rounded-lg bg-[#00ff41] px-4 py-3 text-sm font-black text-black transition hover:bg-[#00e63a] focus:outline-none focus:ring-2 focus:ring-[#e8c96d] focus:ring-offset-2 focus:ring-offset-black sm:flex-1"
          onClick={onReview}
          type="button"
        >
          Review access summary
        </button>
      </div>
    </section>
  );
}
