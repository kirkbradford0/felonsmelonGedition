import Link from "next/link";
import { getSupportPacketCompleteness } from "../../lib/support-packet-completeness";
import type { SupportPacketData } from "../../types/support-packet";

export default function SupportPacketCompletenessMeter({
  data,
}: {
  data: SupportPacketData;
}) {
  const completeness = getSupportPacketCompleteness(data);
  const firstMissing = completeness.missing[0];

  return (
    <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
            Packet completeness
          </p>
          <h2 className="mt-3 text-2xl font-black text-white">
            {completeness.ready ? "Ready to Export" : `Missing ${completeness.missing.length}`}
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/65">
            This checks the core sections needed before the packet leaves FM.
          </p>
        </div>
        {firstMissing ? (
          <Link
            className="rounded-2xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black"
            href={firstMissing.fixHref}
          >
            Fix missing items
          </Link>
        ) : null}
      </div>
      <div className="mt-5 grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {completeness.items.map((item) => (
          <Link
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
              item.complete
                ? "border-[#00ff41]/25 bg-[#00ff41]/10 text-[#00ff41]"
                : "border-white/10 bg-black/35 text-white/60"
            }`}
            href={item.fixHref}
            key={item.id}
          >
            {item.complete ? "Ready" : "Missing"}: {item.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

