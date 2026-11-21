"use client";

import Image from "next/image";
import Link from "next/link";
import { FM_COACH_CATALOG } from "../../lib/coaches/catalog";
import { COACH_SECTION_COPY } from "../../lib/brand/felons-melon-brand";
import FMProductShell from "../fm/FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";
import { useFMShellState } from "../fm/useFMShellState";
import { CoachRuntimeControls } from "./CoachRuntimeControls";
import { CoachSelector } from "./CoachSelector";

export function CoachesHome() {
  const shell = useFMShellState();
  const primaryCoach = FM_COACH_CATALOG.find((coach) => coach.slug === "sparky") ?? FM_COACH_CATALOG[0];
  const joyceCoach = FM_COACH_CATALOG.find((coach) => coach.slug === "joyce");

  return (
    <FMProductShell
      description="A warm first text thread for turning pressure into the next controllable step, with runtime controls ready for scale."
      eyebrow="FM Coaches"
      rightSlot={
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            className="inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
            href="/coaches/build"
          >
            Build your coach
          </Link>
          <Link
            className="inline-flex rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
            href={`/coaches/${primaryCoach.slug}`}
          >
            Start with {primaryCoach.displayName}
          </Link>
        </div>
      }
      title="Coach inbox"
      {...shell}
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="grid gap-4">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Full Hermes Experience"
              right={<FMMetaPill tone="melon">Builder</FMMetaPill>}
              title="Build your own FM Coach — with the safety rails attached."
              description="Users can shape callsign, lane, tone, mission, and hard boundaries before any model gets involved. Custom does not mean unsafe: crisis routing, consent, and no-shame rules stay locked on."
            />
            <div className="flex flex-col gap-3 p-4 sm:flex-row">
              <Link
                className="inline-flex items-center justify-center rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                href="/coaches/build"
              >
                Open coach builder
              </Link>
              <Link
                className="inline-flex items-center justify-center rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                href="/interview"
              >
                Start first interview
              </Link>
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="Adaptive Communication Engine"
              right={<FMMetaPill tone="melon">v1</FMMetaPill>}
              title={COACH_SECTION_COPY.headline}
              description={COACH_SECTION_COPY.body}
            />
            <div className="p-4">
              <CoachSelector />
            </div>
          </FMPanel>

          <FMPanel>
            <FMPanelHeader
              eyebrow="Start Here"
              right={<FMMetaPill tone="melon">Initial intake</FMMetaPill>}
              title="The first message should feel human."
              description="Pick a coach, open a thread, and answer with the thing that feels most urgent today."
            />
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {FM_COACH_CATALOG.map((coach) => (
                <Link
                  className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
                  href={`/coaches/${coach.slug}`}
                  key={coach.slug}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-md border text-base font-black"
                      style={{
                        borderColor: `${coach.color}55`,
                        background: `${coach.color}18`,
                        color: coach.color,
                      }}
                    >
                      {coach.portraitInitials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-black text-white">{coach.displayName}</p>
                        <FMMetaPill tone={coach.isVisitor ? "melon" : "neutral"}>
                          {coach.isVisitor ? "Start here" : "Coach"}
                        </FMMetaPill>
                      </div>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                        {coach.role}
                      </p>
                      <p className="mt-3 text-sm leading-6 text-slate-400">{coach.specialty}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </FMPanel>

          {joyceCoach ? (
            <FMPanel>
              <FMPanelHeader
                eyebrow="Network Proof"
                right={<FMMetaPill tone="green">Coach proof card</FMMetaPill>}
                title="Joyce shows how outside coaches plug into FM."
                description="The coach network can use proof-of-concept cards to show mission fit, program value, and the next integration move."
              />
              <div className="grid gap-4 p-4 lg:grid-cols-[16rem_1fr] lg:items-center">
                <div className="overflow-hidden rounded-lg border border-[var(--fm-border)] bg-[#f7f2ea] p-1">
                  <Image
                    alt="Proof of concept card for Joyce Callister"
                    className="h-auto w-full rounded-md"
                    height={1369}
                    src="/proof-joyce.png"
                    width={1149}
                  />
                </div>
                <div>
                  <div className="flex flex-wrap gap-2">
                    <FMMetaPill tone="melon">Life coach</FMMetaPill>
                    <FMMetaPill tone="yellow">Author</FMMetaPill>
                    <FMMetaPill tone="green">Advocate</FMMetaPill>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-400">
                    Joyce&apos;s proof card turns credibility into a tour-ready
                    artifact: what she brings, why it matters, and how her
                    program can live inside Felon&apos;s Melon.
                  </p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <Link
                      className="inline-flex items-center justify-center rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                      href="/coaches/joyce"
                    >
                      Open Joyce
                    </Link>
                    <Link
                      className="inline-flex items-center justify-center rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                      href="/tour"
                    >
                      View tour
                    </Link>
                  </div>
                </div>
              </div>
            </FMPanel>
          ) : null}

          <FMPanel>
            <FMPanelHeader
              eyebrow="Conversation Contract"
              title="Warm, direct, and proof-aware"
              description="The coach flow is built to save the thread, normalize provider replies, and keep the UI independent from any one model vendor."
            />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {[
                ["Backend first", "The UI calls FM endpoints, never a model provider directly."],
                ["Word reveal", "Coach replies can reveal at 125ms per word and skip long messages."],
                ["Kill switch", "Savings and crisis modes can turn off polish without a redeploy."],
              ].map(([title, body]) => (
                <div
                  className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4"
                  key={title}
                >
                  <p className="text-sm font-black text-white">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
                </div>
              ))}
            </div>
          </FMPanel>
        </div>

        <CoachRuntimeControls />
      </div>
    </FMProductShell>
  );
}
