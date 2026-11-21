"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PlanFeatureCallout from "../../../components/fm/PlanFeatureCallout";
import UpgradeButton from "../../../components/fmkb/UpgradeButton";
import SupportPacketForm from "../../../components/support-packet/SupportPacketForm";
import { FM_PACKET_BUILDER_OFFER } from "../../../features/billing/packet-builder-offer";
import {
  getDefaultSupportPacketData,
  loadSupportPacketData,
} from "../../../lib/support-packet-storage";
import type { SupportPacketData } from "../../../types/support-packet";

export default function SupportPacketIntakePage() {
  const [data, setData] = useState<SupportPacketData>(getDefaultSupportPacketData());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setData(loadSupportPacketData());
    setLoaded(true);
  }, []);

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)] sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 shadow-2xl shadow-black/25 sm:p-8">
          <p className="fm-kicker">Resume + Narrative Builder</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
            Build the packet without a monthly bill.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--fm-muted)]">
            Use the free form to shape proof, resume language, and next-step
            context now. Unlock export and share only when the packet needs to
            leave your phone.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-5 py-3 text-sm font-semibold uppercase"
              href="/support-packet/preview"
            >
              Preview packet
            </Link>
            <UpgradeButton
              buttonClassName="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-5 py-3 text-sm font-semibold uppercase"
              checkoutKind="export"
              label={`${FM_PACKET_BUILDER_OFFER.shortCta} - ${FM_PACKET_BUILDER_OFFER.priceLabel}`}
              requiresProofCompletion
            />
          </div>
          <div className="mt-5 max-w-3xl">
            <PlanFeatureCallout
              eyebrow="One-time unlock"
              feature="premium-packet-builder"
            />
          </div>
        </section>

        <div className="rounded-[24px] border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-5 shadow-2xl shadow-black/20 sm:p-6">
          <p className="text-sm leading-7 text-[var(--fm-muted)]">
            The form below stays free. The unlock is only for the export/share
            version.
          </p>
        </div>

        {loaded ? (
          <SupportPacketForm data={data} onChange={setData} />
        ) : (
          <div className="rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 text-[var(--fm-muted)]">
            Loading support packet intake...
          </div>
        )}
      </div>
    </main>
  );
}
