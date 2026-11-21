"use client";

import type { Referral } from "../../types/fmkb-referral";

type ReferralCardProps = {
  referral: Referral | null;
  onGenerate: () => void;
  onSimulateReferral: () => void;
};

export default function ReferralCard({
  referral,
  onGenerate,
  onSimulateReferral,
}: ReferralCardProps) {
  const handleCopy = async () => {
    if (!referral?.code) {
      return;
    }

    await navigator.clipboard.writeText(referral.code);
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
      <p className="text-sm uppercase tracking-[0.2em] text-white/50">
        Referral Loop
      </p>
      <h2 className="mt-3 text-2xl font-bold text-white">Invite 5 people</h2>
      <p className="mt-3 text-sm text-white/60">
        Free users unlock print discounts. At 5 referrals, upgrade discounts open.
      </p>

      {referral ? (
        <>
          <div className="mt-6 rounded-2xl border border-[#00ff41]/20 bg-black px-4 py-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#00ff41]">
              Referral code
            </p>
            <p className="mt-2 text-xl font-semibold text-white">{referral.code}</p>
          </div>

          <p className="mt-4 text-sm text-white/70">
            {referral.referralsCount} / 5 referrals
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className="rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-semibold text-black"
              onClick={handleCopy}
              type="button"
            >
              Copy code
            </button>
            <button
              className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
              onClick={onSimulateReferral}
              type="button"
            >
              Simulate referral
            </button>
          </div>

          <div className="mt-5 space-y-2 text-sm text-white/70">
            <p>
              Print discount: {referral.rewards.printDiscount ? "Unlocked" : "Locked"}
            </p>
            <p>
              Pro discount: {referral.rewards.proDiscount ? "Unlocked" : "Locked"}
            </p>
            <p>
              Free month: {referral.rewards.freeMonth ? "Unlocked" : "Locked"}
            </p>
          </div>
        </>
      ) : (
        <button
          className="mt-6 rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-semibold text-black"
          onClick={onGenerate}
          type="button"
        >
          Generate referral code
        </button>
      )}
    </section>
  );
}
