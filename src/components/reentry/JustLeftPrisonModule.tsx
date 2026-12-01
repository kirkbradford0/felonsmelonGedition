"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";

const calibrationCards = [
  {
    body: "Your brain learned to scan faces, exits, and tension fast. That kept you safe inside. Outside, that reflex can stay on too long.",
    title: "Why scanning rooms feels automatic",
  },
  {
    body: "Inside, movement usually had a reason. Outside, you may need to practice leaving for a harmless reason on purpose.",
    title: "Why leaving without a destination feels wrong",
  },
  {
    body: "Small choices got buried under survival. Outside, practice making one calm choice at a time until the system loosens up.",
    title: "Why simple choices can feel unreal",
  },
  {
    body: "Loose talk can still feel unsafe. That does not mean you are paranoid. It means your safety software still has a job to do.",
    title: "Why loose talk can feel dangerous",
  },
] as const;

const insideOutsideRows = [
  {
    inside: "Every movement means something",
    outside: "Most movement is random",
  },
  {
    inside: "Information is currency",
    outside: "Oversharing is common",
  },
  {
    inside: "Reputation protects you",
    outside: "Documentation, money, housing, and routine protect you",
  },
  {
    inside: "Silence can protect you",
    outside: "Selective communication protects you",
  },
  {
    inside: "Routine is enforced",
    outside: "Routine has to be built on purpose",
  },
] as const;

const first72Checklist = [
  "Where am I sleeping?",
  "Who knows where I am?",
  "What food do I have?",
  "What IDs/documents do I need?",
  "What appointments can ruin me if missed?",
  "Who is safe to call?",
  "What places should I avoid?",
] as const;

const destinationOptions = [
  "apple pie",
  "ice cream",
  "library",
  "gym",
  "park",
  "DMV",
  "job center",
  "grocery store",
] as const;

const threatLevels = [
  {
    body: "Normal caution. Keep your eyes open and keep moving.",
    tone: "border-emerald-400/20 bg-emerald-500/10 text-emerald-200",
    title: "Green",
  },
  {
    body: "Uncertain. Watch longer, ask less, and stay selective.",
    tone: "border-yellow-400/20 bg-yellow-500/10 text-yellow-100",
    title: "Yellow",
  },
  {
    body: "Leave soon. Finish the task, then step out clean.",
    tone: "border-orange-400/25 bg-orange-500/10 text-orange-100",
    title: "Orange",
  },
  {
    body: "Immediate exit. Do not stay and argue the moment open.",
    tone: "border-red-400/25 bg-red-500/10 text-red-100",
    title: "Red",
  },
  {
    body: "Emergency. Get help, get distance, and call the right people now.",
    tone: "border-slate-300/20 bg-slate-200/10 text-slate-100",
    title: "Black",
  },
] as const;

const skillsThatWork = [
  {
    body: "You notice patterns fast. That becomes situational awareness outside.",
    title: "Observation",
  },
  {
    body: "You do not waste motion. That becomes restraint and timing outside.",
    title: "Restraint",
  },
  {
    body: "You read a room quickly. That becomes judgment with a cooldown.",
    title: "Reading rooms",
  },
  {
    body: "You know how loyalty works. That becomes choosing the right people carefully.",
    title: "Loyalty",
  },
  {
    body: "You understand the value of repetition. That becomes routine and follow-through.",
    title: "Routine",
  },
  {
    body: "You can stay focused under pressure. That becomes discipline with a safer target.",
    title: "Discipline",
  },
  {
    body: "You know how to protect your name. That becomes reputation management without fake fronting.",
    title: "Reputation management",
  },
  {
    body: "You know when not to talk. That becomes selective communication.",
    title: "Knowing when not to talk",
  },
] as const;

const translationRows = [
  ["strike-first mindset", "exit-first strategy"],
  ["reputation defense", "boundary scripts"],
  ["silence", "selective documentation"],
  ["hypervigilance", "situational awareness with cooldown"],
  ["institutional distrust", "verified support network"],
] as const;

const dailyResetItems = [
  "Eat",
  "Shower",
  "Sleep plan",
  "Phone charged",
  "Tomorrow's destination",
  "One money move",
  "One paperwork move",
  "One human contact",
] as const;

function SectionCard({
  children,
  className = "",
  description,
  id,
  title,
  eyebrow,
}: {
  children: ReactNode;
  className?: string;
  description?: string;
  id?: string;
  title: string;
  eyebrow?: string;
}) {
  return (
    <section
      className={`rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 shadow-2xl shadow-black/20 sm:p-6 ${className}`}
      id={id}
    >
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="mt-3 text-2xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-3xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
          {description}
        </p>
      ) : null}
      <div className={description ? "mt-5" : "mt-4"}>{children}</div>
    </section>
  );
}

function toggleEntry(current: string[], value: string) {
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

export default function JustLeftPrisonModule() {
  const [first72Done, setFirst72Done] = useState<string[]>([]);
  const [dailyResetDone, setDailyResetDone] = useState<string[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<(typeof destinationOptions)[number]>(
    destinationOptions[0],
  );
  const [destinationLog, setDestinationLog] = useState<string>("");
  const [destinationResult, setDestinationResult] = useState<string | null>(null);

  useEffect(() => {
    recordFMEventBreadcrumb("view_just_left_prison_module");
  }, []);

  const jumpTo = (id: string, eventName?: "click_start_first_72_hours" | "click_daily_outside_reset") => {
    if (eventName) {
      recordFMEventBreadcrumb(eventName);
    }

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleLogDestination = () => {
    const trimmed = destinationLog.trim();
    const summary = trimmed
      ? `I chose ${selectedDestination}. ${trimmed}`
      : `I chose ${selectedDestination}. I completed it. Nothing bad happened.`;

    setDestinationResult(summary);
    recordFMEventBreadcrumb("complete_destination_training_log", selectedDestination);
  };

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)] sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 shadow-2xl shadow-black/25 sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <p className="fm-kicker">Re-entry module</p>
              <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
                Just Left Prison?
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--fm-muted)]">
                Translate prison survival into outside-world survival - without pretending the switch is easy.
              </p>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--fm-body)]">
                You are not broken. You adapted to a place where every movement, word, look, and silence could matter.
                The outside world runs on different rules. This module helps you translate the skills that kept you safe
                inside into habits that help you stay free outside.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-5 py-4 text-sm font-semibold uppercase"
                onClick={() => jumpTo("first-72-hours", "click_start_first_72_hours")}
                type="button"
              >
                Start the First 72 Hours
              </button>
              <button
                className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-5 py-4 text-sm font-semibold uppercase"
                onClick={() => jumpTo("daily-outside-reset", "click_daily_outside_reset")}
                type="button"
              >
                Open Daily Outside Reset
              </button>
              <Link
                className="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border)] px-5 py-4 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-gold)] hover:text-[var(--fm-gold-light)]"
                href="/support-packet"
              >
                Back to proof preview
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {calibrationCards.map((card) => (
            <article
              className="rounded-[24px] border border-[var(--fm-border)] bg-[rgba(17,19,24,0.78)] p-5 shadow-2xl shadow-black/20"
              key={card.title}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fm-gold-light)]">
                You&apos;re not crazy
              </p>
              <h3 className="mt-3 text-lg font-semibold leading-tight text-[var(--fm-cream)]">
                {card.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">{card.body}</p>
            </article>
          ))}
        </section>

        <SectionCard
          description="Inside and outside use different rules. This map helps you stop treating outside life like a cellblock."
          eyebrow="Map check"
          id="map-vs-outside"
          title="The Cellblock Map vs. The Outside Map"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[20px] border border-white/10 bg-black/30 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fm-gold-light)]">
                Inside
              </p>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-cream)]">
                {insideOutsideRows.map((row) => (
                  <li key={row.inside}>{row.inside}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[20px] border border-[#00ff41]/20 bg-[#111318] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#00ff41]">
                Outside
              </p>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--fm-cream)]">
                {insideOutsideRows.map((row) => (
                  <li key={row.outside}>{row.outside}</li>
                ))}
              </ul>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          description="The first 72 hours are not about fixing your whole life. They are about stabilizing the basics and avoiding avoidable disasters."
          eyebrow="First 72"
          id="first-72-hours"
          title="The First 72 Hours"
        >
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-3">
              {first72Checklist.map((item) => {
                const checked = first72Done.includes(item);

                return (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-[18px] border p-4 transition ${
                      checked
                        ? "border-[#00ff41]/30 bg-[#111318] text-[var(--fm-cream)]"
                        : "border-[var(--fm-border)] bg-black/25 text-[var(--fm-muted)]"
                    }`}
                    key={item}
                  >
                    <input
                      checked={checked}
                      className="mt-1 h-4 w-4 accent-[var(--fm-melon)]"
                      onChange={() => setFirst72Done((current) => toggleEntry(current, item))}
                      type="checkbox"
                    />
                    <span className="text-sm leading-7">{item}</span>
                  </label>
                );
              })}
            </div>

            <div className="rounded-[20px] border border-white/10 bg-black/30 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fm-gold-light)]">
                Keep it simple
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
                The goal is not to solve everything today. The goal is to keep the next problem from getting bigger.
              </p>
              <p className="mt-4 text-sm font-semibold text-[var(--fm-cream)]">
                {first72Done.length} of {first72Checklist.length} basics checked.
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          description="Inside, movement usually had a reason. Outside, you may need to practice choosing harmless destinations on purpose."
          eyebrow="Destination training"
          id="destination-training"
          title="Destination Training"
        >
          <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
            <div>
              <p className="text-sm leading-7 text-[var(--fm-muted)]">
                Pick one harmless destination daily. Go there. Buy something small or complete one task. Return safely.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {destinationOptions.map((item) => {
                  const selected = selectedDestination === item;

                  return (
                    <button
                      className={`rounded-[18px] border px-4 py-4 text-left text-sm font-semibold transition ${
                        selected
                          ? "border-[#00ff41]/30 bg-[#111318] text-[var(--fm-cream)]"
                          : "border-[var(--fm-border)] bg-black/25 text-[var(--fm-muted)] hover:border-[var(--fm-gold)] hover:text-[var(--fm-cream)]"
                      }`}
                      key={item}
                      onClick={() => setSelectedDestination(item)}
                      type="button"
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 rounded-[18px] border border-white/10 bg-black/25 p-4 text-sm leading-7 text-[var(--fm-muted)]">
                <p className="font-semibold text-[var(--fm-cream)]">
                  Exercise
                </p>
                <p className="mt-2">
                  I chose this. I completed it. Nothing bad happened.
                </p>
              </div>
            </div>

            <div className="rounded-[20px] border border-white/10 bg-black/30 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fm-gold-light)]">
                Log it
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
                Selected destination: <span className="text-[var(--fm-cream)]">{selectedDestination}</span>
              </p>
              <textarea
                className="fm-input mt-4 min-h-32 w-full rounded-[18px] px-4 py-3 text-sm leading-7"
                onChange={(event) => setDestinationLog(event.currentTarget.value)}
                placeholder="Write one plain sentence about what happened."
                value={destinationLog}
              />
              <button
                className="fm-button-primary mt-4 inline-flex w-full items-center justify-center rounded-[18px] px-5 py-4 text-sm font-semibold uppercase"
                onClick={handleLogDestination}
                type="button"
              >
                Log destination
              </button>
              {destinationResult ? (
                <p className="mt-4 rounded-[18px] border border-[#00ff41]/20 bg-[#111318] p-4 text-sm leading-7 text-[var(--fm-cream)]">
                  {destinationResult}
                </p>
              ) : null}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          description="This is not legal advice. This is a communication safety tool. If you have parole, probation, court, or legal requirements, follow those requirements and contact your attorney or supervising officer when needed."
          eyebrow="Information safety"
          id="information-safety"
          title="Information Safety"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-sm font-semibold text-[var(--fm-cream)]">What not to disclose</p>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                Do not hand out your whole story to people who only need one answer.
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-sm font-semibold text-[var(--fm-cream)]">When silence protects you</p>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                Keep things short when the other person does not need the full detail.
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-sm font-semibold text-[var(--fm-cream)]">When silence hurts you</p>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                Do not hide required information, safety issues, or legal obligations.
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-sm font-semibold text-[var(--fm-cream)]">Parole-safe communication</p>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                Keep it factual, on time, and in the format your supervision requires.
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-sm font-semibold text-[var(--fm-cream)]">Who to talk to</p>
              <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">
                Change the amount of detail based on cops, staff, employers, roommates, or family.
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          description="Self-reported nervous-system check-in (0-10): calibrate how much grounding and support you need right now — never a risk score."
          eyebrow="Threat dial"
          id="threat-dial"
          title="Threat Dial"
        >
          <div className="grid gap-3">
            {threatLevels.map((level) => (
              <div
                className={`rounded-[18px] border p-4 ${level.tone}`}
                key={level.title}
              >
                <p className="text-sm font-semibold uppercase tracking-[0.16em]">{level.title}</p>
                <p className="mt-2 text-sm leading-7">{level.body}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          description="Some prison skills are not bad skills. They just need a safer job on the outside."
          eyebrow="Keep the skill"
          id="skills-that-work"
          title="Prison Skills That Still Work"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {skillsThatWork.map((skill) => (
              <article
                className="rounded-[18px] border border-[var(--fm-border)] bg-black/25 p-4"
                key={skill.title}
              >
                <h3 className="text-sm font-semibold text-[var(--fm-cream)]">{skill.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[var(--fm-muted)]">{skill.body}</p>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          description="Some habits still help. They just need a new translation for the outside."
          eyebrow="Translate it"
          id="skills-that-need-translation"
          title="Prison Skills That Need Translation"
        >
          <div className="overflow-hidden rounded-[20px] border border-[var(--fm-border)]">
            {translationRows.map(([prison, outside], index) => (
              <div
                className={`grid gap-3 border-b border-[var(--fm-border)] px-4 py-4 last:border-b-0 md:grid-cols-2 ${
                  index % 2 === 0 ? "bg-black/20" : "bg-black/30"
                }`}
                key={prison}
              >
                <p className="text-sm font-semibold text-[var(--fm-cream)]">{prison}</p>
                <p className="text-sm leading-7 text-[var(--fm-muted)]">{outside}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          description="You do not need to solve everything today. You need enough structure to make tomorrow less dangerous."
          eyebrow="Daily reset"
          id="daily-outside-reset"
          title="Daily Outside Reset"
        >
          <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
            <div className="space-y-3">
              {dailyResetItems.map((item) => {
                const checked = dailyResetDone.includes(item);

                return (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-[18px] border p-4 transition ${
                      checked
                        ? "border-[#00ff41]/30 bg-[#111318] text-[var(--fm-cream)]"
                        : "border-[var(--fm-border)] bg-black/25 text-[var(--fm-muted)]"
                    }`}
                    key={item}
                  >
                    <input
                      checked={checked}
                      className="mt-1 h-4 w-4 accent-[var(--fm-melon)]"
                      onChange={() => setDailyResetDone((current) => toggleEntry(current, item))}
                      type="checkbox"
                    />
                    <span className="text-sm leading-7">{item}</span>
                  </label>
                );
              })}
            </div>

            <div className="rounded-[20px] border border-white/10 bg-black/30 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--fm-gold-light)]">
                Keep tomorrow safer
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
                {dailyResetDone.length} of {dailyResetItems.length} basics checked. Small structure beats loose chaos.
              </p>
              <Link
                className="mt-4 inline-flex items-center justify-center rounded-[18px] border border-[#00ff41]/25 px-4 py-3 text-sm font-semibold text-[var(--fm-cream)] transition hover:border-[#00ff41]/50 hover:text-[#00ff41]"
                href="/support-packet"
              >
                Preview the packet flow
              </Link>
            </div>
          </div>
        </SectionCard>
      </div>
    </main>
  );
}
