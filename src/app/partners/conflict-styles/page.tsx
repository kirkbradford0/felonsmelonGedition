"use client";

import PartnersShareCard from "../../../components/partners/PartnersShareCard";
import PartnersSectionCard from "../../../components/partners/PartnersSectionCard";
import {
  buildConflictStylesModule,
  getConflictStyleLabel,
  loadPartnersData,
  savePartnersData,
} from "../../../lib/partners-storage";
import type { ConflictStyle, PartnersData } from "../../../types/partners";
import Link from "next/link";
import { useEffect, useState } from "react";

const STYLES: ConflictStyle[] = [
  "pursuer",
  "withdrawer",
  "fixer",
  "exploder",
  "minimizer",
  "shutdown",
];

export default function ConflictStylesPage() {
  const [data, setData] = useState<PartnersData | null>(null);

  useEffect(() => {
    setData(loadPartnersData());
  }, []);

  if (!data) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-[#111111] p-6">
          Loading conflict styles module...
        </div>
      </main>
    );
  }

  const module = data.conflictStyles;

  const updateField = (key: keyof typeof module, value: string) => {
    const nextData = {
      ...data,
      conflictStyles: {
        ...module,
        [key]: value,
      },
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  const completeModule = () => {
    if (!module.defaultStyle) {
      return;
    }

    const nextModule = buildConflictStylesModule({
      defaultStyle: module.defaultStyle,
      triggers: module.triggers,
      escalatesConflict: module.escalatesConflict,
      helpsCalmDown: module.helpsCalmDown,
      repairLooksLike: module.repairLooksLike,
    });

    const nextData = {
      ...data,
      conflictStyles: nextModule,
    };
    setData(nextData);
    savePartnersData(nextData);
  };

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <PartnersSectionCard
          description="See your fight pattern clearly, understand what corners you, and get honest about what repair should look like."
          title="Conflict Styles and Repair Patterns"
        >
          <div className="grid gap-4 md:grid-cols-2">
            {STYLES.map((style) => {
              const selected = module.defaultStyle === style;
              return (
                <button
                  key={style}
                  className={`rounded-3xl border p-5 text-left transition ${
                    selected
                      ? "border-[#00ff41] bg-[#181c22] text-white"
                      : "border-white/10 bg-black/40 text-white/75"
                  }`}
                  onClick={() => updateField("defaultStyle", style)}
                  type="button"
                >
                  {getConflictStyleLabel(style)}
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-4">
            {[
              ["triggers", "What makes me feel cornered or threatened"],
              ["escalatesConflict", "What makes things worse fast"],
              ["helpsCalmDown", "What helps me calm down and come back"],
              ["repairLooksLike", "What repair looks like with me"],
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
            className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
            disabled={!module.defaultStyle}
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
