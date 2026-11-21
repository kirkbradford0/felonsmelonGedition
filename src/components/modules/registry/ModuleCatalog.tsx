import Link from "next/link";
import type { ModuleDefinition } from "../../../types/modules";
import ProgressBar from "../ui/ProgressBar";

export default function ModuleCatalog({
  modules,
}: {
  modules: ModuleDefinition[];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {modules.map((moduleDefinition) => (
        <article
          className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.22)]"
          key={moduleDefinition.id}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-melon)]">
                Module {String(moduleDefinition.moduleNumber).padStart(2, "0")}
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
                {moduleDefinition.title}
              </h2>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                {moduleDefinition.subtitle}
              </p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-[var(--fm-gold-light)]">
              {moduleDefinition.badgeLabel}
            </span>
          </div>

          <p className="mt-5 text-sm leading-7 text-[var(--fm-muted)]">
            {moduleDefinition.summary}
          </p>

          <div className="mt-5">
            <ProgressBar
              label="Parts"
              max={moduleDefinition.parts.length}
              tone="green"
              value={moduleDefinition.parts.length}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {moduleDefinition.exportTags.map((tag) => (
              <span
                className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[var(--fm-muted)]"
                key={tag}
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
              {moduleDefinition.estimatedMinutes} min
            </p>
            <Link
              className="fm-button-primary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
              href={`/modules/${moduleDefinition.moduleNumber}`}
            >
              Open module
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

