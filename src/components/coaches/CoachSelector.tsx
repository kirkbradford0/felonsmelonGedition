"use client";

import { useState } from "react";
import {
  ADAPTIVE_COACH_ID,
  NIKOLA_PROFILE,
  SPARKY_PROFILE,
  type CoachMemoryState,
} from "../../lib/coaches/coach-personality-manifest";
import { CoachCard } from "./CoachCard";

export type CoachSelection = "sparky" | "nikola" | typeof ADAPTIVE_COACH_ID;

type CoachSelectorProps = {
  value?: CoachSelection;
  onChange?: (selection: CoachSelection, memory: Partial<CoachMemoryState>) => void;
  showAdvanced?: boolean;
  className?: string;
};

const FLAGSHIP_OPTIONS: Array<{
  id: CoachSelection;
  coach: typeof SPARKY_PROFILE | typeof NIKOLA_PROFILE | null;
  description: string;
  label: string;
}> = [
  {
    id: "sparky",
    coach: SPARKY_PROFILE,
    label: "Sparky: Option Expander",
    description:
      "Sharp, playful, and momentum-first. Best when you're stuck and need options fast.",
  },
  {
    id: "nikola",
    coach: NIKOLA_PROFILE,
    label: "Nikola: Systems Builder",
    description:
      "Structured, strategic, and precise. Best for systems, plans, debugging, and high-leverage moves.",
  },
  {
    id: ADAPTIVE_COACH_ID,
    coach: null,
    label: "Let Felons Melon adapt",
    description:
      "Felons Melon reads the moment and shifts tone when pressure changes.",
  },
];

export function CoachSelector({
  value = ADAPTIVE_COACH_ID,
  onChange,
  showAdvanced = false,
  className = "",
}: CoachSelectorProps) {
  const [selected, setSelected] = useState<CoachSelection>(value);
  const [humorChoice, setHumorChoice] = useState<"unknown" | "sharp" | "gentle" | "no_sass">("unknown");

  function handleSelect(id: CoachSelection) {
    setSelected(id);
    const memory: Partial<CoachMemoryState> = {
      preferredCoachId: id === ADAPTIVE_COACH_ID ? undefined : id,
      humorConsent:
        humorChoice === "no_sass"
          ? "rejected"
          : humorChoice === "sharp"
            ? "allowed"
            : humorChoice === "gentle"
              ? "light_only"
              : "unknown",
    };
    onChange?.(id, memory);
  }

  function handleHumorChoice(choice: typeof humorChoice) {
    setHumorChoice(choice);
    onChange?.(selected, {
      preferredCoachId: selected === ADAPTIVE_COACH_ID ? undefined : selected,
      humorConsent:
        choice === "no_sass"
          ? "rejected"
          : choice === "sharp"
            ? "allowed"
            : choice === "gentle"
              ? "light_only"
              : "unknown",
    });
  }

  return (
    <div className={`grid gap-4 ${className}`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon,#00ff41)]">
          Adaptive Communication Engine
        </p>
        <h3 className="mt-2 text-lg font-black text-white">How should Felons Melon talk to you?</h3>
        <p className="mt-1 text-sm text-slate-400">
          Pick a coach or let the system adapt. No personality quiz required.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-1">
        {FLAGSHIP_OPTIONS.map((option) =>
          option.coach ? (
            <CoachCard
              coach={option.coach}
              description={option.description}
              key={option.id}
              onSelect={() => handleSelect(option.id)}
              selected={selected === option.id}
            />
          ) : (
            <button
              className={`w-full rounded-lg border p-4 text-left transition ${
                selected === ADAPTIVE_COACH_ID
                  ? "border-[var(--fm-melon,#00ff41)] bg-[var(--fm-surface-raised,rgba(0,255,65,0.08))]"
                  : "border-[var(--fm-border)] bg-black/25 hover:border-[var(--fm-border-accent)]"
              }`}
              key={option.id}
              onClick={() => handleSelect(ADAPTIVE_COACH_ID)}
              type="button"
            >
              <p className="font-black text-white">{option.label}</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">{option.description}</p>
            </button>
          ),
        )}
      </div>

      <div className="rounded-lg border border-[var(--fm-border)] bg-black/20 p-4">
        <p className="text-sm font-semibold text-white">Want Sparky sharp, gentle, or no sass today?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["unknown", "Let FM decide"],
              ["sharp", "Sharp / playful"],
              ["gentle", "Gentle only"],
              ["no_sass", "No sass"],
            ] as const
          ).map(([id, label]) => (
            <button
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                humorChoice === id
                  ? "border-[var(--fm-melon)] bg-[var(--fm-melon)]/15 text-[var(--fm-melon)]"
                  : "border-white/15 text-slate-400 hover:border-white/30"
              }`}
              key={id}
              onClick={() => handleHumorChoice(id)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {showAdvanced ? (
        <details className="rounded-lg border border-[var(--fm-border)] bg-black/15 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-300">
            Advanced: internal communication styles (optional)
          </summary>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Felons Melon uses 16 internal communication archetypes to adapt tone — not to type you
            as a fixed personality. These power routing behind the curtain.
          </p>
        </details>
      ) : null}
    </div>
  );
}