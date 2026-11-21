import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FMFamilyDetectionPreview from "../../../components/dev/FMFamilyDetectionPreview";
import { getActiveFMWorldCharacters } from "../../../lib/fm-world-characters";
import { getSpecialInteractionForCharacterId } from "../../../lib/fm-world-special-interactions";

export const metadata: Metadata = {
  title: "FM World Dev",
  description: "Dev-only inspection for FM world people and private recognition helpers.",
};

export default function FMWorldDevPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const characters = getActiveFMWorldCharacters();

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="rounded-lg border border-[#00ff41]/20 bg-[#0b0d10] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.35)] sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
            Dev inspection
          </p>
          <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                FM world people
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400 sm:text-base">
                Seeded characters, private family recognition, and special Sparky
                interaction modes for testing. This page is not wired into public
                navigation.
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Active characters
              </p>
              <p className="mt-1 text-3xl font-black text-[#e8c96d]">{characters.length}</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          {characters.map((character) => {
            const specialInteraction = getSpecialInteractionForCharacterId(character.id);

            return (
              <article
                key={character.id}
                className="flex min-h-full flex-col rounded-lg border border-white/10 bg-[#0b0d10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.24)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#e8c96d]">
                      {character.role}
                    </p>
                    <h2 className="mt-1 text-2xl font-black text-white">
                      {character.displayName}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-slate-300">
                      {character.shortLabel}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <div className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
                        Trust
                      </p>
                      <p className="mt-1 text-lg font-black text-white">
                        {character.trustLevelDefault}
                      </p>
                    </div>
                    <div className="rounded-md border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-200">
                        Stable
                      </p>
                      <p className="mt-1 text-lg font-black text-white">
                        {character.stabilityScoreDefault}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-4 text-sm leading-6 text-slate-400">
                  <p>{character.bio}</p>
                  <p>{character.backstory}</p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Communication
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {character.communicationStyle}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Special mode
                    </p>
                    <p className="mt-2 text-sm font-semibold text-white">
                      {character.specialInteraction ?? "none"}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Sparky mode: {specialInteraction.mode}
                    </p>
                  </div>
                </div>

                {specialInteraction.banner ? (
                  <div className="mt-4 rounded-lg border border-[#00ff41]/20 bg-[#00ff41]/10 p-3">
                    <p className="text-sm font-bold text-[#fed7aa]">
                      {specialInteraction.banner}
                    </p>
                    {specialInteraction.helperText ? (
                      <p className="mt-2 text-sm leading-6 text-[#e8c96d]">
                        {specialInteraction.helperText}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  {character.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {character.behindTheScenesNote ? (
                  <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-slate-500">
                    {character.behindTheScenesNote}
                  </p>
                ) : null}
              </article>
            );
          })}
        </section>

        <FMFamilyDetectionPreview />
      </div>
    </main>
  );
}
