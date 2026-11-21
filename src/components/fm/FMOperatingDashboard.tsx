"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getDashboardCoach } from "../../lib/fm-coaches";
import { getBestNextAction } from "../../lib/fm-priority";
import { loadFMUserProfile } from "../../lib/fm-profile-storage";
import { buildFMProofEngineResult } from "../../lib/fm-proof-engine";
import { trackTodayOneMoveCompleted } from "../../lib/fm-reset-outcome-wiring";
import {
  hydrateDraftsForAuthenticatedUser,
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "../../lib/fm-user-scope";
import { generateIntegrityHash } from "../../lib/fmkb-integrity";
import {
  createReferralForUser,
  getReferral,
  incrementReferralCount,
} from "../../lib/fmkb-referrals";
import {
  checkDailySessionLimit,
  evaluateSessionIntegrity,
} from "../../lib/fmkb-security";
import {
  fetchUserPlan,
  getCachedUserPlan,
  type PlanStatus,
} from "../../lib/fmkb-subscription";
import { createVerificationRecord } from "../../lib/fmkb-verification";
import {
  getSecurityEvents,
  getVerificationRecords,
  saveSecurityEvent,
  saveSensitiveBlob,
  saveVerificationRecord,
} from "../../lib/fmkb-storage";
import { saveVerificationRecordToDatabase } from "../../lib/fmkb-verification-db";
import { getSupabaseUserId } from "../../lib/supabase";
import {
  getRecordContextCompletion,
  loadRecordContextData,
  markRecordContextIntroduced,
} from "../../lib/record-context-storage";
import { hasSupportPacketContent, loadSupportPacketData } from "../../lib/support-packet-storage";
import type { Referral } from "../../types/fmkb-referral";
import type { VerificationRecord } from "../../types/fmkb-verification";
import { FMCoachesButton } from "../coaches/FMCoachesButton";
import FMProductShell from "./FMProductShell";
import { FMLockedAction, FMMetaPill, FMPanel, FMPanelHeader } from "./FMProductPrimitives";
import { getEffectivePlanStatus, hasFMPremiumAccess } from "../../lib/fm-access";

type IntakeRecord = {
  obstacles: string[];
  focus: string;
  plan: string[];
  coreGoals?: string[];
  createdAt: string;
  coherence?: number;
  risk?: number;
  state?: string;
};

type HistoryPoint = IntakeRecord & {
  timestamp: number;
  coherence: number;
  risk: number;
  state: string;
};

type ReadinessProfile = {
  label: string;
  value: string;
  tone: "green" | "yellow" | "blue" | "violet" | "neutral";
};

const STORAGE_KEY = "fm-intake";
const STATE_KEY = "fm-state";
const HISTORY_KEY = "fm-history";
const COMPLETED_KEY = "fm-completed";
const DAY_IN_SECONDS = 24 * 60 * 60;

function safeParse<T>(raw: string | null): T | null {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function getScoreTone(score: number) {
  if (score >= 82) {
    return "text-emerald-200";
  }

  if (score >= 68) {
    return "text-[#e8c96d]";
  }

  return "text-sky-200";
}

function getProofScore(items: ReturnType<typeof buildFMProofEngineResult>["items"]) {
  if (!items.length) {
    return 41;
  }

  const total = items.reduce((sum, item) => sum + (item.proofScore?.overall ?? 45), 0);
  return Math.round(total / items.length);
}

function buildReadinessProfile(display: IntakeRecord | null, hasSupportPacketDraft: boolean): ReadinessProfile[] {
  const source = `${display?.focus ?? ""} ${(display?.obstacles ?? []).join(" ")}`.toLowerCase();

  return [
    {
      label: "Work",
      value:
        source.includes("job") || source.includes("work") || source.includes("employer")
          ? "Active focus"
          : hasSupportPacketDraft
            ? "Profile started"
            : "Needs detail",
      tone: source.includes("job") || source.includes("work") ? "green" : "blue",
    },
    {
      label: "Housing",
      value: source.includes("housing") || source.includes("rent") ? "In review" : "Not logged",
      tone: source.includes("housing") || source.includes("rent") ? "yellow" : "neutral",
    },
    {
      label: "Legal",
      value:
        source.includes("court") || source.includes("probation") || source.includes("parole")
          ? "Document"
          : "Stable",
      tone: source.includes("court") || source.includes("probation") ? "yellow" : "green",
    },
    {
      label: "Support",
      value: source.includes("support") || source.includes("family") ? "Visible" : "Add network",
      tone: source.includes("support") || source.includes("family") ? "violet" : "neutral",
    },
  ];
}

export default function FMOperatingDashboard() {
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [display, setDisplay] = useState<IntakeRecord | null>(null);
  const [current, setCurrent] = useState<HistoryPoint | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [completed, setCompleted] = useState<boolean[]>([]);
  const [latestVerification, setLatestVerification] = useState<VerificationRecord | null>(null);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [referral, setReferral] = useState<Referral | null>(null);
  const [userName, setUserName] = useState("Member");
  const [notice, setNotice] = useState("");
  const [, bumpProofVersion] = useState(0);
  const [hasSupportPacketDraft, setHasSupportPacketDraft] = useState(false);
  const [recordCompletion, setRecordCompletion] = useState({ completed: 0, total: 6, isComplete: false });

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser().then((userId) => {
      setAuthUserId(userId);
      const profile = loadFMUserProfile();
      setUserName(profile.preferredName || profile.fullName?.split(" ")[0] || "Member");

      const storedState = safeParse<HistoryPoint>(loadScopedStorageValue(STATE_KEY));
      const storedIntake = safeParse<IntakeRecord>(loadScopedStorageValue(STORAGE_KEY));
      const storedHistory = safeParse<HistoryPoint[]>(loadScopedStorageValue(HISTORY_KEY)) ?? [];
      const storedCompleted = safeParse<boolean[]>(loadScopedStorageValue(COMPLETED_KEY)) ?? [];
      const context = markRecordContextIntroduced(loadRecordContextData());
      const packetData = loadSupportPacketData();

      setCurrent(storedState);
      setDisplay(storedState ?? storedIntake);
      setHistory(storedHistory);
      setCompleted(storedCompleted);
      setLatestVerification(getVerificationRecords().at(-1) ?? null);
      setReferral(userId ? getReferral(userId) ?? null : null);
      setHasSupportPacketDraft(hasSupportPacketContent(packetData));
      setRecordCompletion(getRecordContextCompletion(context));
      void fetchUserPlan().then(setPlanStatus);
    });
  }, []);

  const proof = buildFMProofEngineResult();
  const referralsCount = referral?.referralsCount ?? 0;
  const accessState = { planStatus, referralsCount };
  const premiumUnlocked = hasFMPremiumAccess(accessState);
  const effectivePlanStatus = getEffectivePlanStatus(accessState);
  const proofScore = getProofScore(proof.items);
  const verificationRatio = proof.summary.totalItems
    ? Math.round((proof.summary.verifiedItems / proof.summary.totalItems) * 100)
    : 0;
  const completedCount = completed.filter(Boolean).length;
  const activeDays = Math.max(history.length, completedCount, latestVerification ? 1 : 0);
  const narrativeRatio = recordCompletion.total
    ? recordCompletion.completed / recordCompletion.total
    : 0;
  const bestAction = display?.plan?.length
    ? getBestNextAction({
        plan: display.plan,
        completed,
        current,
        secondsRemaining: DAY_IN_SECONDS,
      })
    : null;
  const coach = getDashboardCoach({
    proofScore,
    narrativeCompletionRatio: narrativeRatio,
    hasRecentVerification: Boolean(latestVerification),
  });
  const readiness = buildReadinessProfile(display, hasSupportPacketDraft);

  const toggleComplete = async (index: number) => {
    if (!display?.plan?.[index]) {
      return;
    }

    const updated = [...completed];
    const wasComplete = updated[index];
    updated[index] = !updated[index];
    setCompleted(updated);
    saveScopedStorageValue(COMPLETED_KEY, JSON.stringify(updated));

    if (wasComplete || !updated[index]) {
      bumpProofVersion((value) => value + 1);
      return;
    }

    const limitCheck = checkDailySessionLimit(
      getSecurityEvents().map((event) => ({ createdAt: event.createdAt })),
    );

    if (!limitCheck.allowed) {
      setNotice("Daily proof limit reached for this prototype.");
      return;
    }

    const sessionId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const assignment = display.plan[index];
    const verificationCode = crypto.randomUUID().slice(0, 8).toUpperCase();
    const userId = (await getSupabaseUserId()) ?? "draft-local";
    const evaluation = evaluateSessionIntegrity({
      isTooShort: false,
      isDuplicate: false,
    });
    const integrityHash = await generateIntegrityHash({
      userId,
      sessionId,
      eventType: "verification",
      createdAt,
      assignmentId: `assignment-${index}`,
      verificationCode,
    });
    const verification = createVerificationRecord({
      sessionId,
      userId,
      verificationLevel: "timestamp",
      integrityStatus: evaluation.integrityStatus,
      integrityHash,
      moduleName: "Dashboard action",
      assignment,
      assignmentId: `assignment-${index}`,
      status: "completed",
      reason: evaluation.reason,
      code: verificationCode,
      createdAt,
    });

    saveVerificationRecord(verification);
    const syncedRecord =
      userId !== "draft-local" ? await saveVerificationRecordToDatabase(verification) : null;
    const databaseRecord = syncedRecord ?? verification;
    saveSecurityEvent({
      id: crypto.randomUUID(),
      eventType: "assignment",
      sessionId: databaseRecord.sessionId,
      createdAt: databaseRecord.createdAt,
      integrityStatus: databaseRecord.integrityStatus,
      reason: databaseRecord.reason,
    });
    saveSensitiveBlob(`proof:${databaseRecord.code}`, {
      assignment,
      state: display.state,
      focus: display.focus,
    });
    void trackTodayOneMoveCompleted({
      actionIndex: index,
      assignmentId: `assignment-${index}`,
      planId: display.createdAt,
    });
    setLatestVerification(databaseRecord);
    setNotice(syncedRecord ? "Receipt recorded and synced." : "Receipt recorded locally.");
    bumpProofVersion((value) => value + 1);
  };

  const handleGenerateReferral = () => {
    if (!authUserId) {
      setNotice("Sign in first to attach referrals to your account.");
      return;
    }

    setReferral(createReferralForUser(authUserId));
  };

  const handleSimulateReferral = () => {
    if (!authUserId) {
      setNotice("Sign in first to attach referrals to your account.");
      return;
    }

    const activeReferral = referral ?? createReferralForUser(authUserId);
    setReferral(incrementReferralCount(activeReferral.code) ?? activeReferral);
  };

  return (
    <FMProductShell
      description="Stack receipts, shape the story, and keep the private machinery organized without turning progress into noise."
      planStatus={planStatus}
      referralsCount={referralsCount}
      rightSlot={
        <div className="grid gap-2 sm:grid-cols-2">
          <Link
            className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-center text-sm font-black text-black"
            href="/proof"
          >
            Open PROOF
          </Link>
          <Link
            className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-center text-sm font-semibold text-white"
            href="/narrative"
          >
            Shape narrative
          </Link>
        </div>
      }
      title={`Welcome back, ${userName}.`}
      userName={userName}
    >
      <div className="mb-4">
        <FMCoachesButton />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr_0.75fr]">
        <FMPanel className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--fm-melon)]">
                Proof Score
              </p>
              <p className={`mt-3 text-6xl font-black tracking-tight ${getScoreTone(proofScore)}`}>
                {proofScore}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Updated {new Date().toLocaleDateString()} from tracked receipts.
              </p>
            </div>
            <div
              className="grid h-28 w-28 place-items-center rounded-full border border-[var(--fm-border)]"
              style={{
                background: `conic-gradient(var(--fm-melon) ${proofScore * 3.6}deg, rgba(255,255,255,0.06) 0deg)`,
              }}
            >
              <div className="grid h-20 w-20 place-items-center rounded-full bg-[var(--fm-surface)] text-sm font-black text-white">
                FM
              </div>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-2xl font-black text-white">{proof.summary.totalItems}</p>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Records</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{proof.summary.strongItems}</p>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Strong signals</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{proof.summary.verifiedItems}</p>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Verified</p>
            </div>
          </div>
        </FMPanel>

        <FMPanel className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--fm-melon)]">
            Verification Ratio
          </p>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-5xl font-black text-white">{verificationRatio}%</p>
              <p className="mt-2 text-sm text-slate-500">
                {proof.summary.verifiedItems} of {Math.max(proof.summary.totalItems, 1)} actions verified.
              </p>
            </div>
            <FMMetaPill tone={verificationRatio >= 70 ? "green" : "yellow"}>
              {verificationRatio >= 70 ? "Credible" : "Build ratio"}
            </FMMetaPill>
          </div>
          <div className="mt-5 h-2 rounded-sm bg-white/5">
            <div
              className="h-full rounded-sm bg-[var(--fm-green)]"
              style={{ width: `${verificationRatio}%` }}
            />
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Verified receipts carry more weight in employer, landlord, and packet-facing outputs.
          </p>
        </FMPanel>

        <FMPanel className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--fm-melon)]">
            Progress Streak
          </p>
          <p className="mt-4 text-5xl font-black text-white">{activeDays}</p>
          <p className="mt-2 text-sm text-slate-500">active proof days</p>
          <div className="mt-5 grid grid-cols-7 gap-1">
            {Array.from({ length: 21 }).map((_, index) => (
              <div
                className={`h-6 rounded-sm border ${
                  index < activeDays
                    ? "border-emerald-400/25 bg-emerald-400/20"
                    : "border-[var(--fm-border)] bg-white/[0.03]"
                }`}
                key={index}
              />
            ))}
          </div>
        </FMPanel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Next Action"
            title={bestAction ? "Highest-priority move" : "Start the record"}
            description={
              bestAction
                ? "Finish one concrete action and convert it into a receipt."
                : "Complete intake or add a proof item to start building the ledger."
            }
          />
          <div className="p-4">
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
              <p className="text-lg font-black text-white">
                {bestAction?.task ?? "Answer intake and create the first plan."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {bestAction ? (
                  <button
                    className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                    onClick={() => toggleComplete(bestAction.index)}
                    type="button"
                  >
                    Mark complete and create receipt
                  </button>
                ) : (
                  <Link
                    className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                    href="/intake"
                  >
                    Start with Sparky
                  </Link>
                )}
                <Link
                  className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
                  href="/event-ledger"
                >
                  View ledger
                </Link>
              </div>
              {notice ? <p className="mt-3 text-sm text-[#e8c96d]">{notice}</p> : null}
            </div>
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Recent Verified Actions"
            right={<FMMetaPill tone="green">Ledger</FMMetaPill>}
            title="Receipts, not vibes"
            description="Dated activity with verification state, proof weight, and packet usefulness."
          />
          <div className="divide-y divide-[var(--fm-border)]">
            {proof.items.slice(0, 5).map((item) => (
              <div className="grid gap-3 p-4 md:grid-cols-[8rem_1fr_auto]" key={item.id}>
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {item.chronologyLabel}
                </p>
                <div>
                  <p className="text-sm font-black text-white">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">{item.summary}</p>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                    {item.verificationHooks?.statusLabel ?? item.verificationStatus}
                  </p>
                </div>
                <FMMetaPill tone={item.proofStrength === "high" || item.proofStrength === "strong" ? "green" : "neutral"}>
                  {item.proofStrength}
                </FMMetaPill>
              </div>
            ))}
            {!proof.items.length ? (
              <div className="p-4 text-sm text-slate-400">
                No receipts yet. Complete one action to create the first ledger entry.
              </div>
            ) : null}
          </div>
        </FMPanel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {[
          {
            label: "PROOF",
            href: "/proof",
            tone: "green" as const,
            title: "What the world can see",
            stat: `${proof.summary.totalItems} receipts`,
            body: "FM score, verification ratio, ledger, packet previews, certificates, and employer or landlord-safe proof outputs.",
            locked: false,
          },
          {
            label: "NARRATIVE",
            href: "/narrative",
            tone: "blue" as const,
            title: "How the story is shaped",
            stat: `${recordCompletion.completed}/${recordCompletion.total} context steps`,
            body: "Personal statement, reference letter, scenario-based rewriting, work-readiness, housing-readiness, and packet composition.",
            locked: false,
          },
          {
            label: "FM TOOLS",
            href: "/fm-tools",
            tone: "teal" as const,
            title: "Private deeper machinery",
            stat: "4 tool lanes",
            body: "Step work, journals, recovery utilities, checklists, and private workflows that may stay private or feed proof later.",
            locked: false,
          },
        ].map((module) => (
          <Link
            className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
            href={module.href}
            key={module.label}
          >
            <FMMetaPill tone={module.tone}>{module.label}</FMMetaPill>
            <h2 className="mt-4 text-xl font-black text-white">{module.title}</h2>
            <p className="mt-2 text-sm font-semibold text-[#e8c96d]">{module.stat}</p>
            <p className="mt-3 text-sm leading-6 text-slate-400">{module.body}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Current Coach"
            right={<FMMetaPill tone={coach.isVisitor ? "melon" : "blue"}>{coach.isVisitor ? "Visitor" : "Active"}</FMMetaPill>}
            title={`${coach.name} / ${coach.role}`}
            description={coach.specialty}
          />
          <div className="grid gap-4 p-4 sm:grid-cols-[7rem_1fr]">
            <div
              className="grid aspect-square place-items-center rounded-lg border text-2xl font-black"
              style={{ borderColor: `${coach.color}55`, background: `${coach.color}18`, color: coach.color }}
            >
              {coach.portraitInitials}
            </div>
            <div>
              <p className="text-sm leading-6 text-slate-400">{coach.milestoneTrigger}</p>
              <p className="mt-3 text-sm text-slate-500">Voice: {coach.voiceStyle}</p>
              <Link
                className="mt-4 inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
                href="/coaches"
              >
                Open coach detail
              </Link>
            </div>
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Readiness Foundation"
            title="Profile signals"
            description="These are the data lanes PROOF, NARRATIVE, coaches, and future scenario writing can use."
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {readiness.map((item) => (
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={item.label}>
                <FMMetaPill tone={item.tone}>{item.label}</FMMetaPill>
                <p className="mt-4 text-lg font-black text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </FMPanel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_0.8fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Premium Value Visible"
            title="Free can see the system. Outputs unlock with Pro or 5 referrals."
            description="Preview proof packets, scenario rewrites, and premium exports before unlocking final generation, PDF, and packet output actions."
          />
          <div className="grid gap-4 p-4 lg:grid-cols-3">
            <FMLockedAction unlocked={premiumUnlocked}>
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-sm font-black text-white">Premium proof packet</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Employer-safe and landlord-safe packet layouts.
                </p>
              </div>
            </FMLockedAction>
            <FMLockedAction unlocked={premiumUnlocked}>
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-sm font-black text-white">Scenario narrative engine</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Advanced transformations, copies, saves, and packet use.
                </p>
              </div>
            </FMLockedAction>
            <FMLockedAction unlocked={premiumUnlocked}>
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                <p className="text-sm font-black text-white">PDF-ready outputs</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Premium exports stay locked until the account unlocks.
                </p>
              </div>
            </FMLockedAction>
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Quick Access"
            title="Operating lanes"
            description={`Effective access: ${effectivePlanStatus.toUpperCase()}`}
          />
          <div className="grid gap-2 p-4">
            {[
              ["Event Ledger", "/event-ledger"],
              ["Support Packet", "/support-packet"],
              ["HyperJobs", "/hyperjobs"],
              ["Certificate / Proof Variants", "/certificate"],
              ["Resources", "/resources"],
              ["Learning & Markets", "/learning-markets"],
            ].map(([label, href]) => (
              <Link
                className="rounded-md border border-[var(--fm-border)] bg-black/20 px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-accent)]"
                href={href}
                key={href}
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-xs font-semibold text-slate-300"
                onClick={handleGenerateReferral}
                type="button"
              >
                Generate referral
              </button>
              <button
                className="rounded-md border border-[var(--fm-border)] px-3 py-2 text-xs font-semibold text-slate-300"
                onClick={handleSimulateReferral}
                type="button"
              >
                Simulate referral
              </button>
            </div>
          </div>
        </FMPanel>
      </div>

      <FMPanel className="mt-4">
        <FMPanelHeader
          eyebrow="Active Plan"
          title="Tracked actions"
          description="Checking off an action creates a timestamped proof record and keeps the ledger moving."
        />
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {display?.plan?.length ? (
            display.plan.map((item, index) => (
              <label
                className="flex min-h-24 items-start gap-3 rounded-lg border border-[var(--fm-border)] bg-black/25 p-4"
                key={`${item}-${index}`}
              >
                <input
                  checked={completed[index] || false}
                  className="mt-1 h-4 w-4 accent-[var(--fm-melon)]"
                  onChange={() => toggleComplete(index)}
                  type="checkbox"
                />
                <span className={completed[index] ? "text-sm leading-6 text-slate-500 line-through" : "text-sm leading-6 text-white"}>
                  {item}
                </span>
              </label>
            ))
          ) : (
            <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4 text-sm text-slate-400">
              Complete intake to generate your first plan.
            </div>
          )}
        </div>
      </FMPanel>
    </FMProductShell>
  );
}
