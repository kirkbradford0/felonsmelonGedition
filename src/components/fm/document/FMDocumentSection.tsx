import type { ReactNode } from "react";

type FMDocumentSectionProps = {
  title: string;
  children: ReactNode;
  tone?: "default" | "soft";
  className?: string;
};

export default function FMDocumentSection({
  title,
  children,
  tone = "default",
  className = "",
}: FMDocumentSectionProps) {
  const wrapperClass =
    tone === "soft"
      ? "rounded-[1.25rem] border border-black/10 bg-black/[0.03] p-5"
      : "";

  return (
    <section className={className}>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
        {title}
      </p>
      <div className={`mt-4 ${wrapperClass}`}>{children}</div>
    </section>
  );
}
