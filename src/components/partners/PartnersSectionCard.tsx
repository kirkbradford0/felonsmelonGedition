import type { ReactNode } from "react";

type PartnersSectionCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export default function PartnersSectionCard({
  title,
  description,
  children,
}: PartnersSectionCardProps) {
  return (
    <section className="rounded-[1.5rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
        {title}
      </p>
      {description ? (
        <p className="mt-3 text-sm leading-6 text-white/60">{description}</p>
      ) : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}
