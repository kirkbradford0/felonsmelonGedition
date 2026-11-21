import type { ReactNode } from "react";

type SupportPacketSectionCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  id?: string;
  tone?: "dark" | "paper";
};

export default function SupportPacketSectionCard({
  title,
  description,
  children,
  id,
  tone = "dark",
}: SupportPacketSectionCardProps) {
  const cardClass =
    tone === "paper"
      ? "rounded-[1.5rem] border border-black/10 bg-[#faf7f2] p-6 text-black shadow-sm"
      : "rounded-[1.5rem] border border-white/10 bg-[#111111] p-6 text-white shadow-2xl shadow-black/30";
  const titleClass = tone === "paper" ? "text-black" : "text-white";
  const descriptionClass = tone === "paper" ? "text-black/65" : "text-white/60";

  return (
    <section className={cardClass} id={id}>
      <p className={`text-xs font-semibold uppercase tracking-[0.28em] ${titleClass}`}>
        {title}
      </p>
      {description ? (
        <p className={`mt-3 text-sm leading-6 ${descriptionClass}`}>{description}</p>
      ) : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}
