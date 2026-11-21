"use client";

import type { PartnerShareCard } from "../../types/partners";

type PartnersShareCardProps = {
  card: PartnerShareCard | null;
};

export default function PartnersShareCard({ card }: PartnersShareCardProps) {
  if (!card) {
    return (
      <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5 text-sm text-white/60">
        Complete this module to create a share summary.
      </div>
    );
  }

  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
      <p className="text-sm font-semibold text-white">{card.title}</p>
      <div className="mt-4 space-y-3 text-sm leading-6 text-white/75">
        <p>
          <span className="font-semibold text-white">My result:</span> {card.myResult}
        </p>
        <p>
          <span className="font-semibold text-white">What helps me:</span> {card.whatHelpsMe}
        </p>
        <p>
          <span className="font-semibold text-white">What hurts safety or trust:</span> {card.whatHurtsSafety}
        </p>
        <p>
          <span className="font-semibold text-white">What I want you to know:</span> {card.whatIWantYouToKnow}
        </p>
        <p>
          <span className="font-semibold text-white">What I&apos;m working on:</span> {card.whatImWorkingOn}
        </p>
      </div>
    </div>
  );
}
