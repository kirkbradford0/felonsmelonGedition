"use client";

import type { FMPlanFeature } from "../../lib/fm-plan-features";
import { getFMFeatureCopy } from "../../lib/fm-plan-features";

type PlanFeatureCalloutProps = {
  feature: FMPlanFeature;
  compact?: boolean;
  eyebrow?: string;
};

export default function PlanFeatureCallout({
  feature,
  compact = false,
  eyebrow = "Paid unlock",
}: PlanFeatureCalloutProps) {
  const copy = getFMFeatureCopy(feature);

  return (
    <div
      className={`rounded-2xl border border-[#00ff41]/20 bg-[#fff4eb] text-[#8a6f24] ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em]">{eyebrow}</p>
      <p className="mt-2 text-sm font-semibold">{copy.label}</p>
      <p className="mt-2 text-sm leading-6">{copy.shortUpsell}</p>
    </div>
  );
}
