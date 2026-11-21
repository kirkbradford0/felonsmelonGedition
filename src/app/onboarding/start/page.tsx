"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  fetchMemberProfile,
  saveMemberProfile,
} from "../../../lib/member-workflows/api-client";
import { getSessionUser } from "../../../lib/supabase";
import {
  AVAILABILITY_DAYS,
  AVAILABILITY_TIMES,
  HONEST_EMPLOYMENT_NOTICE,
  NARRATIVE_LIMITS_NOTICE,
  NARRATIVE_PRIVACY_NOTICE,
  PREFERRED_CONTACT_LABELS,
  PREFERRED_CONTACT_METHODS,
  TRANSPORTATION_LABELS,
  TRANSPORTATION_MODES,
} from "../../../lib/member-workflows/schema";
import type {
  MemberPath,
  MemberProfileRow,
  PreferredContactMethod,
  TransportationMode,
} from "../../../types/member-workflows";

const PATH_CARDS: Array<{ id: Exclude<MemberPath, "undecided">; title: string; summary: string }> = [
  {
    id: "job",
    title: "I Need a Job",
    summary: "Register what work you want, your skills, availability, and how to reach you.",
  },
  {
    id: "narrative",
    title: "I Need a Narrative",
    summary: "Start a private narrative draft, save it, and return to finish it later.",
  },
  {
    id: "both",
    title: "I Need Both",
    summary: "One account covers both paths. Start with either one and switch any time.",
  },
];

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(value: string[] | null | undefined) {
  return (value ?? []).join(", ");
}

export default function OnboardingStartPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [path, setPath] = useState<Exclude<MemberPath, "undecided">>("job");
  const [preferredName, setPreferredName] = useState("");
  const [preferredContactMethod, setPreferredContactMethod] =
    useState<PreferredContactMethod>("email");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [skills, setSkills] = useState("");
  const [workInterests, setWorkInterests] = useState("");
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [availabilityNotes, setAvailabilityNotes] = useState("");
  const [transportation, setTransportation] = useState<TransportationMode | "">("");
  const [transportationNotes, setTransportationNotes] = useState("");
  const [employmentNarrative, setEmploymentNarrative] = useState("");
  const [employmentConsent, setEmploymentConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [existingProfile, setExistingProfile] = useState<MemberProfileRow | null>(null);

  const needsJobFields = path === "job" || path === "both";

  const nextPath = useMemo(() => {
    if (path === "narrative") {
      return "/narrative";
    }

    return "/employment/interest";
  }, [path]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/signup?next=%2Fonboarding%2Fstart");
        return;
      }

      const remembered =
        typeof window !== "undefined" && window.sessionStorage
          ? window.sessionStorage.getItem("fm_spingo_path")
          : null;

      if (remembered === "job" || remembered === "narrative" || remembered === "both") {
        setPath(remembered);
      }

      const profile = await fetchMemberProfile();

      if (!active) {
        return;
      }

      if (profile.ok && profile.data.profile) {
        const row = profile.data.profile;
        setExistingProfile(row);
        setPath(row.path === "undecided" ? "job" : row.path);
        setPreferredName(row.preferred_name ?? "");
        setPreferredContactMethod(row.preferred_contact_method ?? "email");
        setContactEmail(row.contact_email ?? "");
        setContactPhone(row.contact_phone ?? "");
        setCity(row.city ?? "");
        setStateName(row.state ?? "");
        setServiceArea(row.service_area ?? "");
        setSkills(joinList(row.skills));
        setWorkInterests(joinList(row.work_interests));
        const availability =
          row.availability && typeof row.availability === "object"
            ? (row.availability as Record<string, unknown>)
            : {};
        setDays(Array.isArray(availability.days) ? (availability.days as string[]) : []);
        setTimes(Array.isArray(availability.times) ? (availability.times as string[]) : []);
        setAvailabilityNotes(
          typeof availability.notes === "string" ? availability.notes : "",
        );
        setTransportation(row.transportation ?? "");
        setTransportationNotes(row.transportation_notes ?? "");
        setEmploymentNarrative(row.employment_narrative ?? "");
      }

      setChecking(false);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [router]);

  function toggleValue(list: string[], value: string) {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setWarnings([]);

    const result = await saveMemberProfile({
      path,
      preferredName,
      preferredContactMethod,
      contactEmail,
      contactPhone,
      city,
      state: stateName,
      serviceArea,
      skills: splitList(skills),
      workInterests: splitList(workInterests),
      availability: {
        days,
        times,
        notes: availabilityNotes,
        startDate: "",
      },
      transportation: transportation || null,
      transportationNotes,
      employmentNarrative,
      employmentContactConsent: employmentConsent,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setWarnings(result.data.warnings ?? []);

    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem("fm_spingo_path");
    }

    router.push(result.data.nextPath || nextPath);
  }

  if (checking) {
    return (
      <main className="min-h-screen bg-[#050505] px-4 py-16 text-white">
        <p className="mx-auto max-w-md text-center text-sm text-white/60">
          Loading your account…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/25 bg-[#08110a] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#00ff41]">
            Member setup
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            What do you need first?
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            One account, three paths. You can switch any time without registering again.
          </p>
          {existingProfile ? (
            <p className="mt-3 text-xs text-white/45">
              You already have a profile saved. Update anything below and save again.
            </p>
          ) : null}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {PATH_CARDS.map((card) => {
              const selected = path === card.id;

              return (
                <button
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-[#00ff41] bg-[#0b1a0e] text-white"
                      : "border-white/10 bg-black/30 text-white/75"
                  }`}
                  key={card.id}
                  onClick={() => setPath(card.id)}
                  type="button"
                >
                  <p className="text-sm font-black text-white">{card.title}</p>
                  <p className="mt-2 text-xs leading-5 text-white/60">{card.summary}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <h2 className="text-lg font-black text-white">Your details</h2>
          <p className="mt-2 text-sm leading-6 text-white/60">
            Keep it short. Only what you want us to know right now.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold text-white">Preferred name</span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setPreferredName(event.target.value)}
                placeholder="What should we call you?"
                value={preferredName}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">Preferred contact</span>
              <select
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) =>
                  setPreferredContactMethod(event.target.value as PreferredContactMethod)
                }
                value={preferredContactMethod}
              >
                {PREFERRED_CONTACT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {PREFERRED_CONTACT_LABELS[method]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">Contact email (optional)</span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={contactEmail}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">Contact phone (optional)</span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setContactPhone(event.target.value)}
                placeholder="(801) 555-0123"
                type="tel"
                value={contactPhone}
              />
            </label>
          </div>

          {needsJobFields ? (
            <div className="mt-6 rounded-2xl border border-[#f5c451]/25 bg-[#1b1404] px-4 py-3 text-xs leading-5 text-[#f5c451]">
              {HONEST_EMPLOYMENT_NOTICE}
            </div>
          ) : null}
        </section>

        {needsJobFields ? (
          <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <h2 className="text-lg font-black text-white">Employment interest</h2>
            <p className="mt-2 text-sm leading-6 text-white/60">
              This is a starting point, not an application. It tells us what kind of work to look
              for.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-white">City</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setCity(event.target.value)}
                  value={city}
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-white">State</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setStateName(event.target.value)}
                  value={stateName}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-white">
                  Service area or how far you can travel
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setServiceArea(event.target.value)}
                  placeholder="e.g. Salt Lake Valley, up to 30 minutes"
                  value={serviceArea}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-white">
                  Skills (comma separated)
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setSkills(event.target.value)}
                  placeholder="warehouse, forklift, customer service"
                  value={skills}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-white">
                  Work interests (comma separated)
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setWorkInterests(event.target.value)}
                  placeholder="delivery, maintenance, front desk"
                  value={workInterests}
                />
              </label>
            </div>

            <div className="mt-5">
              <p className="text-sm font-semibold text-white">Days available</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVAILABILITY_DAYS.map((day) => (
                  <button
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                      days.includes(day)
                        ? "border-[#00ff41] bg-[#0b1a0e] text-white"
                        : "border-white/15 text-white/60"
                    }`}
                    key={day}
                    onClick={() => setDays((current) => toggleValue(current, day))}
                    type="button"
                  >
                    {day}
                  </button>
                ))}
              </div>

              <p className="mt-4 text-sm font-semibold text-white">Times available</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVAILABILITY_TIMES.map((time) => (
                  <button
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                      times.includes(time)
                        ? "border-[#00ff41] bg-[#0b1a0e] text-white"
                        : "border-white/15 text-white/60"
                    }`}
                    key={time}
                    onClick={() => setTimes((current) => toggleValue(current, time))}
                    type="button"
                  >
                    {time}
                  </button>
                ))}
              </div>

              <label className="mt-4 block">
                <span className="text-sm font-semibold text-white">
                  Availability notes (optional)
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setAvailabilityNotes(event.target.value)}
                  placeholder="e.g. can start next week, school pickup at 3"
                  value={availabilityNotes}
                />
              </label>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-white">Transportation</span>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) =>
                    setTransportation(event.target.value as TransportationMode | "")
                  }
                  value={transportation}
                >
                  <option value="">Prefer not to say</option>
                  {TRANSPORTATION_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {TRANSPORTATION_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-white">
                  Transportation notes (optional)
                </span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setTransportationNotes(event.target.value)}
                  value={transportationNotes}
                />
              </label>
            </div>

            <label className="mt-5 block">
              <span className="text-sm font-semibold text-white">
                Anything else about the work you want? (optional)
              </span>
              <textarea
                className="mt-2 min-h-28 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setEmploymentNarrative(event.target.value)}
                value={employmentNarrative}
              />
            </label>

            <label className="mt-5 flex items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-4">
              <input
                checked={employmentConsent}
                className="mt-1"
                onChange={(event) => setEmploymentConsent(event.target.checked)}
                type="checkbox"
              />
              <span className="text-xs leading-5 text-white/70">
                Felons Melon may contact me about employment interest using the contact method I
                chose. I can change this any time.
              </span>
            </label>
          </section>
        ) : (
          <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <h2 className="text-lg font-black text-white">Your narrative</h2>
            <p className="mt-2 text-sm leading-6 text-white/60">{NARRATIVE_PRIVACY_NOTICE}</p>
            <p className="mt-3 text-xs leading-5 text-white/45">{NARRATIVE_LIMITS_NOTICE}</p>
          </section>
        )}

        {error ? (
          <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        {warnings.length ? (
          <div className="rounded-xl border border-[#f5c451]/25 bg-[#1b1404] px-4 py-3 text-sm text-[#f5c451]">
            {warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            className="rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-black disabled:cursor-not-allowed disabled:opacity-50"
            disabled={saving}
            onClick={() => void handleSave()}
            type="button"
          >
            {saving ? "Saving…" : "Save and continue"}
          </button>
          <Link
            className="rounded-xl border border-white/15 px-5 py-4 text-sm font-semibold text-white/70"
            href="/privacy"
          >
            Privacy policy
          </Link>
        </div>
      </div>
    </main>
  );
}
