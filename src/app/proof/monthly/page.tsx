"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import MonthlyProofPacketSheet from "../../../components/fm/MonthlyProofPacketSheet";
import { buildFMMonthlyProofPacket } from "../../../lib/fm-monthly-proof-packet";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../../lib/fmkb-subscription";

function getDefaultMonth() {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

export default function MonthlyProofPage() {
  const [selectedMonth, setSelectedMonth] = useState(getDefaultMonth);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const packet = useMemo(() => buildFMMonthlyProofPacket(selectedMonth), [selectedMonth]);

  useEffect(() => {
    void fetchUserPlan().then(setPlanStatus);
  }, []);

  return (
    <main className="min-h-screen bg-[#f3efe6] px-6 py-12 text-black">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-black/60">
                Proof Center
              </p>
              <h1 className="mt-4 text-3xl font-bold">Monthly Proof Packet</h1>
              <p className="mt-3 text-sm leading-7 text-black/70">
                A month-level report built from tracked actions, milestones, verified events,
                reflections, and narrative highlights. The assembly stays deterministic, with room
                for light AI polish later.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex flex-col gap-2 text-sm text-black/70">
                Selected month
                <input
                  className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-black outline-none ring-0"
                  onChange={(event) => setSelectedMonth(event.target.value || getDefaultMonth())}
                  type="month"
                  value={selectedMonth}
                />
              </label>
              <Link
                className="rounded-2xl border border-black/10 px-4 py-3 text-center text-sm font-semibold text-black transition hover:bg-black hover:text-white"
                href="/certificate"
              >
                View proof variants
              </Link>
            </div>
          </div>
        </section>

        <MonthlyProofPacketSheet packet={packet} planStatus={planStatus} />
      </div>
    </main>
  );
}
