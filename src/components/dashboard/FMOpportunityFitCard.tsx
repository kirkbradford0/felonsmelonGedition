export default function FMOpportunityFitCard() {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
            Future fit
          </p>
          <h2 className="mt-2 text-2xl font-black text-white">Opportunity Fit</h2>
        </div>
        <span className="rounded-md border border-white/10 bg-black/35 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
          Not active yet
        </span>
      </div>
      <p className="mt-4 text-sm leading-7 text-white/65">
        As FM grows, this area may help support better-fit second-chance
        opportunities when possible.
      </p>
      <p className="mt-3 text-sm leading-7 text-white/65">
        Felon's Melon aims to identify businesses, employers, and partners who
        are more open to second-chance opportunities. As this system grows, your
        story, proof, and progress may help create better-fit connections when
        possible.
      </p>
    </section>
  );
}
