"use client";

import PartnersShareCard from "../../../components/partners/PartnersShareCard";
import PartnersSectionCard from "../../../components/partners/PartnersSectionCard";
import {
  buildRecoveryRelationshipsModule,
  loadPartnersData,
  savePartnersData,
} from "../../../lib/partners-storage";
import type { PartnersData, RecoveryRelationshipTrack } from "../../../types/partners";
import Link from "next/link";
import { useEffect, useState } from "react";

const TRACKS: Array<{ value: RecoveryRelationshipTrack; label: string; description: string }> = [
  {
    value: "relationship",
    label: "In a Relationship",
    description: "Trust rebuilding, pacing intimacy, conflict triggers, and support that actually helps.",
  },
  {
    value: "single",
    label: "Single",
    description: "Sober dating, sex as a trigger, loneliness, pacing, and healthy boundaries.",
  },
];

export default function RecoveryRelationshipsPage() {
  const [data, setData] = useState<PartnersData | null>(null);

  useEffect(() => {
    setData(loadPartnersData());
  }, []);

  if (!data) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-[#111111] p-6">
          Loading recovery and relationships module...
        </div>
      </main>
    );
  }

  const module = data.recoveryRelationships;

  const updateField = (key: keyof typeof module, value: string) => {
    const nextData = {
      ...data,
      recoveryRelationships: {
        ...module,
        [key]: value,
      },
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  const completeModule = () => {
    const nextModule = buildRecoveryRelationshipsModule({
      track: module.track,
      whereIAmRightNow: module.whereIAmRightNow,
      riskySituations: module.riskySituations,
      healthyConnection: module.healthyConnection,
      protectiveBoundaries: module.protectiveBoundaries,
      whatIWantRightNow: module.whatIWantRightNow,
    });
    const nextData = {
      ...data,
      recoveryRelationships: nextModule,
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <PartnersSectionCard
          description="Recovery changes intimacy, trust, pacing, sex, and vulnerability. This module helps you name what is healthy for you now."
          title="Recovery and Relationships"
        >
          <div className="grid gap-4 md:grid-cols-2">
            {TRACKS.map((track) => {
              const selected = module.track === track.value;
              return (
                <button
                  key={track.value}
                  className={`rounded-3xl border p-5 text-left transition ${
                    selected
                      ? "border-[#00ff41] bg-[#181c22] text-white"
                      : "border-white/10 bg-black/40 text-white/75"
                  }`}
                  onClick={() => updateField("track", track.value)}
                  type="button"
                >
                  <p className="text-sm font-semibold">{track.label}</p>
                  <p className="mt-2 text-sm leading-6 text-white/60">{track.description}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-4">
            {[
              ["whereIAmRightNow", "Where I am right now"],
              ["riskySituations", "What situations are risky for me"],
              ["healthyConnection", "What kind of connection is healthy for me"],
              ["protectiveBoundaries", "What boundaries protect me"],
              ["whatIWantRightNow", "What I want from love or intimacy right now"],
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className="text-sm font-semibold text-white">{label}</span>
                <textarea
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => updateField(key as keyof typeof module, event.currentTarget.value)}
                  rows={3}
                  value={module[key as keyof typeof module] as string}
                />
              </label>
            ))}
          </div>
        </PartnersSectionCard>

        <PartnersSectionCard title="Share Summary">
          <PartnersShareCard card={module.shareCard} />
        </PartnersSectionCard>

        <div className="flex flex-wrap gap-4">
          <button
            className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black"
            onClick={completeModule}
            type="button"
          >
            Build Share Summary
          </button>
          <Link
            className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
            href="/partners/dashboard"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
