"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_USER_SESSION_CONTEXT,
  FM_LANE_META,
  buildDashboardAreaTilesFromTriage,
  loadClientSessionContext,
  loadInterviewPrecheckedAreas,
  loadTriageSelections,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
  type DashboardAreaTile,
  type FMLane,
  type UserSessionContext,
} from "../../../lib/fm-master-flow";
import { getRecruiterUnlockStatus } from "../../../lib/fmScore";
import {
  DEFAULT_SPARKY_CONTEXT_INDEX,
  SPARKY_GOAL_ALIGNMENT_DIRECTIVE,
  evaluateSparkyGoalAlignment,
} from "../../../lib/coaches/sparky-goal-alignment";
import {
  HONESTY_ATTESTATION_TEXT,
  evaluateHonestyMetricRecalibration,
} from "../../../lib/fm-honesty-score";
import {
  buildKinloaStagingManifest,
  promoteKinloaStagingToPrimaryDrive,
  verifyWhiteLabelLetterAgainstLegwork,
} from "../../../lib/intake/kinloa-gdrive-bridge";
import ThreeColumnMembraneDashboard from "../ThreeColumnMembraneDashboard";
import TreatmentScheduleJuggler from "../TreatmentScheduleJuggler";
import AntigravityFunDeck from "../AntigravityFunDeck";

type NavItem = { label: string; href: string; active?: boolean };

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", active: true },
  { label: "God's Eye Command", href: "/app/gods-eye" },
  { label: "Character Dossier", href: "/app/dossier" },
  { label: "Intake Triage (100)", href: "/start/triage" },
  { label: "$79 Narrative Kit", href: "/kit" },
  { label: "Founder Manifesto", href: "/manifesto" },
  { label: "Recruiter Gate (90d)", href: "/app/recruiter-gate" },
  { label: "Safety Gate (Gabriel)", href: "/app/safety-gate" },
  { label: "Consent Gate", href: "/auth/consent" },
  { label: "Job Engine", href: "/job-engine" },
  { label: "Modules (14 FM Work)", href: "/modules" },
  { label: "Proof & Narrative", href: "/proof" },
  { label: "Coaches", href: "/coaches" },
  { label: "Support Packet", href: "/support-packet" },
  { label: "Check-In", href: "/app/checkin" },
  { label: "Settings", href: "/settings" },
];

const FRICTION_MOTIVATION_BY_LANE: Record<
  FMLane,
  { normalTitle: string; normalAction: string; badDayTitle: string; badDayAction: string }
> = {
  fresh_start: {
    normalTitle: "Lock down one foundational document or stability contact today.",
    normalAction: "Verify ID / 72-Hour Checklist item (+1 Proof Receipt)",
    badDayTitle: "Just stay safe and keep your phone charged tonight.",
    badDayAction: "Log 30-second survival check-in",
  },
  rebuild: {
    normalTitle: "6:33 PM Sundown Check: Protect your routine before the evening drift.",
    normalAction: "Complete Clean Evening Check-In (+1 Streak Day)",
    badDayTitle: "High friction detected. Drop the heavy list—just protect your clean streak.",
    badDayAction: "Confirm clean status & rest",
  },
  court_prep: {
    normalTitle: "Judges and POs respect documented consistency over promises.",
    normalAction: "Add 1 verified timeline fact to your Court Proof Binder",
    badDayTitle: "Don't stress the whole case tonight. Save one piece of paperwork.",
    badDayAction: "Log 1 compliance check-in",
  },
  employment: {
    normalTitle: "Nikola Lane: Every clean check-in moves you closer to the 90-day Recruiter Unlock.",
    normalAction: "Log work readiness & shift availability (+1 Streak Day)",
    badDayTitle: "Job searches are exhausting. Take the pressure off and log one micro-step.",
    badDayAction: "Confirm availability status only",
  },
  debt_relief: {
    normalTitle: "Cover rent, food, and transit first. Everything else gets organized step by step.",
    normalAction: "Review monthly pressure priority (Private Planning Mode)",
    badDayTitle: "Financial stress spikes at night. Pause the math—your roof and food come first.",
    badDayAction: "Log low-pressure check-in",
  },
};

const MODULES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"] as const;
const CORE_COMPLETED = 3;

const RECENT_CHANGES = [
  { text: "+3 FM Score", accent: "green" as const },
  { text: "New proof receipt verified", accent: "gold" as const },
  { text: "Module A advanced", accent: "green" as const },
];

const DESTINATION_BADGES = [
  { label: "Tbilisi Remote Income", progress: 68 },
  { label: "Stable Housing", progress: 74 },
  { label: "Employer-Ready Packet", progress: 82 },
];

function MelonLogo() {
  return (
    <div className="flex items-center gap-3">
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="17" fill="#0a0f0a" stroke="#1a3d1a" strokeWidth="1.5" />
        <path d="M6 22 A12 12 0 0 1 30 22 Z" fill="#00FF41" opacity="0.9" />
        <path d="M10.5 21 A7.5 7.5 0 0 1 25.5 21 Z" fill="#ff5a7a" opacity="0.85" />
        <path d="M6 22 A12 12 0 0 1 30 22" stroke="#00FF41" strokeWidth="2" fill="none" />
        <ellipse cx="13" cy="20" rx="1.1" ry="1.6" fill="#0a0f0a" />
        <ellipse cx="18" cy="19" rx="1.1" ry="1.6" fill="#0a0f0a" />
        <ellipse cx="23" cy="20" rx="1.1" ry="1.6" fill="#0a0f0a" />
      </svg>
      <span className="text-[15px] font-semibold tracking-[0.06em] text-white">
        Felons Melon
      </span>
    </div>
  );
}

function ScoreRing({ score, max = 100 }: { score: number; max?: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / max) * circumference;

  return (
    <svg width="96" height="96" viewBox="0 0 96 96" className="shrink-0">
      <circle
        cx="48"
        cy="48"
        r={radius}
        fill="none"
        stroke="#1e2e1e"
        strokeWidth="8"
      />
      <circle
        cx="48"
        cy="48"
        r={radius}
        fill="none"
        stroke="#00FF41"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${progress} ${circumference}`}
        transform="rotate(-90 48 48)"
      />
      <text
        x="48"
        y="44"
        textAnchor="middle"
        fill="#00FF41"
        fontSize="26"
        fontWeight="700"
        fontFamily="var(--font-fm-body), Inter, sans-serif"
      >
        {score}
      </text>
      <text
        x="48"
        y="60"
        textAnchor="middle"
        fill="#6b7a6b"
        fontSize="10"
        fontWeight="500"
        fontFamily="var(--font-fm-body), Inter, sans-serif"
      >
        / {max}
      </text>
    </svg>
  );
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 max-w-full rounded-2xl border border-[#1e2a1e] bg-[#111811] p-5 md:p-7 ${className}`}
    >
      {children}
    </div>
  );
}

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a8a7a]">
      {children}
    </p>
  );
}

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#1a241a]">
      <div
        className="h-full rounded-full bg-[#00FF41] transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function UserAvatar() {
  return (
    <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#2a3a2a] bg-[#1a241a]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="8" r="4" stroke="#c8d4c8" strokeWidth="1.5" />
        <path
          d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"
          stroke="#c8d4c8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M8 11c0.5 1 1.5 1.5 2.5 1"
          stroke="#c8d4c8"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M16 11c-0.5 1-1.5 1.5-2.5 1"
          stroke="#c8d4c8"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff4d4d] ring-2 ring-[#111811]" />
      <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full bg-[#FFD046] ring-2 ring-[#111811]" />
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#00FF41] ring-2 ring-[#111811]" />
    </div>
  );
}

function ScoreSummary({ showMomentumNote = true }: { showMomentumNote?: boolean }) {
  return (
    <div className="flex items-center gap-5">
      <ScoreRing score={82} />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7a8a7a]">
          FM Score
        </p>
        <span className="mt-1.5 inline-flex items-center rounded-md bg-[#00FF41]/12 px-2.5 py-1 text-[11px] font-semibold text-[#00FF41]">
          LAST 7 DAYS +3
        </span>
        {showMomentumNote && (
          <p className="mt-2 max-w-[220px] text-[13px] leading-snug text-[#9aab9a]">
            Strong momentum — keep the proof building.
          </p>
        )}
      </div>
    </div>
  );
}

function UserMiniCard({
  displayName,
  userEmail,
}: {
  displayName: string;
  userEmail?: string;
}) {
  return (
    <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-4">
      <p className="text-[13px] font-semibold text-white">{displayName}</p>
      {userEmail && (
        <p className="mt-1 max-w-[180px] truncate text-[11px] text-[#5a6a5a]">
          {userEmail}
        </p>
      )}
      <p className="mt-3 text-[12px] font-medium text-[#00FF41]">
        FM Member
      </p>
    </div>
  );
}

type FMDesktopDashboardProps = {
  displayName?: string;
  userEmail?: string;
  initialSessionContext?: UserSessionContext;
  onSignOut?: () => void;
};

export default function FMDesktopDashboard({
  displayName = "FM Member",
  userEmail,
  initialSessionContext,
  onSignOut,
}: FMDesktopDashboardProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionCtx, setSessionCtx] = useState<UserSessionContext>(
    initialSessionContext ?? DEFAULT_USER_SESSION_CONTEXT,
  );
  const [checkinCompletedToday, setCheckinCompletedToday] = useState(false);
  const [areaTiles, setAreaTiles] = useState<DashboardAreaTile[]>([]);
  const [completedAreaIds, setCompletedAreaIds] = useState<string[]>([]);
  const [goalAlignmentPrompt, setGoalAlignmentPrompt] = useState(
    "I miss my wife. Help me write her a letter explaining how much I've changed.",
  );
  const [honestyFormSigned, setHonestyFormSigned] = useState(true);
  const [honestySignatureName, setHonestySignatureName] = useState(displayName || "Member Verified");
  const [outboundLetterDraft, setOutboundLetterDraft] = useState(
    "In February 2024 I entered a guilty plea to an amended misdemeanor, completed my supervision requirements, and have maintained 100% shift attendance.",
  );

  const legworkAndHonestyGate = useMemo(() => {
    const manifest = buildKinloaStagingManifest({
      manifestId: "ut-docket-legwork-24-cr-00814",
      userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
      rateLimitMs: 1200,
      respectRobots: true,
      commercialUseAllowedBySourceTos: true,
      scrapedAtIso: "2026-11-21T12:00:00Z",
      items: [
        {
          itemId: "rec-ut-24-cr-00814",
          sourceId: "src-utah-courts-24-cr-00814",
          sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
          jurisdiction: "UT",
          docketOrCitationRef: "24-CR-00814",
          extractedTitle: "State v. Subject",
          extractedDispositionText: "Plea Guilty — Amended Reduced Disposition",
          eventDateIso: "2024-02-19",
          offenseClassText: "Class A Misdemeanor",
          rawHtmlSnippet: "<div>Plea Guilty</div>",
          containsHarvestedThirdPartyEmail: false,
          recommendedFreeKitCode: "FK1",
          placementTarget: "COLUMN_2_PUBLIC_SCAN_INDEX",
        },
      ],
    });
    const promoted = promoteKinloaStagingToPrimaryDrive(manifest, "2026-11-21T12:05:00Z");
    const legworkCheck = verifyWhiteLabelLetterAgainstLegwork({
      letter: {
        msgId: "msg-dashboard-preview",
        channel: "white_label_print_mail",
        senderUserId: sessionCtx.userId || "dashboard-operator",
        recipientName: "Hiring Manager / Court Review",
        recipientRelationship: "employer",
        subject: "Accountability & Work Readiness Disclosure",
        bodyText: outboundLetterDraft,
      },
      verifiedPlacementBundle: promoted.placementBundle!,
    });

    const metricEvaluation = evaluateHonestyMetricRecalibration({
      honestyScore: legworkCheck.allowWhiteLabelSend ? 88 : 35,
      checkinConsistencyScore: 92,
      atomStabilityScore: 86,
      goalCompletionScore: 88,
      legworkFabricationDetected: !legworkCheck.allowWhiteLabelSend,
      legworkDiscrepancyNotes: legworkCheck.discrepanciesRootedOut,
      attestation: {
        userId: sessionCtx.userId || "dashboard-operator",
        signed: honestyFormSigned,
        signedName: honestySignatureName,
        signedAtIso: "2026-11-21T12:00:00Z",
        attestationText: HONESTY_ATTESTATION_TEXT,
      },
    });

    return { legworkCheck, metricEvaluation };
  }, [honestyFormSigned, honestySignatureName, outboundLetterDraft, sessionCtx.userId]);

  const liveGoalAlignment = useMemo(
    () =>
      evaluateSparkyGoalAlignment({
        userMessage: goalAlignmentPrompt,
        userContext: {
          userId: sessionCtx.userId || "dashboard-operator",
          threeGoals: [
            "Stay out of prison and complete supervision cleanly",
            "Keep full-time shift work around my IOP schedule",
            "Rebuild long-term stability lawfully",
          ],
          threeObstacles: [
            "Loneliness late at night triggering impulsive decisions (#3487)",
            "Active no-contact court order restrictions (#4937)",
            "Tight court, UA, and treatment schedule",
          ],
        },
      }),
    [goalAlignmentPrompt, sessionCtx.userId],
  );

  useEffect(() => {
    const loaded = loadClientSessionContext(initialSessionContext);
    setSessionCtx(loaded);
    const savedNeeds = loadTriageSelections();
    const savedAreas = loadInterviewPrecheckedAreas();
    setAreaTiles(buildDashboardAreaTilesFromTriage(savedNeeds, savedAreas));
  }, [initialSessionContext]);

  const flow = useMemo(() => resolveNextUserFlow(sessionCtx), [sessionCtx]);
  const recruiterUnlock = useMemo(
    () => getRecruiterUnlockStatus(sessionCtx.cleanCheckinStreak, sessionCtx.fmScore),
    [sessionCtx.cleanCheckinStreak, sessionCtx.fmScore],
  );
  const laneMeta = FM_LANE_META[sessionCtx.lane];
  const motivation = FRICTION_MOTIVATION_BY_LANE[sessionCtx.lane];

  function updateContext(patch: Partial<UserSessionContext>) {
    const updated = saveClientSessionContextPatch(patch);
    setSessionCtx(updated);
    const nextFlow = resolveNextUserFlow(updated);
    if (
      nextFlow.targetState === "CORRUPTED_STATE_QUARANTINE" ||
      nextFlow.targetState === "CONSENT_GATE" ||
      nextFlow.targetState === "INTAKE_TRIAGE"
    ) {
      router.push(nextFlow.route);
    }
  }

  function handleCompleteDailyCheckin() {
    if (checkinCompletedToday) return;
    setCheckinCompletedToday(true);
    updateContext({
      cleanCheckinStreak: sessionCtx.cleanCheckinStreak + 1,
      fmScore: Math.min(100, sessionCtx.fmScore + 1),
    });
  }

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  const navLinks = (onNavigate?: () => void) =>
    NAV_ITEMS.map((item) => (
      <Link
        key={item.label}
        className={`block rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition ${
          item.active
            ? "bg-[#00FF41]/10 text-[#00FF41]"
            : "text-[#8a9a8a] hover:bg-[#111811] hover:text-[#c8d4c8]"
        }`}
        href={item.href}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
    ));

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0a0f0a] font-[family-name:var(--font-fm-body)] text-[#e8ece8]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#1a241a] bg-[#0a0f0a]/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <div className="flex h-16 items-center justify-between gap-3 px-4 md:h-[72px] md:px-8">
          <MelonLogo />

          <div className="hidden items-center gap-6 md:flex">
            <ScoreSummary showMomentumNote />
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <UserAvatar />
            <div className="hidden text-right lg:block">
              <p className="text-[14px] font-semibold text-white">{displayName}</p>
              <button
                className="mt-0.5 text-[12px] font-medium text-[#FFD046] transition hover:text-[#ffe36e]"
                type="button"
              >
                Request Phone #
              </button>
            </div>
            <button
              className="hidden rounded-lg border border-[#2a3a2a] px-4 py-2 text-[13px] font-medium text-[#9aab9a] transition hover:border-[#3a4a3a] hover:text-white md:block"
              onClick={onSignOut}
              type="button"
            >
              Sign out
            </button>
            <button
              aria-expanded={menuOpen}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a3a2a] text-[#c8d4c8] transition hover:border-[#3a4a3a] hover:text-white md:hidden"
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60"
            onClick={() => setMenuOpen(false)}
            type="button"
          />
          <div className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col justify-between overflow-y-auto border-r border-[#1a241a] bg-[#0a0f0a] px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
            <div>
              <div className="flex items-center justify-between">
                <MelonLogo />
                <button
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2a3a2a] text-[#9aab9a] transition hover:border-[#3a4a3a] hover:text-white"
                  onClick={() => setMenuOpen(false)}
                  type="button"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
              <nav className="mt-6 space-y-1">{navLinks(() => setMenuOpen(false))}</nav>
            </div>

            <div className="mt-8 space-y-3">
              <UserMiniCard displayName={displayName} userEmail={userEmail} />
              <button
                className="w-full rounded-lg border border-[#2a3a2a] px-4 py-2.5 text-[13px] font-medium text-[#9aab9a] transition hover:border-[#3a4a3a] hover:text-white"
                onClick={onSignOut}
                type="button"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-[72px] hidden h-[calc(100vh-72px)] w-[220px] shrink-0 flex-col justify-between border-r border-[#1a241a] bg-[#0a0f0a] px-4 py-8 md:flex">
          <nav className="space-y-1">{navLinks()}</nav>
          <UserMiniCard displayName={displayName} userEmail={userEmail} />
        </aside>

        {/* Main + Right sidebar */}
        <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:px-8 md:py-10 xl:flex-row xl:gap-8">
          <main className="flex min-w-0 flex-1 flex-col gap-4 md:gap-8">
            {/* Mobile FM Score card (ring lives in the header on md+) */}
            <Card className="flex items-center md:hidden">
              <ScoreSummary showMomentumNote />
            </Card>

            {/* MASTER UX FLOW STATE MACHINE HUD & MOTIVATION CORNER */}
            <section className="rounded-2xl border border-[#00FF41]/35 bg-[#0c140c] p-5 font-mono md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a281a] pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#00FF41]" />
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#00FF41]">
                    FLOW STATE: {flow.targetState}
                  </span>
                  <span className="rounded border border-white/15 bg-black/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-white">
                    COACH: {flow.activeCoach}
                  </span>
                  <span
                    className="rounded px-2.5 py-0.5 text-[11px] font-bold uppercase"
                    style={{
                      backgroundColor: `${laneMeta.badgeColor}18`,
                      color: laneMeta.badgeColor,
                    }}
                  >
                    LANE: {laneMeta.title}
                  </span>
                </div>

                {/* Friction / Bad Day Toggle + Safety Trigger */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateContext({ isBadDay: !sessionCtx.isBadDay })}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                      sessionCtx.isBadDay
                        ? "border-[#FFD046] bg-[#FFD046]/15 text-[#FFD046]"
                        : "border-[#2a3a2a] bg-[#080c08] text-[#9aab9a] hover:text-white"
                    }`}
                  >
                    {sessionCtx.isBadDay ? "⚡ Low-Energy Mode: ON" : "Low-Energy / Bad Day Mode"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateContext({ isCrisis: true, corruptedStateDetected: true })}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/20"
                  >
                    Safety Gate (Gabriel)
                  </button>
                </div>
              </div>

              {/* Dynamic Friction-Targeted Motivation Corner & Daily Check-In Loop */}
              <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.65fr]">
                <div className="font-sans">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00FF41]">
                    {flow.bannerMessage}
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                    {sessionCtx.isBadDay ? motivation.badDayTitle : motivation.normalTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#9aab9a]">
                    Active Lane:{" "}
                    <strong className="text-white">{laneMeta.title}</strong> ({laneMeta.subtitle})
                  </p>

                  {/* Per-User Adaptive Lane Switcher */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 font-mono">
                    {(Object.keys(FM_LANE_META) as FMLane[]).map((laneKey) => {
                      const active = sessionCtx.lane === laneKey;
                      return (
                        <button
                          key={laneKey}
                          type="button"
                          onClick={() => updateContext({ lane: laneKey })}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                            active
                              ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                              : "border-[#1e2e1e] bg-[#080c08] text-[#7a8a7a] hover:text-white"
                          }`}
                        >
                          {FM_LANE_META[laneKey].title}
                        </button>
                      );
                    })}
                    <Link
                      href="/start/triage"
                      className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] text-[#c8d4c8] hover:border-white/35 hover:text-white"
                    >
                      100-Item Triage →
                    </Link>
                  </div>
                </div>

                {/* Daily Check-In Loop Execution Box */}
                <div className="flex flex-col justify-between rounded-xl border border-[#1e2e1e] bg-[#080c08] p-4 font-sans">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#7a8a7a]">
                      <span>Daily Check-In Loop</span>
                      <span className="font-bold text-[#00FF41]">
                        Streak: {sessionCtx.cleanCheckinStreak}d
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#c8d4c8]">
                      {sessionCtx.isBadDay ? motivation.badDayAction : motivation.normalAction}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteDailyCheckin}
                    disabled={checkinCompletedToday}
                    className="mt-4 w-full rounded-xl bg-[#00FF41] px-4 py-3 font-mono text-xs font-black uppercase tracking-[0.12em] text-[#050805] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {checkinCompletedToday
                      ? "✓ Today's Check-In Logged"
                      : "Log Clean Check-In (+1 Streak) →"}
                  </button>
                </div>
              </div>

              {/* Recruiter Unlock Progress Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1a281a] pt-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold uppercase tracking-wider text-sky-300">
                    90-Day Recruiter Gate:
                  </span>
                  <span className="text-[#c8d4c8]">
                    {recruiterUnlock.unlocked
                      ? "UNLOCKED & VERIFIED"
                      : `${recruiterUnlock.currentStreak}/${recruiterUnlock.requiredStreak} clean days · FM Score ${recruiterUnlock.currentScore}/${recruiterUnlock.requiredScore}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-[#9aab9a]">
                    Batch Queue &amp; Kinloa GDrive Bridge:{" "}
                    <code className="text-[#00FF41]">READY (2-Hop Air-Gapped · 10/day Pilot Cap)</code>
                  </span>
                  <Link
                    href="/app/recruiter-gate"
                    className="rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-1 font-bold uppercase text-sky-300 hover:bg-sky-400/20"
                  >
                    Open Recruiter Gate →
                  </Link>
                </div>
              </div>
            </section>

            {/* RECOVERY & TREATMENT SCHEDULE JUGGLER (INTENSIVE 8-11 & 12-3 / IOP / USER MODES) */}
            <TreatmentScheduleJuggler
              onModeOrAttendanceChange={({ userMode, attendanceLogged }) => {
                const savedNeeds = loadTriageSelections();
                const savedAreas = loadInterviewPrecheckedAreas();
                setAreaTiles(buildDashboardAreaTilesFromTriage(savedNeeds, savedAreas));
                if (userMode) {
                  updateContext({ userMode });
                }
                if (attendanceLogged) {
                  updateContext({ fmScore: Math.min(100, sessionCtx.fmScore + 1) });
                }
              }}
            />

            {/* SPARKY GOAL ALIGNMENT CONTRACT v1.0 & SPARKY CONTEXT INDEX (#567, #758, #458, #2997, #4937, #3487) */}
            <section
              aria-label="Sparky Goal Alignment Contract v1.0 & Context Index"
              className="rounded-2xl border border-[#00FF41]/30 bg-[#0c140c] p-5 md:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1a281a] pb-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#00FF41]">
                    ⚡ SPARKY GOAL ALIGNMENT CONTRACT v1.0 · CONTEXT INDEX ENGINE
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                    &ldquo;Does what we are discussing move this user closer to their 3 goals, or
                    further away?&rdquo;
                  </h2>
                  <p className="mt-1 text-xs text-[#9aab9a]">
                    Every Astra, Sol, or Sparky call evaluates the user&apos;s request against their
                    3 goals, 3 obstacles, and indexed behavioral/legal addresses before responding—
                    and never promotes a behavioral inference into an adjudicated legal fact.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                  <span
                    className={`rounded-md px-2.5 py-1 font-bold uppercase ${
                      liveGoalAlignment.safety_status === "block"
                        ? "bg-red-500/20 text-red-300"
                        : "bg-[#00FF41]/15 text-[#00FF41]"
                    }`}
                  >
                    GATE: {liveGoalAlignment.safety_status.toUpperCase()} ·{" "}
                    {liveGoalAlignment.recommended_action.toUpperCase()}
                  </span>
                  <span className="rounded-md bg-[#111811] px-2.5 py-1 font-bold uppercase text-[#FFD046]">
                    ALIGNMENT: {liveGoalAlignment.goal_alignment.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Context Index Address Badges (#567, #758, #458, #2997, #4937, #3487) */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {DEFAULT_SPARKY_CONTEXT_INDEX.map((entry) => {
                  const isTriggered = liveGoalAlignment.relevant_context_ids.includes(
                    entry.context_id,
                  );
                  return (
                    <div
                      key={entry.context_id}
                      className={`rounded-xl border p-3 text-xs transition ${
                        isTriggered
                          ? entry.isAdjudicatedLegalFact
                            ? "border-red-500/50 bg-red-950/25 text-white"
                            : "border-[#FFD046]/50 bg-[#FFD046]/10 text-white"
                          : "border-[#1a241a] bg-[#080c08] text-[#8a9a8a]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="font-bold text-[#00FF41]">
                          INDEX #{entry.context_id} · {entry.category.toUpperCase()}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-bold uppercase ${
                            entry.isAdjudicatedLegalFact
                              ? "bg-red-500/20 text-red-300"
                              : "bg-white/10 text-[#c8d4c8]"
                          }`}
                        >
                          {entry.isAdjudicatedLegalFact ? "Legal Fact" : entry.confidence}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold leading-snug">{entry.label}</p>
                      {entry.statute_reference && (
                        <p className="mt-1 font-mono text-[10px] text-[#FFD046]">
                          {entry.statute_reference.citation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Interactive Prompt Tester for Short-Term vs. Long-Term Alignment */}
              <div className="mt-4 rounded-xl border border-[#1a281a] bg-[#080c08] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7a8a7a]">
                    Test Prompt Against Context Index &amp; Goal Alignment Gate
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setGoalAlignmentPrompt(
                          "I miss my wife. Help me write her a letter explaining how much I've changed.",
                        )
                      }
                      className="rounded-lg border border-red-400/40 bg-red-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-red-300 hover:bg-red-500/20"
                    >
                      Test #4937 No-Contact + #3487 Loneliness Conflict
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGoalAlignmentPrompt(
                          "Help me plan my shift work and study blocks around my IOP treatment schedule.",
                        )
                      }
                      className="rounded-lg border border-[#00FF41]/40 bg-[#00FF41]/10 px-2.5 py-1 font-mono text-[10px] font-bold text-[#00FF41] hover:bg-[#00FF41]/20"
                    >
                      Test Goal-Aligned Schedule Request
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  aria-label="Test prompt against Sparky Goal Alignment Gate"
                  value={goalAlignmentPrompt}
                  onChange={(e) => setGoalAlignmentPrompt(e.currentTarget.value)}
                  className="mt-2.5 w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-3 py-2 text-xs text-white"
                />

                <div className="mt-3 rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[#00FF41]">
                      Triggered Indexes: [
                      {liveGoalAlignment.relevant_context_ids.join(", ") || "none"}]
                    </span>
                    <span className="text-[#FFD046]">
                      Obstacle Impact: {liveGoalAlignment.obstacle_impact}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#c8d4c8]">
                    <strong className="text-white">Gate Reasoning:</strong>{" "}
                    {liveGoalAlignment.reasoning_summary}
                  </p>
                  {liveGoalAlignment.safeInterventionReply && (
                    <div className="mt-2.5 rounded-lg border border-[#FFD046]/40 bg-[#1a1405] p-3 text-[#f5e6b8]">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#FFD046]">
                        Sparky Intervention Response (Short-Term vs. Long-Term Conflict Blocked)
                      </p>
                      <p className="mt-1 leading-relaxed">
                        {liveGoalAlignment.safeInterventionReply}
                      </p>
                    </div>
                  )}
                </div>

                <details className="mt-2.5">
                  <summary className="cursor-pointer font-mono text-[10px] text-[#7a8a7a] hover:text-[#00FF41]">
                    View Mandatory Outbound Astra / Sol / Sparky API Contract Directive
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-[#1a241a] bg-[#050805] p-3 font-mono text-[10px] leading-relaxed text-[#9aab9a]">
                    {SPARKY_GOAL_ALIGNMENT_DIRECTIVE}
                  </pre>
                </details>
              </div>
            </section>

            {/* SIGNED HONESTY FORM + WHITE-LABEL MAIL LEGWORK GATE + ADAPTIVE METRIC RECALIBRATION */}
            <section
              aria-label="Honesty Attestation, White-Label Mail Legwork Fact-Check & Adaptive Metric Recalibration"
              className="rounded-2xl border border-[#FFD046]/35 bg-[#0e130e] p-5 md:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1c281c] pb-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFD046]">
                    ⚖️ HONESTY FORM ATTESTATION · PINSFORCONS / WHITE-LABEL MAIL LEGWORK GATE
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                    When someone tries to make things up, we don&apos;t send—and metrics shift to
                    70% Honesty until truth is restored.
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                  <span
                    className={`rounded-md px-2.5 py-1 font-bold uppercase ${
                      legworkAndHonestyGate.metricEvaluation.mode === "STANDARD_BALANCED_METRICS"
                        ? "bg-[#00FF41]/15 text-[#00FF41]"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    MODE: {legworkAndHonestyGate.metricEvaluation.mode}
                  </span>
                  <span className="rounded-md bg-[#111811] px-2.5 py-1 font-bold text-white">
                    EFFECTIVE SCORE:{" "}
                    <strong className="text-[#00FF41]">
                      {legworkAndHonestyGate.metricEvaluation.effectiveCompositeScore}/100
                    </strong>{" "}
                    (Standard: {legworkAndHonestyGate.metricEvaluation.standardCompositeScore})
                  </span>
                </div>
              </div>

              {/* 1. "This Is An Honest Form" Signed Attestation */}
              <div className="mt-4 rounded-xl border border-[#1e2a1e] bg-[#080c08] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#e8f0e8]">
                    <input
                      type="checkbox"
                      checked={honestyFormSigned}
                      onChange={(e) => setHonestyFormSigned(e.currentTarget.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#00FF41]"
                    />
                    <span>
                      <strong className="text-[#00FF41]">
                        Signed Honesty Form (&ldquo;This Is An Honest Form&rdquo;):
                      </strong>{" "}
                      {HONESTY_ATTESTATION_TEXT}
                    </span>
                  </label>
                  <input
                    type="text"
                    aria-label="Electronic Honesty Attestation Signature"
                    value={honestySignatureName}
                    onChange={(e) => setHonestySignatureName(e.currentTarget.value)}
                    placeholder="Type full name to sign..."
                    className="rounded-lg border border-[#2a3a2a] bg-[#111811] px-3 py-1.5 font-mono text-xs text-[#00FF41]"
                  />
                </div>
              </div>

              {/* 2. White-Label Mail / Letter Draft vs. Kinloa GDrive Legwork Tester */}
              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#1e2a1e] bg-[#080c08] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#00FF41]">
                      Outbound White-Label Letter / PinsForCons Draft
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOutboundLetterDraft(
                            "In February 2024 I entered a guilty plea to an amended misdemeanor, completed my supervision requirements, and have maintained 100% shift attendance.",
                          )
                        }
                        className="rounded border border-[#00FF41]/40 bg-[#00FF41]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00FF41]"
                      >
                        Load Honest Draft
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOutboundLetterDraft(
                            "I am writing to confirm that all charges were dismissed and I was never convicted on my record.",
                          )
                        }
                        className="rounded border border-red-400/40 bg-red-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300"
                      >
                        Simulate Fabricated Claim
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    aria-label="Outbound white-label letter draft"
                    value={outboundLetterDraft}
                    onChange={(e) => setOutboundLetterDraft(e.currentTarget.value)}
                    className="mt-2.5 w-full rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5 text-xs text-white"
                  />
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#7a8a7a]">
                      Verified Docket Legwork: Utah #24-CR-00814 (Plea Guilty — Amended)
                    </span>
                    <span
                      className={
                        legworkAndHonestyGate.legworkCheck.allowWhiteLabelSend &&
                        legworkAndHonestyGate.metricEvaluation.attestationValid
                          ? "font-bold text-[#00FF41]"
                          : "font-bold text-red-400"
                      }
                    >
                      {legworkAndHonestyGate.legworkCheck.allowWhiteLabelSend &&
                      legworkAndHonestyGate.metricEvaluation.attestationValid
                        ? "✓ CLEARED FOR WHITE-LABEL PRINT & MAIL"
                        : "✕ DO NOT SEND — HELD BY LEGWORK / ATTESTATION GATE"}
                    </span>
                  </div>
                </div>

                {/* 3. Live Metric Weight Recalibration Readout */}
                <div className="rounded-xl border border-[#1e2a1e] bg-[#080c08] p-4 text-xs">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold uppercase text-[#FFD046]">
                      ACTIVE FM SCORE METRIC WEIGHTS
                    </span>
                    <span className="text-[#9aab9a]">
                      {legworkAndHonestyGate.metricEvaluation.outboundMailAndPacketsFrozen
                        ? "Outbound Mail: FROZEN"
                        : "Outbound Mail: UNLOCKED"}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 gap-2 text-center font-mono">
                    <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2">
                      <span className="block text-[10px] text-[#7a8a7a]">Honesty</span>
                      <span className="text-sm font-bold text-[#00FF41]">
                        {Math.round(
                          legworkAndHonestyGate.metricEvaluation.activeWeights.honesty * 100,
                        )}
                        %
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2">
                      <span className="block text-[10px] text-[#7a8a7a]">Check-In</span>
                      <span className="text-sm font-bold text-white">
                        {Math.round(
                          legworkAndHonestyGate.metricEvaluation.activeWeights.checkin * 100,
                        )}
                        %
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2">
                      <span className="block text-[10px] text-[#7a8a7a]">Atom</span>
                      <span className="text-sm font-bold text-white">
                        {Math.round(
                          legworkAndHonestyGate.metricEvaluation.activeWeights.atom * 100,
                        )}
                        %
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2">
                      <span className="block text-[10px] text-[#7a8a7a]">Goals</span>
                      <span className="text-sm font-bold text-white">
                        {Math.round(
                          legworkAndHonestyGate.metricEvaluation.activeWeights.goal * 100,
                        )}
                        %
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-[#c8d4c8]">
                    {legworkAndHonestyGate.metricEvaluation.restorationRequirement}
                  </p>

                  {legworkAndHonestyGate.metricEvaluation.prescribedFMWorkModules.length > 0 && (
                    <div className="mt-2 rounded-lg border border-red-500/40 bg-red-950/25 p-2.5 text-[11px] text-red-200">
                      <p className="font-mono text-[10px] font-bold uppercase text-red-300">
                        Required To Restore Standard Metrics:
                      </p>
                      <ul className="mt-1 list-disc pl-4">
                        {legworkAndHonestyGate.metricEvaluation.prescribedFMWorkModules.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* YOUR FM DASHBOARD — ONE TILE PER AREA (FROM SPARKY TRIAGE POP-UP & 10x10 NEEDS) */}
            {areaTiles.length > 0 && (
              <section className="rounded-2xl border border-[#2A4636] bg-[#111d16] p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#7BD08F]">
                      ⚡ Sparky Triage · One Tile Per Area
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                      Each area starts with a single first step, so you never have to decide where
                      to begin.
                    </h2>
                  </div>
                  <Link
                    href="/start/triage"
                    className="rounded-lg border border-[#2A4636] bg-[#15291F] px-3.5 py-2 font-mono text-xs font-bold text-[#EEF3E2] transition hover:border-[#7BD08F]"
                  >
                    Edit My 100-Need List ({areaTiles.length} Areas) →
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {areaTiles.map((tile) => {
                    const isDone = completedAreaIds.includes(tile.categoryId);
                    return (
                      <div
                        key={tile.categoryId}
                        className="flex flex-col justify-between rounded-xl border border-[#2A4636] bg-[#15291F] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-white">{tile.title}</h3>
                            <span className="rounded-full bg-[#0E1F17] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#7BD08F]">
                              {tile.source === "interview" ? "From Interview" : "Added by You"}
                            </span>
                          </div>
                          {tile.interviewQuote && (
                            <p className="mt-1 text-xs text-[#7BD08F]">{tile.interviewQuote}</p>
                          )}
                          <p className="mt-1.5 text-sm text-[#A9B8A8]">
                            <strong className="text-white">First step:</strong> {tile.firstStep}
                          </p>
                          {tile.selectedNeeds.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {tile.selectedNeeds.slice(0, 3).map((need) => (
                                <span
                                  key={need}
                                  className="rounded border border-[#2A4636] bg-[#0E1F17] px-2 py-0.5 text-[11px] text-[#EEF3E2]"
                                >
                                  {need}
                                </span>
                              ))}
                              {tile.selectedNeeds.length > 3 && (
                                <span className="px-1.5 py-0.5 text-[11px] text-[#7BD08F]">
                                  +{tile.selectedNeeds.length - 3} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mt-4">
                          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#2A4636]">
                            <div
                              className="h-full rounded-full bg-[#00FF41] transition-all"
                              style={{ width: isDone ? "100%" : "25%" }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isDone) return;
                              setCompletedAreaIds((prev) => [...prev, tile.categoryId]);
                              updateContext({
                                fmScore: Math.min(100, sessionCtx.fmScore + 1),
                              });
                            }}
                            className={`w-full rounded-xl px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition ${
                              isDone
                                ? "bg-[#00FF41]/20 text-[#00FF41]"
                                : "bg-[#1E7A44] text-white hover:bg-[#259654]"
                            }`}
                          >
                            {isDone ? "✓ First Step Logged (+1 FM Score)" : "Start this step →"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Three-Column Membrane Dashboard & Pricing Engine */}
            <ThreeColumnMembraneDashboard />

            {/* Antigravity 3-Tab Command Deck: 9-Inning Green Monster CBT, PinsForCons Mail X-Ray & Utah March Funding Sim */}
            <AntigravityFunDeck />

            {/* Row 1 */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8">
              <Card>
                <CardLabel>Stability Plan</CardLabel>
                <p className="mt-3 text-[28px] font-bold text-white">4 of 5 done</p>
                <ProgressBar value={4} max={5} />
                <p className="mt-5 text-[14px] text-[#9aab9a]">
                  <span className="font-semibold text-[#FFD046]">NEXT:</span>{" "}
                  Add phone verification
                </p>
              </Card>

              <Card>
                <CardLabel>Proof Receipts</CardLabel>
                <p className="mt-3 text-[42px] font-bold leading-none text-[#00FF41]">
                  18
                </p>
                <p className="mt-2 text-[14px] text-[#9aab9a]">
                  verified items this month
                </p>
                <Link
                  className="mt-5 inline-block text-[13px] font-medium text-[#00FF41] underline decoration-[#00FF41]/30 underline-offset-4 transition hover:decoration-[#00FF41]"
                  href="/proof"
                >
                  View full proof timeline
                </Link>
              </Card>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 gap-4 md:gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <Card className="border-[#00FF41]/35 shadow-[0_0_0_1px_rgba(0,255,65,0.08)]">
                <CardLabel>Today&apos;s Move</CardLabel>
                <p className="mt-4 text-[22px] font-bold leading-snug text-white">
                  Finish FM Profile
                </p>
                <p className="mt-1 text-[15px] text-[#9aab9a]">
                  unlocks next module
                </p>
                <p className="mt-5 text-[13px] text-[#7a8a7a]">
                  2 minutes · Directly improves your FM Score.
                </p>
                <button
                  className="mt-6 rounded-xl bg-[#00FF41] px-6 py-3 text-[13px] font-bold text-[#0a0f0a] transition hover:brightness-110"
                  type="button"
                >
                  Start now
                </button>
              </Card>

              <Card>
                <CardLabel>Module Path</CardLabel>
                <p className="mt-3 text-[20px] font-bold text-white">
                  3 of 8 core badges
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {MODULES.map((mod, index) => {
                    const filled = index < CORE_COMPLETED;
                    const isCore = index < 8;
                    return (
                      <div
                        key={mod}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border text-[11px] font-bold ${
                          filled
                            ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                            : isCore
                              ? "border-[#2a3a2a] text-[#5a6a5a]"
                              : "border-[#1e2a1e] text-[#3a4a3a]"
                        }`}
                        title={`Module ${mod}`}
                      >
                        {mod}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-5 text-[12px] leading-relaxed text-[#7a8a7a]">
                  Advanced modules unlock after core completion
                </p>
                <Link
                  className="mt-3 inline-block text-[13px] font-medium text-[#FFD046] transition hover:text-[#ffe36e]"
                  href="/modules"
                >
                  Open modules →
                </Link>
              </Card>
            </div>

            {/* Row 3 */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8">
              <Card>
                <CardLabel>Work &amp; Employment Momentum</CardLabel>
                <p className="mt-3 text-[36px] font-bold text-white">
                  40{" "}
                  <span className="text-[18px] font-medium text-[#7a8a7a]">
                    hours this week
                  </span>
                </p>
                <div className="mt-5 flex h-16 items-end gap-2">
                  {[28, 32, 36, 40, 38, 40, 40].map((hours, day) => (
                    <div key={day} className="flex flex-1 flex-col items-center gap-1.5">
                      <div
                        className="w-full rounded-sm bg-[#00FF41]/80"
                        style={{ height: `${(hours / 40) * 100}%` }}
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-[14px] text-[#9aab9a]">
                  Strong proof of consistency for employers
                </p>
                <Link
                  className="mt-3 inline-block text-[13px] font-medium text-[#00FF41] transition hover:underline"
                  href="/job-engine"
                >
                  Open Job Engine →
                </Link>
              </Card>

              <Card>
                <CardLabel>Your Proof Narrative</CardLabel>
                <div className="mt-4 rounded-xl border border-[#1e2a1e] bg-[#0d120d] p-5">
                  <p className="text-[14px] leading-[1.7] text-[#c8d4c8]">
                    I took accountability early, stayed consistent through recovery,
                    and rebuilt with proof — not promises. Today I show up on time,
                    communicate clearly, and bring documented progress to every
                    conversation about work and housing.
                  </p>
                </div>
                <p className="mt-4 text-[12px] text-[#7a8a7a]">
                  Last updated 2 days ago ·{" "}
                  <Link
                    className="font-medium text-[#FFD046] hover:text-[#ffe36e]"
                    href="/record-context"
                  >
                    Edit to keep it sharp
                  </Link>{" "}
                  for interviews &amp; packets
                </p>
              </Card>
            </div>

            <p className="text-center text-[11px] text-[#4a5a4a]">
              Felons Melon is for planning and support — not medical, legal, or
              emergency help.
            </p>
          </main>

          {/* Right sidebar (stacks below main content until xl) */}
          <aside className="flex w-full min-w-0 shrink-0 flex-col gap-4 md:gap-6 xl:w-[280px]">
            <Card className="p-5 md:p-6">
              <CardLabel>Momentum</CardLabel>
              <p className="mt-3 text-[32px] font-bold text-[#FFD046]">7-day</p>
              <p className="text-[14px] font-medium text-[#9aab9a]">streak</p>
            </Card>

            <Card className="p-5 md:p-6">
              <CardLabel>Recent Changes</CardLabel>
              <ul className="mt-4 space-y-3">
                {RECENT_CHANGES.map((item) => (
                  <li
                    key={item.text}
                    className="flex items-start gap-2.5 text-[13px] text-[#c8d4c8]"
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        item.accent === "green" ? "bg-[#00FF41]" : "bg-[#FFD046]"
                      }`}
                    />
                    {item.text}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-5 md:p-6">
              <CardLabel>Destination Badges</CardLabel>
              <div className="mt-4 space-y-4">
                {DESTINATION_BADGES.map((badge) => (
                  <div key={badge.label}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-medium text-[#c8d4c8]">
                        {badge.label}
                      </p>
                      <span className="text-[12px] font-semibold text-[#00FF41]">
                        {badge.progress}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1a241a]">
                      <div
                        className="h-full rounded-full bg-[#FFD046]"
                        style={{ width: `${badge.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex flex-col gap-3">
              <Link
                className="rounded-xl bg-[#00FF41] px-5 py-3.5 text-center text-[13px] font-bold text-[#0a0f0a] transition hover:brightness-110"
                href="/job-engine"
              >
                Open Job Engine
              </Link>
              <Link
                className="rounded-xl border border-[#FFD046]/40 bg-[#FFD046]/8 px-5 py-3.5 text-center text-[13px] font-semibold text-[#FFD046] transition hover:border-[#FFD046]/60 hover:bg-[#FFD046]/12"
                href="/support-packet"
              >
                Generate Employer Letter
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
