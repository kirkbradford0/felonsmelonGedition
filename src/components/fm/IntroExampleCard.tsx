import type { IntroExample } from "../../lib/fm-intro-content";

type IntroExampleCardProps = {
  example: IntroExample;
  variant: "narrative" | "proof";
};

const variantStyles = {
  narrative: {
    root: "border-[#d6a15f]/30 bg-[#120f0a]",
    label: "text-[#f5c16c]",
    badge: "border-[#d6a15f]/25 bg-[#d6a15f]/10 text-[#f5c16c]",
    body: "border-l border-[#d6a15f]/40 pl-4 text-white/80",
  },
  proof: {
    root: "border-[#38bdf8]/35 bg-[#041116]",
    label: "text-[#7dd3fc]",
    badge: "border-[#38bdf8]/25 bg-[#38bdf8]/10 text-[#7dd3fc]",
    body: "text-white/80",
  },
};

export default function IntroExampleCard({
  example,
  variant,
}: IntroExampleCardProps) {
  const styles = variantStyles[variant];

  return (
    <article className={`h-full rounded-lg border p-5 sm:p-6 ${styles.root}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${styles.label}`}>
            {example.label}
          </p>
          <h2 className="mt-3 text-2xl font-black text-white">{example.title}</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
            {example.support}
          </p>
        </div>
        <span className={`shrink-0 rounded-md border px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] ${styles.badge}`}>
          {example.badge}
        </span>
      </div>

      {example.body ? (
        <p className={`mt-6 text-base leading-7 ${styles.body}`}>
          {example.body}
        </p>
      ) : null}

      {example.evidence?.length ? (
        <ul className="mt-6 grid gap-3 text-sm leading-6 text-white/80">
          {example.evidence.map((item) => (
            <li
              key={`${item.cue}-${item.detail}`}
              className="grid gap-1 rounded-lg border border-[#38bdf8]/15 bg-black/35 px-3 py-3 sm:grid-cols-[6rem_1fr] sm:gap-3"
            >
              <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#7dd3fc]">
                {item.cue}
              </span>
              <span>{item.detail}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
