"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  loadStructuredIntakeDraft,
} from "../../lib/fm-structured-intake-storage";
import {
  hydrateDraftsForAuthenticatedUser,
  loadScopedStorageValue,
} from "../../lib/fm-user-scope";
import type { FMStructuredIntake } from "../../types/fm-structured-intake";

type FMEntryPathCardsProps = {
  variant?: "landing" | "intro";
};

type SavedStateRecord = {
  createdAt?: string;
  firstAssignment?: string;
  focus?: string;
  plan?: string[];
};

type SavedIntakeRecord = {
  createdAt?: string;
  firstAssignment?: string;
  focus?: string;
};

type ResumeState =
  | {
      status: "loading";
    }
  | {
      status: "empty";
    }
  | {
      actionHref: string;
      actionLabel: string;
      secondaryHref: string;
      secondaryLabel: string;
      status: "resume" | "draft";
      summary: string;
      title: string;
      updatedAt?: string | null;
    };

const STATE_STORAGE_KEY = "fm-state";
const INTAKE_STORAGE_KEY = "fm-intake";

function parseJson<T>(raw: string | null) {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function hasStructuredDraft(intake: FMStructuredIntake) {
  return Boolean(
    intake.mainGoal ||
      intake.whyNow ||
      intake.biggestCurrentPressure ||
      intake.progressIn30Days ||
      intake.shortPersonalStatement ||
      intake.recentActionsTaken.length ||
      intake.responsibilitiesManaged.length ||
      intake.commitmentsKept.length ||
      intake.obligationsAttended.length ||
      intake.measurableImprovements.length ||
      intake.documentsAvailable.length ||
      intake.verificationSources.length,
  );
}

function formatUpdatedAt(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function FMEntryPathCards({
  variant = "landing",
}: FMEntryPathCardsProps) {
  const [resumeState, setResumeState] = useState<ResumeState>({
    status: "loading",
  });

  useEffect(() => {
    let isMounted = true;

    async function hydrateEntryState() {
      await hydrateDraftsForAuthenticatedUser();

      if (!isMounted) {
        return;
      }

      const savedState = parseJson<SavedStateRecord>(
        loadScopedStorageValue(STATE_STORAGE_KEY),
      );
      const savedIntake = parseJson<SavedIntakeRecord>(
        loadScopedStorageValue(INTAKE_STORAGE_KEY),
      );
      const structuredDraft = loadStructuredIntakeDraft();
      const updatedAt = formatUpdatedAt(
        savedState?.createdAt ?? savedIntake?.createdAt ?? null,
      );

      if (savedState?.focus || savedState?.plan?.length) {
        const nextMove =
          savedState.firstAssignment ?? savedState.plan?.[0] ?? "your next move";

        setResumeState({
          actionHref: "/dashboard",
          actionLabel: "Resume dashboard",
          secondaryHref: "/proof",
          secondaryLabel: "Open proof",
          status: "resume",
          summary: `${savedState.focus ?? "Your last plan is still here."} Next move: ${nextMove}.`,
          title: "Pick up where you left off.",
          updatedAt,
        });
        return;
      }

      if (hasStructuredDraft(structuredDraft) || savedIntake?.focus) {
        const mainGoal =
          structuredDraft.mainGoal || savedIntake?.focus || "your intake draft";

        setResumeState({
          actionHref: "/intake/structured",
          actionLabel: "Continue intake",
          secondaryHref: "/intro",
          secondaryLabel: "Review intro",
          status: "draft",
          summary: `${mainGoal} is already in progress. Finish shaping it and we will turn it into a cleaner plan.`,
          title: "Your draft is waiting.",
          updatedAt,
        });
        return;
      }

      setResumeState({ status: "empty" });
    }

    void hydrateEntryState();

    return () => {
      isMounted = false;
    };
  }, []);

  const introLabel =
    variant === "landing" ? "Take the next clean step" : "Start clean or jump back in";
  const introTitle =
    variant === "landing"
      ? "Get the frame if you need it, or jump back into the work."
      : "The intro should explain the system without trapping people in it.";
  const introBody =
    variant === "landing"
      ? "After you understand what FM helps protect and organize, choose the shortest honest path forward."
      : "Use the overview if you need the frame again. If you already started, take the shortest honest path back to the work.";
  const newUserPrimaryHref = variant === "landing" ? "/intro" : "/intake";
  const newUserPrimaryLabel =
    variant === "landing" ? "Open intro" : "Start intake";
  const newUserSecondaryHref = variant === "landing" ? "/intake" : "/";
  const newUserSecondaryLabel =
    variant === "landing" ? "Start intake" : "Back to landing";

  return (
    <section
      className="rounded-[1.9rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30 sm:p-8"
      id={variant === "landing" ? "choose-path" : undefined}
    >
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
          {introLabel}
        </p>
        <h2 className="mt-3 text-2xl font-black leading-tight text-white sm:text-3xl">
          {introTitle}
        </h2>
        <p className="mt-3 text-sm leading-6 text-white/65">{introBody}</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="rounded-[1.6rem] border border-white/10 bg-black/35 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/45">
            First time here
          </p>
          <h3 className="mt-3 text-2xl font-black text-white">
            Start with the frame, then build the record.
          </h3>
          <p className="mt-3 text-sm leading-6 text-white/70">
            See what Felon&apos;s Melon is doing, then move straight into intake when
            you&apos;re ready.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["See the system", "Start intake", "Build proof"].map((chip) => (
              <span
                className="rounded-full border border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55"
                key={chip}
              >
                {chip}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex items-center justify-center rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#00e63a]"
              href={newUserPrimaryHref}
            >
              {newUserPrimaryLabel}
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#00ff41]"
              href={newUserSecondaryHref}
            >
              {newUserSecondaryLabel}
            </Link>
          </div>
        </article>

        <article className="rounded-[1.6rem] border border-[#00ff41]/20 bg-[#111318] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
            Returning user
          </p>
          {resumeState.status === "loading" ? (
            <div className="mt-3 space-y-3" role="status">
              <div className="h-4 w-36 animate-pulse rounded bg-white/10" />
              <div className="h-4 w-full animate-pulse rounded bg-white/10" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-white/10" />
            </div>
          ) : resumeState.status === "empty" ? (
            <>
              <h3 className="mt-3 text-2xl font-black text-white">
                No saved progress found on this device yet.
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/75">
                Once you start, this lane becomes the quick way back to your plan,
                proof, and intake drafts.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  className="inline-flex items-center justify-center rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#00e63a]"
                  href="/intake"
                >
                  Start now
                </Link>
                <Link
                  className="inline-flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30"
                  href="/intro"
                >
                  See intro
                </Link>
              </div>
            </>
          ) : (
            <>
              <h3 className="mt-3 text-2xl font-black text-white">
                {resumeState.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/75">
                {resumeState.summary}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-[#00ff41]/20 bg-black/25 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e8c96d]">
                  {resumeState.status === "resume" ? "Plan saved" : "Draft waiting"}
                </span>
                {resumeState.updatedAt ? (
                  <span className="rounded-full border border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
                    Updated {resumeState.updatedAt}
                  </span>
                ) : null}
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  className="inline-flex items-center justify-center rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#00e63a]"
                  href={resumeState.actionHref}
                >
                  {resumeState.actionLabel}
                </Link>
                <Link
                  className="inline-flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30"
                  href={resumeState.secondaryHref}
                >
                  {resumeState.secondaryLabel}
                </Link>
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
