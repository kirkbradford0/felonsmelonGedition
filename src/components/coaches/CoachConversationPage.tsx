"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_COACH_RUNTIME_CONFIG,
  type CoachRuntimeConfig,
} from "../../lib/coaches/config";
import { getCoachBrowserIdentity } from "../../lib/coaches/browser-auth";
import { getCoachCatalogItem } from "../../lib/coaches/catalog";
import { detectSparkyIntent } from "../../lib/coaches/sparky-intent";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import FMProductShell from "../fm/FMProductShell";
import { FMMetaPill } from "../fm/FMProductPrimitives";
import SignalBrain from "../fm/SignalBrain";
import { useFMShellState } from "../fm/useFMShellState";
import { CoachRuntimeControls } from "./CoachRuntimeControls";
import { CoachThread, type CoachThreadMessage } from "./CoachThread";

type StartSessionResponse = {
  ok?: boolean;
  session?: {
    id: string;
    user_id: string;
  };
  messages?: CoachThreadMessage[];
  runtime?: CoachRuntimeConfig;
  storage?: "supabase" | "memory";
  createdNew?: boolean;
  error?: string;
};

const LOCAL_COACH_USER_ID_KEY = "fm-local-coach-user-id";
const SPARKY_SUGGESTIONS = [
  "I need help with work.",
  "I need help with court or probation.",
  "I need help explaining what changed.",
];

const SPARKY_CLARITY_BOXES = [
  {
    label: "1",
    title: "Say the pressure",
    body: "One sentence is enough. Messy is okay.",
  },
  {
    label: "2",
    title: "Sparky sorts it",
    body: "Proof, Narrative, work, housing, support, or next step.",
  },
  {
    label: "3",
    title: "Do one thing",
    body: "Leave with one clear move, not a whole life plan.",
  },
] as const;

function getLocalCoachUserId() {
  if (typeof window === "undefined") {
    return crypto.randomUUID();
  }

  const existing = window.localStorage.getItem(LOCAL_COACH_USER_ID_KEY);

  if (existing) {
    return existing;
  }

  const created = crypto.randomUUID();
  window.localStorage.setItem(LOCAL_COACH_USER_ID_KEY, created);
  return created;
}

export function CoachConversationPage({ coachSlug }: { coachSlug: string }) {
  const shell = useFMShellState();
  const coach = useMemo(() => getCoachCatalogItem(coachSlug), [coachSlug]);
  const [userId, setUserId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<CoachThreadMessage[]>([]);
  const [runtime, setRuntime] = useState<CoachRuntimeConfig>(DEFAULT_COACH_RUNTIME_CONFIG);
  const [storage, setStorage] = useState<"supabase" | "memory">("memory");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isSparky = coach.slug === "sparky";

  useEffect(() => {
    let ignore = false;

    async function startSession() {
      setLoading(true);
      setError("");

      try {
        await hydrateDraftsForAuthenticatedUser();
        const identity = await getCoachBrowserIdentity();
        const resolvedUserId = identity.userId ?? getLocalCoachUserId();
        const response = await fetch("/api/coaches/start", {
          method: "POST",
          headers: identity.headers,
          body: JSON.stringify({ userId: resolvedUserId, coachSlug: coach.slug }),
        });
        const data = (await response.json()) as StartSessionResponse;

        if (!response.ok || !data.session || !data.messages || !data.runtime) {
          throw new Error(data.error ?? "Coach session could not start.");
        }

        if (!ignore) {
          setUserId(resolvedUserId);
          setSessionId(data.session.id);
          setMessages(data.messages);
          setRuntime(data.runtime);
          setStorage(data.storage ?? "memory");
        }
      } catch (issue) {
        if (!ignore) {
          const message = issue instanceof Error ? issue.message : "Coach session could not start.";
          setError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void startSession();

    return () => {
      ignore = true;
    };
  }, [coach.slug]);

  if (isSparky) {
    return (
      <main className="min-h-screen bg-[var(--fm-bg)] px-4 py-5 text-[var(--fm-body)] sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <nav className="flex flex-col gap-3 rounded border border-[var(--fm-border)] bg-[rgba(10,11,13,0.92)] p-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              className="inline-flex w-fit items-center rounded border border-[var(--fm-border)] px-3 py-2 text-sm font-semibold text-[var(--fm-cream)] transition hover:border-[var(--fm-gold)] hover:text-[var(--fm-gold-light)]"
              href="/"
            >
              &larr; Home
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded border border-[var(--fm-border-accent)] px-2.5 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-melon)]">
                Sparky
              </span>
            </div>
          </nav>

          <section className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 sm:p-6">
            <p className="fm-kicker">Start with Sparky</p>
            <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight text-[var(--fm-cream)] sm:text-5xl">
              Start with one clear box.
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-[var(--fm-muted)]">
              You do not need to explain everything. Put the pressure in one box.
              Sparky helps route the next clean move.
            </p>
            <div className="mt-4">
              <SignalBrain compact />
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {SPARKY_CLARITY_BOXES.map((item) => (
                <article
                  className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                  key={item.title}
                >
                  <span className="inline-grid h-7 w-7 place-items-center rounded border border-[var(--fm-border-accent)] font-[var(--font-fm-mono)] text-xs text-[var(--fm-melon)]">
                    {item.label}
                  </span>
                  <h2 className="mt-3 text-lg font-semibold text-[var(--fm-cream)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded border border-[var(--fm-border)] bg-[var(--fm-bg)]">
            {loading ? (
              <div className="grid min-h-[680px] place-items-center p-6 text-center">
                <div className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-base font-black text-[var(--fm-melon)]">
                    {coach.portraitInitials}
                  </div>
                  <p className="mt-4 text-base font-semibold text-[var(--fm-cream)]">
                    Opening Sparky
                  </p>
                  <p className="mt-2 text-sm text-[var(--fm-muted)]">
                    Getting the first box ready.
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="grid min-h-[680px] place-items-center p-6 text-center">
                <div className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6">
                  <FMMetaPill tone="red">Session error</FMMetaPill>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--fm-muted)]">
                    {error}
                  </p>
                </div>
              </div>
            ) : (
              <CoachThread
                clarityMode
                initialMessages={messages}
                onMessageSent={
                  isSparky
                    ? (text) => {
                        recordFMEventBreadcrumb(
                          "chat_message_sent",
                          detectSparkyIntent({ userMessage: text }),
                        );
                      }
                    : undefined
                }
                onRuntimeChange={setRuntime}
                runtime={runtime}
                sessionId={sessionId}
                suggestions={SPARKY_SUGGESTIONS}
                subtitle="Pick a box or type one sentence. Sparky will keep it focused."
                title="Sparky first contact"
                userId={userId}
              />
            )}
          </section>

          <details className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
            <summary className="cursor-pointer font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--fm-muted)]">
              Advanced delivery controls
            </summary>
            <div className="mt-4">
              <CoachRuntimeControls initialRuntime={runtime} onRuntimeChange={setRuntime} />
            </div>
          </details>
        </div>
      </main>
    );
  }

  return (
    <FMProductShell
      backHref="/"
      backLabel="Home"
      description={`${coach.displayName} keeps the first exchange focused, human, and tied to the next controllable move.`}
      eyebrow="FM Coaches"
      rightSlot={
        <Link
          className="inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
          href="/coaches"
        >
          Coach inbox
        </Link>
      }
      title={`${coach.displayName} / ${coach.role}`}
      {...shell}
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="overflow-hidden rounded-lg border border-[var(--fm-border)] bg-[var(--fm-bg)]">
          {loading ? (
            <div className="grid min-h-[620px] place-items-center p-6 text-center">
              <div>
                <div
                  className="mx-auto grid h-16 w-16 place-items-center rounded-md border text-lg font-black"
                  style={{
                    borderColor: `${coach.color}55`,
                    background: `${coach.color}18`,
                    color: coach.color,
                  }}
                >
                  {coach.portraitInitials}
                </div>
                <p className="mt-4 text-sm font-black text-white">Opening coach thread</p>
                <p className="mt-2 text-sm text-slate-500">Getting the first message ready.</p>
              </div>
            </div>
          ) : error ? (
            <div className="grid min-h-[620px] place-items-center p-6 text-center">
              <div>
                <FMMetaPill tone="red">Session error</FMMetaPill>
                <p className="mt-4 text-sm text-slate-400">{error}</p>
              </div>
            </div>
          ) : (
            <CoachThread
              initialMessages={messages}
              onRuntimeChange={setRuntime}
              runtime={runtime}
              sessionId={sessionId}
              userId={userId}
            />
          )}
        </section>

        <div className="grid content-start gap-4">
          <section className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
            <div className="flex items-start gap-3">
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
                <FMMetaPill tone={coach.isVisitor ? "melon" : "blue"}>
                  {coach.isVisitor ? "Initial interaction" : "Coach"}
                </FMMetaPill>
                <p className="mt-3 text-sm leading-6 text-slate-400">{coach.specialty}</p>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-600">
                  Storage: {storage}
                </p>
              </div>
            </div>
          </section>

          <CoachRuntimeControls initialRuntime={runtime} onRuntimeChange={setRuntime} />
        </div>
      </div>
    </FMProductShell>
  );
}
