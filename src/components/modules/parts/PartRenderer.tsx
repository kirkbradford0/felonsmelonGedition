"use client";

import type { ModuleInteraction, ModuleJsonValue } from "../../../types/modules";

type ComparisonResponse = {
  choiceId: string;
  note: string;
};

type BranchResponse = {
  branchId: string;
  note: string;
};

function isStringArray(value: ModuleJsonValue | null): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function isRecord(value: ModuleJsonValue | null): value is { [key: string]: ModuleJsonValue } {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getStringValue(value: ModuleJsonValue | null) {
  return typeof value === "string" ? value : "";
}

function getNumberValue(value: ModuleJsonValue | null) {
  return typeof value === "number" ? value : 0;
}

function getComparisonValue(value: ModuleJsonValue | null): ComparisonResponse {
  if (isRecord(value) && typeof value.choiceId === "string") {
    return {
      choiceId: value.choiceId,
      note: typeof value.note === "string" ? value.note : "",
    };
  }

  return { choiceId: "", note: "" };
}

function getBranchValue(value: ModuleJsonValue | null): BranchResponse {
  if (isRecord(value) && typeof value.branchId === "string") {
    return {
      branchId: value.branchId,
      note: typeof value.note === "string" ? value.note : "",
    };
  }

  return { branchId: "", note: "" };
}

function getStructuredValue(value: ModuleJsonValue | null) {
  return isRecord(value) ? value : {};
}

function moveItem(items: string[], fromIndex: number, toIndex: number) {
  const next = [...items];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

export default function PartRenderer({
  interaction,
  value,
  onChange,
  disabled = false,
}: {
  interaction: ModuleInteraction;
  value: ModuleJsonValue | null;
  onChange: (value: ModuleJsonValue) => void;
  disabled?: boolean;
}) {
  if (interaction.type === "textarea") {
    return (
      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
          {interaction.label}
        </span>
        <textarea
          className="fm-input min-h-32 w-full rounded-2xl px-4 py-4 text-sm leading-7"
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={interaction.placeholder}
          value={getStringValue(value)}
        />
        <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
      </label>
    );
  }

  if (interaction.type === "card-selection") {
    return (
      <div className="space-y-3">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {interaction.options.map((option) => {
            const selected = getStringValue(value) === option.id;

            return (
              <button
                aria-pressed={selected}
                className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--fm-melon)] ${
                  selected
                    ? "border-[var(--fm-melon)] bg-[rgba(0,255,65,0.08)]"
                    : "border-white/10 bg-black/30 hover:border-white/20 hover:bg-black/45"
                }`}
                disabled={disabled}
                key={option.id}
                onClick={() => onChange(option.id)}
                type="button"
              >
                <p className="text-sm font-semibold text-[var(--fm-cream)]">{option.label}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                  {option.description}
                </p>
                {option.sparkyNote ? (
                  <p className="mt-3 text-xs leading-6 text-[var(--fm-gold-light)]">
                    {option.sparkyNote}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (interaction.type === "multi-select") {
    const current = isStringArray(value) ? value : [];

    const toggle = (optionId: string) => {
      if (current.includes(optionId)) {
        onChange(current.filter((entry) => entry !== optionId));
        return;
      }

      const next = [...current, optionId];

      if (interaction.maxSelected && next.length > interaction.maxSelected) {
        next.shift();
      }

      onChange(next);
    };

    return (
      <div className="space-y-3">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {interaction.options.map((option) => {
            const selected = current.includes(option.id);

            return (
              <button
                aria-pressed={selected}
                className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--fm-melon)] ${
                  selected
                    ? "border-[var(--fm-gold)] bg-[rgba(255,215,0,0.08)]"
                    : "border-white/10 bg-black/30 hover:border-white/20 hover:bg-black/45"
                }`}
                disabled={disabled}
                key={option.id}
                onClick={() => toggle(option.id)}
                type="button"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--fm-cream)]">{option.label}</p>
                    <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                      {option.description}
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-[var(--fm-muted)]">
                    {selected ? "On" : "Off"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {interaction.minSelected ? (
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--fm-muted)]">
            Pick at least {interaction.minSelected}
          </p>
        ) : null}
      </div>
    );
  }

  if (interaction.type === "ranking") {
    const current = isStringArray(value) && value.length ? value : interaction.options.map((option) => option.id);
    const orderedOptions = current
      .map((id) => interaction.options.find((option) => option.id === id))
      .filter((option): option is NonNullable<(typeof interaction.options)[number]> => Boolean(option));

    const move = (index: number, direction: -1 | 1) => {
      const target = index + direction;

      if (target < 0 || target >= orderedOptions.length) {
        return;
      }

      onChange(moveItem(current, index, target));
    };

    return (
      <div className="space-y-3">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <ol className="space-y-3">
          {orderedOptions.map((option, index) => (
            <li
              className="rounded-2xl border border-white/10 bg-black/30 p-4"
              key={option.id}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--fm-cream)]">
                    {index + 1}. {option.label}
                  </p>
                  {option.description ? (
                    <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                      {option.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.14em] text-[var(--fm-muted)] disabled:opacity-30"
                    disabled={disabled || index === 0}
                    onClick={() => move(index, -1)}
                    type="button"
                  >
                    Up
                  </button>
                  <button
                    className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.14em] text-[var(--fm-muted)] disabled:opacity-30"
                    disabled={disabled || index === orderedOptions.length - 1}
                    onClick={() => move(index, 1)}
                    type="button"
                  >
                    Down
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (interaction.type === "comparison") {
    const current = getComparisonValue(value);

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {[interaction.left, interaction.right].map((choice) => {
            const selected = current.choiceId === choice.id;

            return (
              <button
                aria-pressed={selected}
                className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--fm-melon)] ${
                  selected
                    ? "border-[var(--fm-melon)] bg-[rgba(0,255,65,0.08)]"
                    : "border-white/10 bg-black/30 hover:border-white/20 hover:bg-black/45"
                }`}
                disabled={disabled}
                key={choice.id}
                onClick={() => onChange({ ...current, choiceId: choice.id })}
                type="button"
              >
                <p className="text-sm font-semibold text-[var(--fm-cream)]">{choice.label}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                  {choice.description}
                </p>
              </button>
            );
          })}
        </div>
        <label className="block space-y-2">
          <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            Short note
          </span>
          <textarea
            className="fm-input min-h-24 w-full rounded-2xl px-4 py-4 text-sm leading-7"
            disabled={disabled}
            onChange={(event) => onChange({ ...current, note: event.currentTarget.value })}
            placeholder="Why did you choose that side?"
            value={current.note}
          />
        </label>
      </div>
    );
  }

  if (interaction.type === "slider") {
    const current = getNumberValue(value);

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.16em] text-[var(--fm-muted)]">
            <span>{interaction.minLabel}</span>
            <span className="font-semibold text-[var(--fm-cream)]">{current}</span>
            <span>{interaction.maxLabel}</span>
          </div>
          <input
            className="mt-4 w-full accent-[var(--fm-melon)]"
            disabled={disabled}
            max={interaction.max}
            min={interaction.min}
            onChange={(event) => onChange(Number(event.currentTarget.value))}
            step={interaction.step ?? 1}
            type="range"
            value={current}
          />
        </div>
      </div>
    );
  }

  if (interaction.type === "branching") {
    const current = getBranchValue(value);
    const selectedBranch = interaction.branches.find((branch) => branch.id === current.branchId) ?? null;

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
            {interaction.label}
          </p>
          <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {interaction.branches.map((branch) => {
            const selected = current.branchId === branch.id;

            return (
              <button
                aria-pressed={selected}
                className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--fm-melon)] ${
                  selected
                    ? "border-[var(--fm-gold)] bg-[rgba(255,215,0,0.08)]"
                    : "border-white/10 bg-black/30 hover:border-white/20 hover:bg-black/45"
                }`}
                disabled={disabled}
                key={branch.id}
                onClick={() => onChange({ branchId: branch.id, note: current.note })}
                type="button"
              >
                <p className="text-sm font-semibold text-[var(--fm-cream)]">{branch.label}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                  {branch.description}
                </p>
              </button>
            );
          })}
        </div>
        {selectedBranch ? (
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--fm-gold-light)]">
              Follow-up
            </p>
            <p className="mt-2 text-sm leading-7 text-[var(--fm-cream)]">{selectedBranch.followUp}</p>
            <label className="mt-4 block space-y-2">
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                Why this branch
              </span>
              <textarea
                className="fm-input min-h-24 w-full rounded-2xl px-4 py-4 text-sm leading-7"
                disabled={disabled}
                onChange={(event) =>
                  onChange({
                    branchId: selectedBranch.id,
                    note: event.currentTarget.value,
                  })
                }
                placeholder="One sentence on why this branch fits"
                value={current.note}
              />
            </label>
          </div>
        ) : null}
      </div>
    );
  }

  const structuredValue = getStructuredValue(value);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
          {interaction.label}
        </p>
        <p className="text-xs leading-6 text-[var(--fm-muted)]">{interaction.helper}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {interaction.fields.map((field) => {
          const current = structuredValue[field.key];
          const valueString = typeof current === "string" || typeof current === "number" ? String(current) : "";

          return (
            <label className="block space-y-2" key={field.key}>
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                {field.label}
                {field.required ? " *" : ""}
              </span>
              {field.kind === "textarea" ? (
                <textarea
                  className="fm-input min-h-28 w-full rounded-2xl px-4 py-4 text-sm leading-7"
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      ...structuredValue,
                      [field.key]: event.currentTarget.value,
                    })
                  }
                  placeholder={field.placeholder}
                  value={valueString}
                />
              ) : (
                <input
                  className="fm-input w-full rounded-2xl px-4 py-3 text-sm leading-7"
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      ...structuredValue,
                      [field.key]:
                        field.kind === "number"
                          ? Number(event.currentTarget.value)
                          : event.currentTarget.value,
                    })
                  }
                  placeholder={field.placeholder}
                  type={field.kind}
                  value={valueString}
                />
              )}
              {field.helper ? (
                <p className="text-xs leading-6 text-[var(--fm-muted)]">{field.helper}</p>
              ) : null}
            </label>
          );
        })}
      </div>
    </div>
  );
}

