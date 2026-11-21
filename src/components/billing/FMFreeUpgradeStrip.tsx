"use client";

import UpgradeButton from "../fmkb/UpgradeButton";

export default function FMFreeUpgradeStrip() {
  return (
    <section className="rounded-2xl border border-[#f5c451]/20 bg-[#141008] p-5">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#f5c451]">
        Free lane — essentials only
      </p>
      <h2 className="mt-2 text-xl font-black text-white">
        You have the core reset. FM+ adds the full picture.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">
        Stay free for daily structure, check-ins, and module progress. Start a 14-day FM+ trial when
        you want proof depth, narrative workspace, routing metrics, packet export, and coach memory
        without paying today.
      </p>
      <div className="mt-5">
        <UpgradeButton
          buttonClassName="rounded-xl bg-[#f5c451] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
          checkoutKind="fm_plus"
          label="Start 14-day free trial"
          pendingLabel="Opening trial checkout..."
          requiresTrialConsent
          showHelperText
          helperText="Card saved today. Billing starts only after day 14 if you keep FM+."
        />
      </div>
    </section>
  );
}