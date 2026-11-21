"use client";

import type { CoachRuntimeConfig, CoachRuntimeMode } from "../../lib/coaches/config";
import { FMMetaPill } from "../fm/FMProductPrimitives";
import { useCoachRuntimeConfig } from "./useCoachRuntimeConfig";

type CoachRuntimeControlsProps = {
  initialRuntime?: CoachRuntimeConfig;
  onRuntimeChange?: (runtime: CoachRuntimeConfig) => void;
};

const MODES: { mode: CoachRuntimeMode; label: string; body: string }[] = [
  {
    mode: "normal",
    label: "Normal",
    body: "Word reveal, typing bubble, and ready streaming flags.",
  },
  {
    mode: "savings",
    label: "Savings",
    body: "Messages land cleanly with animation and fake typing off.",
  },
  {
    mode: "crisis",
    label: "Crisis",
    body: "Degraded mode, no streaming flag, no delivery polish.",
  },
];

export function CoachRuntimeControls({
  initialRuntime,
  onRuntimeChange,
}: CoachRuntimeControlsProps) {
  const { runtime, loading, error, updateRuntime } = useCoachRuntimeConfig(initialRuntime);

  async function applyMode(mode: CoachRuntimeMode) {
    const nextRuntime = await updateRuntime({}, mode);

    if (nextRuntime) {
      onRuntimeChange?.(nextRuntime);
    }
  }

  async function toggleRuntime(updates: Partial<CoachRuntimeConfig>) {
    const nextRuntime = await updateRuntime(updates);

    if (nextRuntime) {
      onRuntimeChange?.(nextRuntime);
    }
  }

  return (
    <section className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon)]">
            Runtime
          </p>
          <h2 className="mt-1 text-lg font-black text-white">Coach delivery controls</h2>
        </div>
        <FMMetaPill tone={runtime.degraded_mode ? "red" : "green"}>
          {runtime.degraded_mode ? "Degraded" : "Live"}
        </FMMetaPill>
      </div>

      <div className="mt-4 grid gap-2">
        {MODES.map((mode) => (
          <button
            className="rounded-md border border-[var(--fm-border)] bg-black/20 p-3 text-left transition hover:border-[var(--fm-border-accent)] disabled:opacity-60"
            disabled={loading}
            key={mode.mode}
            onClick={() => void applyMode(mode.mode)}
            type="button"
          >
            <p className="text-sm font-black text-white">{mode.label}</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">{mode.body}</p>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3 border-t border-[var(--fm-border)] pt-4">
        <label className="flex items-center justify-between gap-3 text-sm text-slate-300">
          <span>Word animation</span>
          <input
            checked={runtime.animations_enabled}
            className="h-4 w-4 accent-[var(--fm-melon)]"
            disabled={loading}
            onChange={(event) =>
              void toggleRuntime({ animations_enabled: event.currentTarget.checked })
            }
            type="checkbox"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm text-slate-300">
          <span>Typing bubble</span>
          <input
            checked={runtime.typing_effect_enabled}
            className="h-4 w-4 accent-[var(--fm-melon)]"
            disabled={loading}
            onChange={(event) =>
              void toggleRuntime({ typing_effect_enabled: event.currentTarget.checked })
            }
            type="checkbox"
          />
        </label>
        <label className="block text-sm text-slate-300">
          <span className="flex items-center justify-between gap-3">
            <span>Word delay</span>
            <span className="font-mono text-xs text-slate-500">
              {runtime.message_word_delay_ms}ms
            </span>
          </span>
          <input
            className="mt-2 w-full accent-[var(--fm-melon)]"
            disabled={loading}
            max={400}
            min={0}
            onChange={(event) =>
              void toggleRuntime({ message_word_delay_ms: Number(event.currentTarget.value) })
            }
            step={25}
            type="range"
            value={runtime.message_word_delay_ms}
          />
        </label>
      </div>

      {error ? <p className="mt-3 text-xs text-[var(--fm-red)]">{error}</p> : null}
    </section>
  );
}
