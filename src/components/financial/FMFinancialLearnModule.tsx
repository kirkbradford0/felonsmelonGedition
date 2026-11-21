import type { FMFinancialLearningModule } from "../../types/fm-financial";

type FMFinancialLearnModuleProps = {
  module: FMFinancialLearningModule;
};

export default function FMFinancialLearnModule({
  module,
}: FMFinancialLearnModuleProps) {
  return (
    <article className="rounded-lg border border-white/10 bg-black/35 p-4">
      <p className="text-sm font-black text-white">{module.title}</p>
      <p className="mt-2 text-sm leading-6 text-white/65">{module.summary}</p>
      <div className="mt-4 space-y-3 text-sm leading-6 text-white/70">
        {module.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-4 rounded-md border border-[#00ff41]/25 bg-[#111318] p-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e8c96d]">
          Example
        </p>
        <p className="mt-2 text-sm leading-6 text-white/75">{module.example}</p>
      </div>
      <div className="mt-3 rounded-md border border-white/10 bg-black/45 p-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
          Action step
        </p>
        <p className="mt-2 text-sm leading-6 text-white/75">{module.actionStep}</p>
      </div>
    </article>
  );
}
