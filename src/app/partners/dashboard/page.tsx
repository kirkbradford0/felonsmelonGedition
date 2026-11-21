"use client";

import PartnersModuleCard from "../../../components/partners/PartnersModuleCard";
import PartnersShareCard from "../../../components/partners/PartnersShareCard";
import PartnersSectionCard from "../../../components/partners/PartnersSectionCard";
import {
  getRelationshipStatusLabel,
  loadPartnersData,
} from "../../../lib/partners-storage";
import type { PartnersData } from "../../../types/partners";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function PartnersDashboardPage() {
  const [data, setData] = useState<PartnersData | null>(null);

  useEffect(() => {
    setData(loadPartnersData());
  }, []);

  if (!data) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-5xl rounded-3xl border border-white/10 bg-[#111111] p-6">
          Loading partners dashboard...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="rounded-[2rem] border border-white/10 bg-[#111111] p-8 shadow-2xl shadow-black/40">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
            Partners Dashboard
          </p>
          <h1 className="mt-4 text-4xl font-black text-white">
            {data.userName ? `${data.userName}'s` : "Your"} relationship insight hub
          </h1>
          <p className="mt-3 text-white/65">
            Status: {getRelationshipStatusLabel(data.relationshipStatus)}
            {data.partnerName ? ` • Partner: ${data.partnerName}` : ""}
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-3">
          <PartnersModuleCard
            completed={data.loveLanguages.completed}
            description="Know how care lands, not just how you mean it."
            href="/partners/love-languages"
            shareHref="/partners/love-languages"
            title="Love Languages"
          />
          <PartnersModuleCard
            completed={data.conflictStyles.completed}
            description="See your fight pattern, your triggers, and your repair path."
            href="/partners/conflict-styles"
            shareHref="/partners/conflict-styles"
            title="Conflict Styles and Repair Patterns"
          />
          <PartnersModuleCard
            completed={data.recoveryRelationships.completed}
            description="Relationship and single-user tools for recovery-safe connection."
            href="/partners/recovery-relationships"
            shareHref="/partners/recovery-relationships"
            title="Recovery and Relationships"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <PartnersSectionCard title="Latest Love Languages Share">
            <PartnersShareCard card={data.loveLanguages.shareCard} />
          </PartnersSectionCard>
          <PartnersSectionCard title="Latest Conflict Styles Share">
            <PartnersShareCard card={data.conflictStyles.shareCard} />
          </PartnersSectionCard>
          <PartnersSectionCard title="Latest Recovery Share">
            <PartnersShareCard card={data.recoveryRelationships.shareCard} />
          </PartnersSectionCard>
        </div>

        <div className="flex flex-wrap gap-4">
          <Link
            className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
            href="/partners/setup"
          >
            Edit setup
          </Link>
        </div>
      </div>
    </main>
  );
}
