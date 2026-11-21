/**
 * Canonical Free Kit (FK1 – FK4) & Landing Page (LP#1 – LP#3) Registry.
 *
 * Kirk Bradford's Master Doctrine:
 * - Dignity-first, zero pity, employment-first.
 * - Strict isolation between Core Recovery and Employment Inference.
 * - All kit CTAs feed directly into the free Sparky intake flow (/start).
 */

import {
  auditCustomGrainForExport,
  detectImmediateAttorneyUrgency,
  flushUnadjudicatedOpenCaseContent,
  IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE,
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  type GrainAuditResult,
  type PendingChargePlaceholder,
} from "../membrane-boundary";

export type FreeKitId = "fk1" | "fk2" | "fk3" | "fk4";

export type LandingPageSlug =
  | "resource-kit"
  | "citation-hack"
  | "neuro-reentry"
  | "reentry-stability";

export type FreeKitActionStep = {
  window: string;
  title: string;
  detail: string;
  deliverable: string;
};

export type FreeKitSpec = {
  id: FreeKitId;
  code: string;
  lpNumber: "LP#1" | "LP#2" | "LP#3" | "FK#3";
  slug: LandingPageSlug;
  route: `/lp/${LandingPageSlug}`;
  startHref: string;
  kicker: string;
  title: string;
  subtitle: string;
  doctrineTag: string;
  isolationNote: string;
  problemStatement: string;
  whatsInside: string[];
  actionSteps: FreeKitActionStep[];
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
};

export const FREE_KITS: Record<LandingPageSlug, FreeKitSpec> = {
  "resource-kit": {
    id: "fk1",
    code: "FK1",
    lpNumber: "LP#1",
    slug: "resource-kit",
    route: "/lp/resource-kit",
    startHref: "/start?kit=fk1&lp=resource-kit",
    kicker: "LP#1 · FREE KIT FK1 · 72-HOUR DAMAGE CONTROL",
    title: "Damage Control & 72-Hour Stability Kit",
    subtitle:
      "Immediate operational triage for the first 72 hours after release or disruption. Protect your income, lock down essential documents, and control what employers hear—without panic or oversharing.",
    doctrineTag: "Dignity-First · Zero Pity · Employment-First",
    isolationNote:
      "What you tell Sparky stays in your private compartment. Employer-facing letters use only the facts and grain size you explicitly approve.",
    problemStatement:
      "The first 72 hours decide whether a disruption turns into a permanent employment gap. Most people lose jobs or housing because they either go silent or volunteer unverified details under pressure.",
    whatsInside: [
      "Two editable first-person employer letters: (A) Work Disruption Notice & (B) Employment Gap Framing.",
      "Hour-by-hour 72-hour stability checklist: ID, phone continuity, safe address, and benefits check.",
      "Custom grain-size boundary guide: distinguish an arrest from a conviction and never volunteer raw case details.",
      "Direct handoff into Sparky free intake (/start) to generate your personal 7-Day Battle Plan.",
    ],
    actionSteps: [
      {
        window: "HOURS 0–24",
        title: "Stop the Bleed & Secure Communications",
        detail:
          "Lock down a working phone number, verify any immediate court/release conditions, and pause before sending emotional texts to employers or landlords.",
        deliverable: "Verified 24-Hour Contact & Obligation Checklist",
      },
      {
        window: "HOURS 24–48",
        title: "Controlled Employer & Income Triage",
        detail:
          "Select the exact grain size for your situation (short neutral notice vs. fuller factual update) and review workplace policy before disclosing.",
        deliverable: "Member-Approved Employer Letter Draft",
      },
      {
        window: "HOURS 48–72",
        title: "Launch Your 7-Day Employment & Stability Map",
        detail:
          "Run the free Sparky intake to lock in your next three verifiable moves and initialize your private 3-column dashboard.",
        deliverable: "Sparky 7-Day Stability & Proof Packet",
      },
    ],
    primaryCtaLabel: "Unlock FK1 & Start Free with Sparky",
    secondaryCtaLabel: "Jump Straight to /start Intake",
  },
  "citation-hack": {
    id: "fk2",
    code: "FK2",
    lpNumber: "LP#2",
    slug: "citation-hack",
    route: "/lp/citation-hack",
    startHref: "/start?kit=fk2&lp=citation-hack",
    kicker: "LP#2 · FREE KIT FK2 · POST-ARREST & COURT PREP",
    title: "The Citation Protocol: Post-Arrest & Court Prep",
    subtitle:
      "Replace hearsay with verified citations, documented timelines, and timestamped proof receipts. Walk into court, probation, or employer reviews with an organized factual record.",
    doctrineTag: "Verified Proof Over Promises · Strict Compartment Isolation",
    isolationNote:
      "Court prep notes and private recovery context never leak into the Employment Inference engine. You control every exported citation.",
    problemStatement:
      "Courts, supervision officers, and background screeners operate on institutional paperwork. When you show up with verbal explanations instead of cited facts and timestamped receipts, the institution's version wins by default.",
    whatsInside: [
      "Post-Arrest Fact vs. Charge Separation Worksheet: isolate pending citations from final dispositions.",
      "Court & Supervision Readiness Packet builder: organize employment verification, check-ins, and character documentation.",
      "Public Record vs. Official Record Audit Guide: spot stale booking scrapes before they ambush an interview.",
      "Direct handoff into Sparky free intake (/start) to start logging timestamped proof receipts.",
    ],
    actionSteps: [
      {
        window: "STEP 01",
        title: "Separate Citation Facts from Institutional Noise",
        detail:
          "Catalog exact dates, docket/citation numbers, and next appearance requirements without mixing in self-incriminating speculation.",
        deliverable: "Clean Chronological Docket & Fact Sheet",
      },
      {
        window: "STEP 02",
        title: "Build Timestamped Proof of Stability",
        detail:
          "Document work hours, training modules, and verified check-ins as concrete citations rather than character pleas.",
        deliverable: "Verified Proof Receipt Ledger",
      },
      {
        window: "STEP 03",
        title: "Generate Audience-Scoped Documentation",
        detail:
          "Feed your approved facts into Sparky (/start) to assemble a clean Court/Support Packet separate from your job-search profile.",
        deliverable: "Scoped Support & Court Prep Packet",
      },
    ],
    primaryCtaLabel: "Claim FK2 & Start Free with Sparky",
    secondaryCtaLabel: "Open Free Sparky Intake (/start)",
  },
  "neuro-reentry": {
    id: "fk4",
    code: "FK4",
    lpNumber: "LP#3",
    slug: "neuro-reentry",
    route: "/lp/neuro-reentry",
    startHref: "/start?kit=fk4&lp=neuro-reentry",
    kicker: "LP#3 · FREE KIT FK4 · NEURODIVERGENT REENTRY",
    title: "The Neurodivergent Dilemma & Executive Dysfunction Kit",
    subtitle:
      "Reentry systems punish ADHD, autism, trauma-induced freeze, and executive dysfunction as 'non-compliance.' Build an external brain that turns wall-of-noise obligations into one clear move at a time.",
    doctrineTag: "Zero Shame · One Primary Move · High-Signal Execution",
    isolationNote:
      "Neurodivergent accommodations and cognitive load preferences stay strictly inside your private Sparky profile—never exposed as a label or diagnosis to employers.",
    problemStatement:
      "Standard reentry hands you twelve agencies, four portals, and a stack of deadlines, then treats executive paralysis like a moral failure. You don't need another lecture—you need frictionless scaffolding.",
    whatsInside: [
      "Single-Move Decomposition Protocol: collapse overwhelming court, ID, and job checklists into one 2-minute next action.",
      "Sensory & Schedule Fit Filter for Employment: identify shift structures and environments that match how your brain actually works.",
      "Missed-Deadline Triage Scripts: factual, zero-pity templates to reset missed appointments before they escalate.",
      "Direct handoff into Sparky free intake (/start) with low-friction, high-contrast cognitive pacing.",
    ],
    actionSteps: [
      {
        window: "PHASE 01",
        title: "Kill the Wall of Noise",
        detail:
          "Dump every competing deadline, fine, and requirement into Sparky so your working memory stops redlining.",
        deliverable: "Externalized Obligation Queue",
      },
      {
        window: "PHASE 02",
        title: "Lock Onto 'Today's Move'",
        detail:
          "Hide the 30-day mountain and execute a single 2-to-10 minute micro-step that produces an immediate proof receipt.",
        deliverable: "Daily Single-Action Momentum Loop",
      },
      {
        window: "PHASE 03",
        title: "Match Work to Cognitive Bandwidth",
        detail:
          "Use isolated employment preferences to target roles with clear expectations, predictable shifts, and real wage floors.",
        deliverable: "Bandwidth-Aligned Job Target Profile",
      },
    ],
    primaryCtaLabel: "Get FK4 & Start Free with Sparky",
    secondaryCtaLabel: "Enter Low-Friction Intake (/start)",
  },
  "reentry-stability": {
    id: "fk3",
    code: "FK3",
    lpNumber: "FK#3",
    slug: "reentry-stability",
    route: "/lp/reentry-stability",
    startHref: "/start?kit=fk3&lp=reentry-stability",
    kicker: "FREE KIT FK3 · SIX-MONTH+ REENTRY & EMPLOYMENT",
    title: "Six-Month-Plus Reentry & Employment Continuity Kit",
    subtitle:
      "Structured 7-day, 30-day, and 90-day operational roadmap covering ID restoration, workforce credentials, benefits verification, and employer-ready narrative proof.",
    doctrineTag: "Employment-First · Long-Horizon Momentum",
    isolationNote:
      "Custody duration and personal history remain optional and segregated from marketing and external job search feeds.",
    problemStatement:
      "Longer gaps require deliberate narrative framing and verifiable consistency. Employers hire momentum they can verify today.",
    whatsInside: [
      "7-Day / 30-Day / 90-Day Reentry Milestone Matrix (ID, banking, transit, credentials, and work).",
      " Utah & National Workforce Resource Verification Checklist.",
      "Audience-Scoped Narrative Builder for addressing multi-month gaps on your own terms.",
      "Direct handoff into Sparky free intake (/start).",
    ],
    actionSteps: [
      {
        window: "DAYS 1–7",
        title: "Identity, Documents & Baseline Access",
        detail:
          "Secure primary ID, social security documentation, reliable phone access, and baseline transit.",
        deliverable: "Foundational Access Readiness",
      },
      {
        window: "DAYS 8–30",
        title: "Employment Engine & Skill Verification",
        detail:
          "Activate isolated job matching, complete core CBT/workforce modules, and log weekly consistency.",
        deliverable: "Verified 30-Day Consistency Record",
      },
      {
        window: "DAYS 31–90",
        title: "Wage Progression & Record Context",
        detail:
          "Audit public vs. official records, request removals of stale mugshot scrapes, and upgrade role targets.",
        deliverable: "Full Employer-Ready Proof Packet",
      },
    ],
    primaryCtaLabel: "Open FK3 & Start Free with Sparky",
    secondaryCtaLabel: "Start Free Intake (/start)",
  },
};

export const PRIMARY_LP_KITS: FreeKitSpec[] = [
  FREE_KITS["resource-kit"],
  FREE_KITS["citation-hack"],
  FREE_KITS["neuro-reentry"],
];

export const ALL_FREE_KITS: FreeKitSpec[] = [
  FREE_KITS["resource-kit"],
  FREE_KITS["citation-hack"],
  FREE_KITS["reentry-stability"],
  FREE_KITS["neuro-reentry"],
];

export interface FreeKitIntakeHandoffInput {
  kitSlug: LandingPageSlug;
  customGrainNote: string;
  hasExplicitOpenCaseFlag?: boolean;
  privacyIsolated?: boolean;
}

export interface FreeKitIntakeHandoffResult {
  kitId: FreeKitSpec["id"];
  code: FreeKitSpec["code"];
  lpNumber: FreeKitSpec["lpNumber"];
  slug: LandingPageSlug;
  flushedFromStorage: boolean;
  requiresImmediateAttorney: boolean;
  persistedCustomGrainNote: string | null;
  sparkyNotice: string | null;
  attorneyDirective: string | null;
  pendingChargePlaceholder: PendingChargePlaceholder | null;
  grainAudit: GrainAuditResult;
  nextRoute: string;
  storagePayload: {
    kitId: FreeKitSpec["id"];
    code: FreeKitSpec["code"];
    lpNumber: FreeKitSpec["lpNumber"];
    slug: LandingPageSlug;
    customGrainNote: string | null;
    privacyIsolated: boolean;
    openCaseFlushed: boolean;
    pendingChargePlaceholder: PendingChargePlaceholder | null;
    selectedAt: string;
  };
}

/**
 * Warrant-Safe Free Kit -> Sparky (/start) & Attorney Triage Handoff.
 * Guarantees INV-WARRANT-SAFE-FLUSH: unadjudicated open-case or post-arrest text is
 * never persisted to localStorage; instead it flushes the note and attaches a zero-fact
 * [PENDING LEGAL REVIEW] placeholder.
 */
export function evaluateFreeKitIntakeHandoff(
  input: FreeKitIntakeHandoffInput,
): FreeKitIntakeHandoffResult {
  const kit = FREE_KITS[input.kitSlug];
  if (!kit) {
    throw new Error(`Unknown free kit slug: ${input.kitSlug}`);
  }

  const trimmed = input.customGrainNote.trim();
  const attorneyCheck = detectImmediateAttorneyUrgency(trimmed);
  const flushCheck = flushUnadjudicatedOpenCaseContent(trimmed);
  const grainAudit = auditCustomGrainForExport(trimmed);

  const shouldFlush =
    Boolean(input.hasExplicitOpenCaseFlag) ||
    attorneyCheck.requiresImmediateAttorney ||
    flushCheck.flushed;

  const pendingChargePlaceholder: PendingChargePlaceholder | null = shouldFlush
    ? attorneyCheck.dashboardPlaceholder ?? {
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
        label: "Pending Legal Review Placeholder (Zero Case Facts Stored)",
        subtext:
          "Next step: Speak with a licensed defense attorney first. No incident details were saved.",
        storedFactsCount: 0,
      }
    : null;

  const persistedCustomGrainNote = shouldFlush ? null : trimmed || null;

  return {
    kitId: kit.id,
    code: kit.code,
    lpNumber: kit.lpNumber,
    slug: kit.slug,
    flushedFromStorage: shouldFlush,
    requiresImmediateAttorney:
      Boolean(input.hasExplicitOpenCaseFlag) ||
      attorneyCheck.requiresImmediateAttorney,
    persistedCustomGrainNote,
    sparkyNotice: shouldFlush
      ? flushCheck.sparkyNotice ?? SPARKY_OPEN_CASE_FLUSH_DOCTRINE
      : grainAudit.sparkyGuidance,
    attorneyDirective: shouldFlush
      ? attorneyCheck.attorneyDirective ?? IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE
      : null,
    pendingChargePlaceholder,
    grainAudit,
    nextRoute: kit.startHref,
    storagePayload: {
      kitId: kit.id,
      code: kit.code,
      lpNumber: kit.lpNumber,
      slug: kit.slug,
      customGrainNote: persistedCustomGrainNote,
      privacyIsolated: input.privacyIsolated ?? true,
      openCaseFlushed: shouldFlush,
      pendingChargePlaceholder,
      selectedAt: new Date().toISOString(),
    },
  };
}

