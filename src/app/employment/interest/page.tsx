"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  fetchEmploymentInterest,
  fetchMemberProfile,
  saveEmploymentInterest,
} from "../../../lib/member-workflows/api-client";
import { getSessionUser } from "../../../lib/supabase";
import {
  AVAILABILITY_DAYS,
  AVAILABILITY_TIMES,
  HONEST_EMPLOYMENT_NOTICE,
  PREFERRED_CONTACT_LABELS,
  PREFERRED_CONTACT_METHODS,
  TRANSPORTATION_LABELS,
  TRANSPORTATION_MODES,
} from "../../../lib/member-workflows/schema";
import type {
  EmploymentInterestRow,
  PreferredContactMethod,
  TransportationMode,
} from "../../../types/member-workflows";

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(value: string[] | null | undefined) {
  return (value ?? []).join(", ");
}

export default function EmploymentInterestPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [existing, setExisting] = useState<EmploymentInterestRow | null>(null);
  const [desiredRoles, setDesiredRoles] = useState("");
  const [skills, setSkills] = useState("");
  const [workInterests, setWorkInterests] = useState("");
  const [location, setLocation] = useState("");
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [availabilityNotes, setAvailabilityNotes] = useState("");
  const [transportation, setTransportation] = useState<TransportationMode | "">("");
  const [preferredContactMethod, setPreferredContactMethod] =
    useState<PreferredContactMethod>("email");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/signup?next=%2Femployment%2Finterest");
        return;
      }

      const [profile, interest] = await Promise.all([
        fetchMemberProfile(),
        fetchEmploymentInterest(),
      ]);

      if (!active) {
        return;
      }

      if (profile.ok && profile.data.profile) {
        const row = profile.data.profile;
        setLocation([row.city, row.state].filter(Boolean).join(", "));
        setSkills(joinList(row.skills));
        setWorkInterests(joinList(row.work_interests));
        setTransportation(row.transportation ?? "");
        setPreferredContactMethod(row.preferred_contact_method ?? "email");
        const availability =
          row.availability && typeof row.availability === "object"
            ? (row.availability as Record<string, unknown>)
            : {};
        setDays(Array.isArray(availability.days) ? (availability.days as string[]) : []);
        setTimes(Array.isArray(availability.times) ? (availability.times as string[]) : []);
        setAvailabilityNotes(
          typeof availability.notes === "string" ? availability.notes : "",
        );
      }

      if (interest.ok && interest.data.interest) {
        const row = interest.data.interest;
        setExisting(row);
        setDesiredRoles(joinList(row.desired_roles));
        setSkills(joinList(row.skills));
        setWorkInterests(joinList(row.work_interests));
        setLocation(row.location ?? "");
        setTransportation(row.transportation ?? "");
        setPreferredContactMethod(row.preferred_contact_method ?? "email");
        setNote(row.note ?? "");
        const availability =
          row.availability && typeof row.availability === "object"
            ? (row.availability as Record<string, unknown>)
            : {};
        setDays(Array.isArray(availability.days) ? (availability.days as string[]) : []);
        setTimes(Array.isArray(availability.times) ? (availability.times as string[]) : []);
        setAvailabilityNotes(
          typeof availability.notes === "string" ? availability.notes : "",
        );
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

  async function persist(submit: boolean) {
    setSaving(true);
    setError(null);
    setSuccess(null);
    setWarnings([]);

    const result = await saveEmploymentInterest({
      desiredRoles: splitList(desiredRoles),
      skills: splitList(skills),
      workInterests: splitList(workInterests),
      location,
      availability: {
        days,
        times,
        notes: availabilityNotes,
        startDate: "",
      },
      transportation: transportation || null,
      preferredContactMethod,
      note,
      submit,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setExisting(result.data.interest);
    setWarnings(result.data.warnings ?? []);
    setSuccess(
      submit
        ? "Your employment interest is submitted. " + HONEST_EMPLOYMENT_NOTICE
        : "Draft saved. You can come back and finish it any time.",
    );
  }

  if (checking) {
    return (
      <main className="min-h-screen bg-[#050505] px-4 py-16 text-white">
        <p className="mx-auto max-w-md text-center text-sm text-white/60">
          Loading your employment interest…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/25 bg-[#08110a] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#00ff41]">
            Employment interest
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            Tell us what work you want
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            This registers interest. It is not an application, and it does not create an offer.
          </p>
          <p className="mt-4 rounded-xl border border-[#f5c451]/25 bg-[#1b1404] px-4 py-3 text-sm leading-6 text-[#f5c451]">
            {HONEST_EMPLOYMENT_NOTICE}
          </p>
          {existing ? (
            <p className="mt-3 text-xs text-white/45">
              Status: {existing.status}
              {existing.submitted_at
                ? ` · submitted ${new Date(existing.submitted_at).toLocaleString()}`
                : ""}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <div className="grid gap-4">
            <label className="block">
              <span className="text-sm font-semibold text-white">
                Desired roles (comma separated)
              </span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setDesiredRoles(event.target.value)}
                placeholder="warehouse associate, driver, front desk"
                value={desiredRoles}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">
                Skills (comma separated)
              </span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setSkills(event.target.value)}
                placeholder="forklift, customer service, welding"
                value={skills}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">
                Work interests (comma separated)
              </span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setWorkInterests(event.target.value)}
                placeholder="full time, steady schedule, learning a trade"
                value={workInterests}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white">
                City, state, or service area
              </span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Salt Lake City, UT"
                value={location}
              />
            </label>

            <div>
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
            </div>

            <label className="block">
              <span className="text-sm font-semibold text-white">
                Availability notes (optional)
              </span>
              <input
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setAvailabilityNotes(event.target.value)}
                value={availabilityNotes}
              />
            </label>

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
              <span className="text-sm font-semibold text-white">
                Anything else we should know? (optional)
              </span>
              <textarea
                className="mt-2 min-h-24 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                onChange={(event) => setNote(event.target.value)}
                value={note}
              />
            </label>
          </div>
        </section>

        {error ? (
          <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        {success ? (
          <p className="rounded-xl border border-emerald-400/25 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-100">
            {success}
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
            onClick={() => void persist(true)}
            type="button"
          >
            {saving ? "Saving…" : "Submit interest"}
          </button>
          <button
            className="rounded-xl border border-white/15 px-5 py-4 text-sm font-semibold text-white/70 disabled:opacity-50"
            disabled={saving}
            onClick={() => void persist(false)}
            type="button"
          >
            Save draft
          </button>
          <Link
            className="text-sm font-semibold text-white/50 hover:text-white"
            href="/narrative"
          >
            I also need a narrative
          </Link>
        </div>
      </div>
    </main>
  );
}
