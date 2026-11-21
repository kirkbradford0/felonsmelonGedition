"use client";

import PartnersSectionCard from "../../../components/partners/PartnersSectionCard";
import {
  getDefaultPartnersData,
  getRelationshipStatusLabel,
  loadPartnersData,
  savePartnersData,
} from "../../../lib/partners-storage";
import type { PartnerRelationshipStatus, PartnersData } from "../../../types/partners";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const RELATIONSHIP_OPTIONS: PartnerRelationshipStatus[] = [
  "together-stable",
  "together-strained",
  "rebuilding-trust",
  "separated-contact",
  "single",
];

export default function PartnersSetupPage() {
  const router = useRouter();
  const [data, setData] = useState<PartnersData>(getDefaultPartnersData());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setData(loadPartnersData());
    setLoaded(true);
  }, []);

  const updateData = (next: PartnersData) => {
    setData(next);
    savePartnersData(next);
  };

  if (!loaded) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-[#111111] p-6">
          Loading partners setup...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <PartnersSectionCard
          description="Set the relationship context once so the modules can stay grounded and useful."
          title="Partners Setup"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-white">Your name</span>
              <input
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) =>
                  updateData({ ...data, userName: event.currentTarget.value })
                }
                value={data.userName}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-white">Partner name optional</span>
              <input
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-[#00ff41]"
                onChange={(event) =>
                  updateData({ ...data, partnerName: event.currentTarget.value })
                }
                value={data.partnerName}
              />
            </label>
          </div>
        </PartnersSectionCard>

        <PartnersSectionCard title="Current Status">
          <div className="grid gap-4 md:grid-cols-2">
            {RELATIONSHIP_OPTIONS.map((option) => {
              const selected = data.relationshipStatus === option;
              return (
                <button
                  key={option}
                  className={`rounded-3xl border p-5 text-left transition ${
                    selected
                      ? "border-[#00ff41] bg-[#181c22] text-white"
                      : "border-white/10 bg-black/40 text-white/75"
                  }`}
                  onClick={() => updateData({ ...data, relationshipStatus: option })}
                  type="button"
                >
                  {getRelationshipStatusLabel(option)}
                </button>
              );
            })}
          </div>
        </PartnersSectionCard>

        <PartnersSectionCard title="Sharing Preferences">
          <div className="space-y-4">
            <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/40 p-4">
              <input
                checked={data.sharedModeEnabled}
                className="mt-1 h-4 w-4 accent-[#00ff41]"
                onChange={(event) =>
                  updateData({ ...data, sharedModeEnabled: event.currentTarget.checked })
                }
                type="checkbox"
              />
              <span className="text-sm text-white/75">
                I want the option to create share summaries for a partner.
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/40 p-4">
              <input
                checked={data.allowSingleTrack}
                className="mt-1 h-4 w-4 accent-[#00ff41]"
                onChange={(event) =>
                  updateData({ ...data, allowSingleTrack: event.currentTarget.checked })
                }
                type="checkbox"
              />
              <span className="text-sm text-white/75">
                Keep the single-user track visible inside Recovery and Relationships.
              </span>
            </label>
          </div>
        </PartnersSectionCard>

        <div className="flex flex-wrap gap-4">
          <button
            className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black"
            onClick={() => router.push("/partners/dashboard")}
            type="button"
          >
            Save and Open Dashboard
          </button>
          <button
            className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
            onClick={() => router.push("/partners")}
            type="button"
          >
            Back to Partners
          </button>
        </div>
      </div>
    </main>
  );
}
