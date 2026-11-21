"use client";

import type { FormEvent } from "react";
import { useState } from "react";

const supportOptions = [
  "jobs",
  "housing",
  "recovery",
  "technology help",
  "community",
  "entrepreneurship",
  "legal resources",
  "other",
] as const;

const interestOptions = [
  "jobs",
  "housing",
  "recovery",
  "technology help",
  "community",
  "entrepreneurship",
  "legal resources",
] as const;

type SignupForm = {
  firstName: string;
  email: string;
  state: string;
  supportNeed: string;
};

type FoundingNetworkSignupProps = {
  source?: string;
};

const initialForm: SignupForm = {
  firstName: "",
  email: "",
  state: "",
  supportNeed: "jobs",
};

export default function FoundingNetworkSignup({
  source = "homepage",
}: FoundingNetworkSignupProps) {
  const [form, setForm] = useState<SignupForm>(initialForm);
  const [interests, setInterests] = useState<string[]>(["jobs"]);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  function updateField(field: keyof SignupForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function toggleInterest(interest: string) {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");

    const payload = {
      ...form,
      email: form.email.trim().toLowerCase(),
      firstName: form.firstName.trim(),
      state: form.state.trim(),
      interests,
      source,
      communityCompatibility: {
        email: true,
        discordReady: true,
        tags: interests,
      },
      createdAt: new Date().toISOString(),
    };

    window.localStorage.setItem(
      "fm-founding-network-signup",
      JSON.stringify(payload),
    );

    try {
      await fetch("/api/email-capture", {
        body: JSON.stringify({
          email: payload.email,
          source: `founding-network-${source}`,
        }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });
    } catch {
      // Local storage still preserves the full onboarding shape for future sync.
    }

    setStatus("saved");
  }

  if (status === "saved") {
    return (
      <div className="rounded-lg border border-[var(--fm-border-accent)] bg-[rgba(0,255,65,0.08)] p-6 shadow-[0_20px_70px_rgba(0,0,0,0.28)] sm:p-8">
        <p className="fm-kicker">Founding network</p>
        <h3 className="mt-4 text-2xl font-semibold leading-tight text-[var(--fm-cream)]">
          You&rsquo;re officially part of the FelonsMelon network. More tools and
          systems are coming.
        </h3>
        <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">
          Your signup is tagged by support need and interests so the community
          layer can grow without losing the practical signal.
        </p>
      </div>
    );
  }

  return (
    <form
      className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.26)] sm:p-6"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-[var(--fm-cream)]">
            First name
          </span>
          <input
            autoComplete="given-name"
            className="fm-input mt-2 w-full rounded px-4 py-3 text-sm"
            onChange={(event) => updateField("firstName", event.currentTarget.value)}
            required
            type="text"
            value={form.firstName}
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-[var(--fm-cream)]">
            Email
          </span>
          <input
            autoComplete="email"
            className="fm-input mt-2 w-full rounded px-4 py-3 text-sm"
            onChange={(event) => updateField("email", event.currentTarget.value)}
            required
            type="email"
            value={form.email}
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-[var(--fm-cream)]">
            Optional state
          </span>
          <input
            autoComplete="address-level1"
            className="fm-input mt-2 w-full rounded px-4 py-3 text-sm uppercase"
            maxLength={32}
            onChange={(event) => updateField("state", event.currentTarget.value)}
            type="text"
            value={form.state}
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-[var(--fm-cream)]">
            What support would help most?
          </span>
          <select
            className="fm-input mt-2 w-full rounded px-4 py-3 text-sm"
            onChange={(event) => updateField("supportNeed", event.currentTarget.value)}
            required
            value={form.supportNeed}
          >
            {supportOptions.map((option) => (
              <option className="bg-[var(--fm-surface)] text-[var(--fm-body)]" key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-[var(--fm-cream)]">
          Interests
        </legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {interestOptions.map((interest) => (
            <label
              className="flex items-center gap-3 rounded border border-[var(--fm-border)] bg-black/25 px-3 py-3 text-sm text-[var(--fm-body)] transition hover:border-[var(--fm-border-strong)]"
              key={interest}
            >
              <input
                checked={interests.includes(interest)}
                className="h-4 w-4 accent-[var(--fm-melon)]"
                onChange={() => toggleInterest(interest)}
                type="checkbox"
              />
              <span>{interest}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        className="fm-button-primary mt-6 inline-flex w-full items-center justify-center rounded px-5 py-4 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-70"
        disabled={status === "saving"}
        type="submit"
      >
        {status === "saving" ? "Joining..." : "Become A Founding Member"}
      </button>
    </form>
  );
}
