"use client";

import {
  SUPPORT_ROLE_LABELS,
  SUPPORT_ROLES,
} from "../../lib/support-circle/support-circle-state";
import type {
  SupportContactDraft,
  SupportContactValidation,
} from "../../lib/support-circle/support-circle-types";

type InviteContactFormProps = {
  draft: SupportContactDraft;
  errors: SupportContactValidation;
  onChange: (draft: SupportContactDraft) => void;
  onContinue: () => void;
};

export default function InviteContactForm({
  draft,
  errors,
  onChange,
  onContinue,
}: InviteContactFormProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
          Step 1
        </p>
        <h2 className="mt-2 text-xl font-black text-white">Invite someone</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Add one trusted person. Nothing is sent and nothing is shared until you
          confirm access.
        </p>
      </div>

      <div className="mt-5 grid gap-4">
        <label className="block">
          <span className="text-sm font-semibold text-slate-200">Name</span>
          <input
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-3 text-sm text-white outline-none transition focus:border-[#00ff41] focus:ring-2 focus:ring-[#00ff41]/25"
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
            placeholder="Caseworker, sponsor, parent, mentor..."
            type="text"
            value={draft.name}
          />
          {errors.name ? (
            <span className="mt-2 block text-xs font-semibold text-red-200">
              {errors.name}
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-200">Email</span>
          <input
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-3 text-sm text-white outline-none transition focus:border-[#00ff41] focus:ring-2 focus:ring-[#00ff41]/25"
            onChange={(event) => onChange({ ...draft, email: event.target.value })}
            placeholder="name@example.com"
            type="email"
            value={draft.email}
          />
          {errors.email ? (
            <span className="mt-2 block text-xs font-semibold text-red-200">
              {errors.email}
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-200">Relationship</span>
          <select
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-3 text-sm text-white outline-none transition focus:border-[#00ff41] focus:ring-2 focus:ring-[#00ff41]/25"
            onChange={(event) =>
              onChange({
                ...draft,
                role: event.target.value as SupportContactDraft["role"],
              })
            }
            value={draft.role}
          >
            {SUPPORT_ROLES.map((role) => (
              <option key={role} value={role}>
                {SUPPORT_ROLE_LABELS[role]}
              </option>
            ))}
          </select>
          {errors.role ? (
            <span className="mt-2 block text-xs font-semibold text-red-200">
              {errors.role}
            </span>
          ) : null}
        </label>
      </div>

      <button
        className="mt-5 w-full rounded-lg bg-[#00ff41] px-4 py-3 text-sm font-black text-black transition hover:bg-[#00e63a] focus:outline-none focus:ring-2 focus:ring-[#e8c96d] focus:ring-offset-2 focus:ring-offset-black"
        onClick={onContinue}
        type="button"
      >
        Continue to consent
      </button>
    </section>
  );
}
