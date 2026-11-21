/**
 * fm-work-lifeskills.ts — "THE FM WORK" (Applied Life Skills & Hacks Engine)
 *
 * Division of Labor:
 *   - Antigravity CBT Mental Health Ball: 9-inning internal cognitive reframing.
 *   - Hermes "THE FM WORK": 14 Core Life Skills & Hacks Modules + 2-Track Triage
 *     (Financial Ballast / Ramen Credit / Fiduciary vs. Plecostomus & Mental Health /
 *     Alef Care) + 4 Deterministic Motivational Delivery Modes.
 *
 * Enforced Invariants:
 *   1. INV-MEMBRANE-ISOLATION: Raw user reflections are locked in `recovery_core`
 *      (`disposition: "private"`). Only approved neutral completion blurbs
 *      (`employment_inference`) may cross the Membrane.
 *   2. INV-WARRANT-SAFE-FLUSH: Unadjudicated open-case or active-investigation text
 *      is flushed before any persistence via `flushUnadjudicatedOpenCaseContent`.
 *   3. INV-NO-ADVICE & INV-NO-DEADLINE: Every module title and proof blurb is
 *      validated by `assertNoAdvice` and `assertNoComputedDeadline` with a verified
 *      `https://` citation.
 *   4. INV-USER-COPY-FIRST & INV-CONSENT-PER-ARTIFACT: External share of a proof
 *      blurb mints the user's own copy first and consumes a single-artifact consent.
 */

import {
  assertNoAdvice,
  assertNoComputedDeadline,
  buildPathItem,
  NOT_LEGAL_ADVICE,
  type Citation,
} from "../fm-path";
import {
  approvePublication,
  createPublicationWorld,
  recordDeliveryToUser,
  registerArtifact,
  registerDestination,
  type Publication,
} from "../fm-publication";
import {
  auditCustomGrainForExport,
  detectImmediateAttorneyUrgency,
  enforceMembraneExportBoundary,
  flushUnadjudicatedOpenCaseContent,
  IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE,
  type ImmediateAttorneyTriageResult,
  type MembraneBoundaryResult,
  type PendingChargePlaceholder,
} from "../membrane-boundary";

export type FMWorkTrackId = "FINANCIAL_BALLAST" | "FM_WORK_STABILITY";

export type FMWorkUrgencyBand = "green" | "yellow" | "orange" | "red" | "black";

export type FMWorkMotivationMode =
  | "CHANGE_THE_WORLD"
  | "BUILD_AN_EMPIRE"
  | "CONQUER_YESTERDAY"
  | "DARKCROWN";

export type FMWorkModuleId =
  | "fm-work-01-relationships"
  | "fm-work-02-communication"
  | "fm-work-03-integrity"
  | "fm-work-04-accountability"
  | "fm-work-05-responsibility"
  | "fm-work-06-love"
  | "fm-work-07-learning"
  | "fm-work-08-life-balance"
  | "fm-work-09-relapse"
  | "fm-work-10-apology-and-amends"
  | "fm-work-11-managing-stress"
  | "fm-work-12-manipulation"
  | "fm-work-13-apathy"
  | "fm-work-14-resentments";

export interface FMWorkTrackSpec {
  id: FMWorkTrackId;
  title: string;
  tagline: string;
  corePillars: string[];
  signatureModel: {
    name: string;
    breakdown: Array<{ label: string; weightOrRule: string; detail: string }>;
  };
}

export interface FMWorkModulePartContent {
  heading: string;
  coreReality: string;
  hackName: string;
  hackSteps: string[];
}

export interface FMWorkModulePart3Action {
  interactivePrompt: string;
  motivationLookups: Record<FMWorkMotivationMode, string>;
  proofExportBlurb: string;
  citation: Citation;
}

export interface FMWorkModuleDefinition {
  id: FMWorkModuleId;
  moduleNumber: number;
  batch: 1 | 2;
  slug: string;
  title: string;
  subtitle: string;
  track: FMWorkTrackId;
  domainLink:
    | "socialRepair"
    | "employmentReadiness"
    | "truthfulness"
    | "followThrough"
    | "discipline"
    | "financialControl"
    | "stability"
    | "emotionalRegulation";
  part1: FMWorkModulePartContent;
  part2: FMWorkModulePartContent;
  part3: FMWorkModulePart3Action;
}

export interface FMWorkLookupPayload {
  userId: string;
  track: FMWorkTrackId;
  urgencyBand: FMWorkUrgencyBand;
  threatDial: number; // 0..10
  motivationMode: FMWorkMotivationMode;
  activeModuleId: FMWorkModuleId;
  partIndex: 1 | 2 | 3;
  quarantineFlag: boolean;
}

export interface HighGravityGroundingInterrupt {
  active: boolean;
  durationSeconds: 90;
  headline: string;
  reason: string;
  steps: string[];
  corruptedStateQuarantineNote: string;
}

export interface FMWorkLookupResolution {
  payload: FMWorkLookupPayload;
  trackSpec: FMWorkTrackSpec;
  module: FMWorkModuleDefinition;
  selectedMotivationCopy: string;
  highGravityInterrupt: HighGravityGroundingInterrupt | null;
  activePartContent:
    | { partIndex: 1; content: FMWorkModulePartContent }
    | { partIndex: 2; content: FMWorkModulePartContent }
    | { partIndex: 3; content: FMWorkModulePart3Action };
  disclaimer: typeof NOT_LEGAL_ADVICE;
}

export interface FMWorkSubmissionInput {
  userId: string;
  moduleId: FMWorkModuleId;
  motivationMode: FMWorkMotivationMode;
  rawReflectionText: string;
  hasExplicitOpenCaseFlag?: boolean;
  shareProofExternally?: boolean;
  userCopyDeliveredFirst?: boolean;
  artifactConsentId?: string | null;
  destinationId?: string;
}

export interface FMWorkSubmissionEvaluation {
  moduleId: FMWorkModuleId;
  motivationMode: FMWorkMotivationMode;
  selectedMotivationCopy: string;
  warrantSafeFlush: {
    flushed: boolean;
    persistedReflectionText: string;
    matchedOpenCaseLabels: string[];
    sparkyNotice: string | null;
  };
  attorneyUrgency: ImmediateAttorneyTriageResult;
  pendingChargePlaceholder: PendingChargePlaceholder | null;
  membraneBoundary: MembraneBoundaryResult;
  grainAudit: ReturnType<typeof auditCustomGrainForExport>;
  publicationReceipt: Publication | null;
  disclaimer: typeof NOT_LEGAL_ADVICE;
}

export const FM_WORK_MOTIVATION_MODES: Record<
  FMWorkMotivationMode,
  { id: FMWorkMotivationMode; label: string; frame: string }
> = {
  CHANGE_THE_WORLD: {
    id: "CHANGE_THE_WORLD",
    label: "Change the World",
    frame:
      "Visionary Impact & Legacy: Your record is raw material. Every time you stabilize what used to break you, you build the blueprint for the next person walking out the gate.",
  },
  BUILD_AN_EMPIRE: {
    id: "BUILD_AN_EMPIRE",
    label: "Build an Empire",
    frame:
      "Systems, Execution & Scale: Emotions do not scale; systems do. Treat your word, your schedule, and your boundaries like shop SOPs and ledger entries.",
  },
  CONQUER_YESTERDAY: {
    id: "CONQUER_YESTERDAY",
    label: "Conquer Yesterday",
    frame:
      "Internal Mastery & Relentless Progress: Compete against the version of you from 24 hours ago. Beat that operator's numbers one brick at a time.",
  },
  DARKCROWN: {
    id: "DARKCROWN",
    label: "DarkCrown",
    frame:
      "Unapologetic Ambition & Sovereignty: The system expects you to fold, beg, or stay small. Starve their expectations by keeping your perimeter clean.",
  },
};

export const FM_WORK_TRACKS: Record<FMWorkTrackId, FMWorkTrackSpec> = {
  FINANCIAL_BALLAST: {
    id: "FINANCIAL_BALLAST",
    title: "Track A — Financial Ballast & Credit Ramen Track",
    tagline:
      "Transportation, survival-to-sovereign budgeting, 5-factor Credit Ramen, second-chance credit unions, and Fiduciary vs. Plecostomus.",
    corePillars: [
      "Reliable point-A-to-point-B transit before cosmetic upgrades",
      "Survival-to-Sovereign zero-leak weekly cash ledger",
      "Second-chance local credit unions over predatory check-cashing / fintech traps",
      "Fiduciary Ballast (assets that build net worth) vs. Plecostomus Noise (bottom-feeding fees and chaos)",
    ],
    signatureModel: {
      name: "The 5-Factor Credit Ramen Model",
      breakdown: [
        {
          label: "Noodles (Payment History)",
          weightOrRule: "35%",
          detail: "The base of the bowl. One 30-day late payment spoils the pot; automate minimums first.",
        },
        {
          label: "Broth (Credit Utilization)",
          weightOrRule: "30%",
          detail: "Keep utilization under 10–30% of your limit so the broth never boils over.",
        },
        {
          label: "Simmer Time (Length of History)",
          weightOrRule: "15%",
          detail: "Keep your oldest zero-fee secured or credit-union line open and simmering.",
        },
        {
          label: "Ingredients (Credit Mix)",
          weightOrRule: "10%",
          detail: "One credit-builder installment loan + one secured card beats five high-fee store cards.",
        },
        {
          label: "Fresh Pot (New Credit Inquiries)",
          weightOrRule: "10%",
          detail: "Stop shotgunning applications; every hard pull is a hole in the hull.",
        },
      ],
    },
  },
  FM_WORK_STABILITY: {
    id: "FM_WORK_STABILITY",
    title: "Track B — Mental Health, Recovery & Alef Care Track",
    tagline:
      "Boundaries, Alef Care baseline self-maintenance, grounding ladders, and surviving high-gravity court, supervision, and family days.",
    corePillars: [
      "Alef Care First-Principle Maintenance: sleep, food, hydration, and sobriety before carrying others",
      "90-Second Physiological Downshift when Threat Dial hits 6+/10",
      "3-Tier Access Boundaries (Fiduciary Ballast vs. Transactional vs. High-Gravity Plecostomus)",
      "Corrupted-State Quarantine: freeze historical FM Score on a bad day instead of burning the house down",
    ],
    signatureModel: {
      name: "The Alef Care & Threat Dial Ladder",
      breakdown: [
        {
          label: "Dial 0–3 (Green — Clear Bay)",
          weightOrRule: "Execute Standard Load",
          detail: "Prefrontal cortex online. Run your Non-Negotiable 3 and stack clean timestamps.",
        },
        {
          label: "Dial 4–5 (Yellow — Friction Rising)",
          weightOrRule: "20-Minute Pause Rule",
          detail: "Do not send long texts or make financial promises. Run a 3-Sentence Operator Frame.",
        },
        {
          label: "Dial 6–7 (Orange — High Gravity)",
          weightOrRule: "Single-Target Triage",
          detail: "Park 9 of 10 stressors on a dated sheet; execute only the next 2-hour requirement.",
        },
        {
          label: "Dial 8–10 (Red/Black — Containment Mode)",
          weightOrRule: "90-Second Grounding Interrupt",
          detail: "Bypass lectures. Run 3 physiological sighs, freeze non-essential decisions, call Tier 1 Ballast.",
        },
      ],
    },
  },
};

const SAMHSA_RECOVERY_CITATION: Citation = {
  sourceId: "samhsa-recovery-dimensions-2024",
  url: "https://www.samhsa.gov/find-help/recovery",
  quote:
    "Recovery is a process of change through which individuals improve their health and wellness, live a self-directed life, and strive to reach their full potential.",
};

const CFPB_CREDIT_CITATION: Citation = {
  sourceId: "cfpb-rebuilding-credit-2024",
  url: "https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/",
  quote:
    "Paying bills on time and keeping credit card balances low relative to credit limits are key factors in credit scoring.",
};

const DOL_WORKFORCE_CITATION: Citation = {
  sourceId: "dol-reentry-employment-2024",
  url: "https://www.dol.gov/agencies/eta/reentry",
  quote:
    "Structured workforce preparation and job readiness supports improve long-term employment retention for returning citizens.",
};

export const FM_WORK_MODULES: FMWorkModuleDefinition[] = [
  {
    id: "fm-work-01-relationships",
    moduleNumber: 1,
    batch: 1,
    slug: "relationships",
    title: "Module 01: Relationships & Access Tiers",
    subtitle: "Closeness, distance, and who gets access to your stability",
    track: "FM_WORK_STABILITY",
    domainLink: "socialRepair",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Why Old Loyalty Rules Break You Outside)",
      coreReality:
        "Inside or in active addiction, relationships run on fast alliances, trauma-bonding, debts, or keeping people at arm's length so they cannot be used as leverage. Outside, healthy relationships run on slow, predictable consistency.",
      hackName: "The 3-Tier Access Audit",
      hackSteps: [
        "Tier 1 (Fiduciary / Ballast): People whose presence lowers your Threat Dial and protects your sobriety and freedom.",
        "Tier 2 (Neutral / Transactional): Coworkers, landlords, supervision officers — polite, brief, documented, zero emotional dumping.",
        "Tier 3 (Plecostomus / High-Risk): Chaos merchants, old co-defendants, or relatives who bait you into losing your temper.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (The Rescue & Control Trap)",
      coreReality:
        "When you feel guilty about lost time, you try to over-function — fixing everyone else's problems, lending money you do not have, or demanding instant forgiveness because you are doing well this week.",
      hackName: "The Patience Ledger",
      hackSteps: [
        "Accept that trust burned over months or years is rebuilt in quiet weekly timestamps, not one big speech.",
        "Stop lending survival rent money to buy back approval.",
        "Track your own kept promises for 30 days without grading other people's reactions.",
      ],
    },
    part3: {
      interactivePrompt:
        "List 1 Tier 1 (Ballast) contact and 1 Tier 3 (High-Gravity/Plecostomus) contact. State the 7-day perimeter rule for Tier 3.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "When you stop letting chaotic people hijack your week, you become the steady anchor your family and community can count on.",
        BUILD_AN_EMPIRE:
          "Every enterprise fails from bad partners before bad markets. Audit your inner circle like a balance sheet.",
        CONQUER_YESTERDAY:
          "Yesterday's version of you took the bait just to prove a point. Today's version protects the peace and walks.",
        DARKCROWN:
          "Never hand your freedom to someone who has nothing to lose. Guard your perimeter like sovereign territory.",
      },
      proofExportBlurb:
        "Completed FM Work Module 01 (Relationships): Established a 3-tier relationship boundary protocol separating high-risk triggers from stable support systems.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-02-communication",
    moduleNumber: 2,
    batch: 1,
    slug: "communication",
    title: "Module 02: Communication Under Pressure",
    subtitle: "Clear signal over noise — outcome-defense over respect-defense",
    track: "FM_WORK_STABILITY",
    domainLink: "employmentReadiness",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Respect-Defense vs. Outcome-Defense)",
      coreReality:
        "In the yard or on the street, tone is everything — if someone talks sideways, you check it immediately. In the free world, checking someone's tone in the moment costs you the apartment, the paycheck, or your freedom.",
      hackName: "Outcome-Defense First",
      hackSteps: [
        "Pause before speaking and ask: Do I want to win the next 10 seconds, or do I want to win Friday's paycheck?",
        "Treat disrespectful tone from bureaucrats or supervisors as data about them, not a command to detonate.",
        "Keep your voice 20% slower and quieter when the room gets loud.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Masking, Mind-Reading & Texting Hot)",
      coreReality:
        "Two communication habits wreck reentry: shutting down completely until nobody knows you have a schedule conflict, or firing off a 400-word text message when your chest is tight.",
      hackName: "The 3-Sentence / 20-Minute Operator Rule",
      hackSteps: [
        "When your Threat Dial is above 5/10, put the phone down for 20 minutes before replying.",
        "Sentence 1: State the verifiable fact or schedule constraint.",
        "Sentence 2: State your ownership and concrete plan. Sentence 3: Close politely with zero attitude.",
      ],
    },
    part3: {
      interactivePrompt:
        "Draft one upcoming high-friction message (to a supervisor, landlord, or officer) using the 3-Sentence Operator Frame.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Clear, unshakable communication turns a returning citizen into the most reliable voice in the workplace.",
        BUILD_AN_EMPIRE:
          "High-level operators communicate in facts, timestamps, and next steps. Cut the noise and send the signal.",
        CONQUER_YESTERDAY:
          "One clean 3-sentence update beats a week of silent avoidance or a 30-second blowup.",
        DARKCROWN:
          "Precision and composure disarm people who expect you to lose control. Speak only what advances your position.",
      },
      proofExportBlurb:
        "Completed FM Work Module 02 (Communication): Practiced outcome-first communication and the 3-Sentence Operator Frame for workplace and supervision updates.",
      citation: DOL_WORKFORCE_CITATION,
    },
  },
  {
    id: "fm-work-03-integrity",
    moduleNumber: 3,
    batch: 1,
    slug: "integrity",
    title: "Module 03: Structural Integrity",
    subtitle: "Single-ledger alignment when nobody is watching the camera",
    track: "FM_WORK_STABILITY",
    domainLink: "truthfulness",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Mechanical Integrity vs. Preaching)",
      coreReality:
        "In a repair bay or an aircraft, integrity is structural: either the bolt holds the rated torque load or it shears off under stress. If your private actions do not match your public word, you have a fracture in the frame.",
      hackName: "Zero Split-Ledger Living",
      hackSteps: [
        "Eliminate the mental tax of keeping two sets of books (what you report vs. what you actually do at night).",
        "Make your calendar, your budget, and your location match the single truth.",
        "Reclaim the cognitive bandwidth you used to spend remembering cover stories.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (The Harmless Shortcut & White-Lie Creep)",
      coreReality:
        "Setbacks rarely start with a major crime. They start with a shaded truth: claiming five job applications when you sent one, or hiding a late bill until the service gets cut off.",
      hackName: "The 10-Minute Clean-Up Protocol",
      hackSteps: [
        "Catch shaded truths or exaggerated updates within 10 minutes of saying them.",
        "Issue an immediate, zero-drama correction: 'Let me correct that number so my log is accurate.'",
        "Never defend a bad data point just to save face.",
      ],
    },
    part3: {
      interactivePrompt:
        "Identify one area of your week where two sets of books are creeping in, and write the single-ledger correction step.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "A person with a record who refuses to shade small truths becomes undeniable proof that character is forged in the rebuild.",
        BUILD_AN_EMPIRE:
          "Trust is the lowest-cost credit line on earth. When your word is structural steel, doors open without collateral.",
        CONQUER_YESTERDAY:
          "Stop carrying the weight of two stories. One clean truth is lighter than ten cover-ups.",
        DARKCROWN:
          "When you never lie to yourself or your ledger, nobody on earth holds leverage over you.",
      },
      proofExportBlurb:
        "Completed FM Work Module 03 (Integrity): Implemented single-ledger verification habits and immediate record-correction protocols.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-04-accountability",
    moduleNumber: 4,
    batch: 1,
    slug: "accountability",
    title: "Module 04: Cold Accountability",
    subtitle: "Owning the receipt without collapsing into shame",
    track: "FM_WORK_STABILITY",
    domainLink: "followThrough",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Accountability Is Not Self-Hatred)",
      coreReality:
        "Institutions confuse accountability with humiliation. Real accountability is cold, factual ownership: here is what broke, here is what it cost, and here is how the gap is being engineered shut.",
      hackName: "Separate the Receipt from the Identity",
      hackSteps: [
        "Treat a missed target or late arrival as a broken process step, not proof that you are broken.",
        "Read the receipt without flinching or spiraling into shame.",
        "Patch the process within 24 hours so the same failure mode cannot repeat.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (The 'Yeah, But...' Reflex)",
      coreReality:
        "When someone points out a miss, the brain fires 'Yeah, I was late, BUT traffic was crazy.' Every 'but' erases the ownership that came before it.",
      hackName: "Drop the 'But' — Swap for 'Next Time'",
      hackSteps: [
        "State the miss in one clean sentence with zero blame-shifting.",
        "Delete the word 'but' from workplace and supervision explanations.",
        "Replace the excuse with the engineering fix: 'I missed the 8:00 check-in. Next time I am on the 7:15 bus.'",
      ],
    },
    part3: {
      interactivePrompt:
        "Run the 3-Field Accountability Reset on one recent miss: (1) What broke? (2) Next 24-hour fix? (3) Verification receipt?",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Owning your misses without flinching shows everyone around you what real maturity looks like under fire.",
        BUILD_AN_EMPIRE:
          "Amateurs hide bad numbers; operators audit them first so the machine runs cleaner tomorrow.",
        CONQUER_YESTERDAY:
          "A miss does not break your trajectory unless you turn it into a hideout. Reset the clock in 24 hours.",
        DARKCROWN:
          "Strip your critics of ammunition by owning and fixing mistakes faster and colder than they can point at them.",
      },
      proofExportBlurb:
        "Completed FM Work Module 04 (Accountability): Built a 24-hour setback reset protocol using verifiable corrective actions instead of defensive explanations.",
      citation: DOL_WORKFORCE_CITATION,
    },
  },
  {
    id: "fm-work-05-responsibility",
    moduleNumber: 5,
    batch: 1,
    slug: "responsibility",
    title: "Module 05: Sovereign Responsibility",
    subtitle: "Carrying your own weight and financial ballast when friction is high",
    track: "FINANCIAL_BALLAST",
    domainLink: "financialControl",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Fault vs. Responsibility)",
      coreReality:
        "Predatory fees, background check delays, and broken transit might not be your fault — but they are your responsibility, because nobody else is coming to drive the rig out of the ditch for you.",
      hackName: "Own the Steering Wheel & The Credit Ramen Bowl",
      hackSteps: [
        "Protect your 35% Noodles (on-time payments) and 30% Broth (utilization under 30%) before any impulse spend.",
        "Separate Fiduciary Ballast (reliable transit, tools, secured credit union line) from Plecostomus drain (late fees, status flexes).",
        "Audit every dollar leaving your hand: does it buy stability or buy noise?",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Institutional Dependency vs. Over-Carrying)",
      coreReality:
        "Incarceration forces dependency, so coming home you either wait to be told what to do OR try to carry 15 obligations at once until your schedule collapses.",
      hackName: "The Non-Negotiable 3 Daily Load",
      hackSteps: [
        "Brick 1 (Compliance / Work): Show up 10 minutes early and log the hours.",
        "Brick 2 (Financial Ballast): Log every dollar spent and protect rent/transit reserves.",
        "Brick 3 (Alef Care / Recovery): Protect sleep, nutrition, and treatment check-ins.",
      ],
    },
    part3: {
      interactivePrompt:
        "Define your Non-Negotiable 3 Daily Load for the next 24 hours (1 Work/Compliance, 1 Financial Ballast, 1 Alef Care).",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Every responsibility you carry cleanly proves that returning citizens are high-value builders, not liabilities.",
        BUILD_AN_EMPIRE:
          "Sovereignty is built one kept obligation and one balanced ledger at a time. Master the small load to earn the heavy crown.",
        CONQUER_YESTERDAY:
          "Forget next month's mountain. Carry today's three bricks until they are set in mortar.",
        DARKCROWN:
          "Waiting to be rescued is how people stay owned. Carry your own ballast so nobody ever holds your leash.",
      },
      proofExportBlurb:
        "Completed FM Work Module 05 (Responsibility & Financial Ballast): Established a daily 3-pillar execution routine covering compliance/employment, financial tracking, and recovery stability.",
      citation: CFPB_CREDIT_CITATION,
    },
  },
  {
    id: "fm-work-06-love",
    moduleNumber: 6,
    batch: 1,
    slug: "love",
    title: "Module 06: Love as Predictable Safety",
    subtitle: "Love as verifiable action, boundaries, and safe harbor — not chaos",
    track: "FM_WORK_STABILITY",
    domainLink: "socialRepair",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (High-Drama Intensity vs. Real Love)",
      coreReality:
        "When a nervous system is wired for survival chaos, calm love feels boring and toxic jealousy or rescue drama feels like passion. Chaos is not love; chaos is an addiction to adrenaline.",
      hackName: "Love = Predictable Safety",
      hackSteps: [
        "Measure love by how safe, calm, and predictable the room becomes when you walk into it.",
        "Practice Alef Care (treating your own body and mind like someone worth protecting) so you do not bleed on the people who love you.",
        "Respect a partner's or family member's need for slow pacing without taking it as rejection.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Guilt-Parenting & Buying Love Back)",
      coreReality:
        "After missing birthdays or years inside, guilt tempts you to spend rent money on expensive gifts or make huge promises you cannot sustain.",
      hackName: "Show Up Small, Show Up Every Time",
      hackSteps: [
        "Replace expensive apology gifts with a zero-cost, unbreakable weekly rhythm.",
        "Make the 5-minute call or show up at the exact minute promised every single week.",
        "Let the calendar prove your love instead of your wallet.",
      ],
    },
    part3: {
      interactivePrompt:
        "Choose one person you care about (or yourself under Alef Care) and lock in one zero-cost, repeatable weekly action for the next 4 weeks.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Showing up on time, calm and sober, breaks generational cycles faster than any speech ever could.",
        BUILD_AN_EMPIRE:
          "A calm, predictable home base is the fortress behind every builder. Protect the people inside your walls with consistency.",
        CONQUER_YESTERDAY:
          "Yesterday's love was loud promises. Today's love is a kept schedule and a steady voice.",
        DARKCROWN:
          "True power is being the safest, most unshakable presence in the room for the people who carry your name.",
      },
      proofExportBlurb:
        "Completed FM Work Module 06 (Love & Family Consistency): Replaced high-cost impulse gestures with scheduled, verifiable consistency commitments.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-07-learning",
    moduleNumber: 7,
    batch: 2,
    slug: "learning",
    title: "Module 07: Learning & De-Institutionalizing the Brain",
    subtitle: "Trading ego-armor for shop apprentice reps across trades, tech, and finance",
    track: "FINANCIAL_BALLAST",
    domainLink: "employmentReadiness",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Ego-Armor vs. Shop Apprentice Mode)",
      coreReality:
        "Institutions teach people that admitting 'I don't know' makes you look weak, so people fake knowing or walk out of the room. In a trade bay, software stack, or financial system, faking knowledge blows up the engine.",
      hackName: "Trade Ego for Reps",
      hackSteps: [
        "Treat every unfamiliar system (job portals, spreadsheets, shop diagnostics, credit unions) like a mechanical manual.",
        "Ask direct, humble technical questions on Day 1 so you own the skill by Day 90.",
        "Channel neurodivergent hyperfocus into mastering one high-value tool or certification at a time.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Information Overload & Portal Freeze)",
      coreReality:
        "Coming home to 14 digital portals, 2FA codes, and new workplace tools triggers executive freeze — your brain says 'this isn't for me' and reaches for old street shortcuts.",
      hackName: "The 15-Minute Micro-Drill",
      hackSteps: [
        "Never attempt to learn an entire system in one sitting.",
        "Break the skill into one 15-minute hands-on rep with a single clear output.",
        "Log the completed rep before closing the tab so your brain sees forward motion.",
      ],
    },
    part3: {
      interactivePrompt:
        "Name one trade skill, certification, or financial/tech tool you need next, and define one 15-minute hands-on rep you can run today.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Every new system you master turns you into a guide for the next person walking out the gate behind you.",
        BUILD_AN_EMPIRE:
          "Labor pays you once; applied knowledge compounds for life. Upgrade your operating system every week.",
        CONQUER_YESTERDAY:
          "You do not need to know the whole manual today — just master one more tool than you knew yesterday morning.",
        DARKCROWN:
          "Out-learn the gatekeepers who wrote you off. Nothing silences doubt faster than undeniable competence.",
      },
      proofExportBlurb:
        "Completed FM Work Module 07 (Learning & Skill Acquisition): Applied structured 15-minute skill-decomposition drills toward workforce and financial literacy readiness.",
      citation: DOL_WORKFORCE_CITATION,
    },
  },
  {
    id: "fm-work-08-life-balance",
    moduleNumber: 8,
    batch: 2,
    slug: "life-balance",
    title: "Module 08: Life Balance & Schedule Architecture",
    subtitle: "Juggling treatment blocks, supervision, shift work, and Alef Care without redlining",
    track: "FM_WORK_STABILITY",
    domainLink: "stability",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (All-or-Nothing Hustle vs. Sustainable RPM)",
      coreReality:
        "Returning citizens often swing between paralysis and redlining at 8,000 RPM — stacking 50 work hours, 6-hour Intensive/IOP treatment blocks, and PO check-ins on 4 hours of sleep until the motor seizes in week four.",
      hackName: "Respect the Redline & Buffer Blocks",
      hackSteps: [
        "Use the FM Treatment Schedule Juggler: even an Intensive 6-Hour split (8:00–11:00 AM and 12:00–3:00 PM) requires a dedicated 11:00–12:00 transition and documentation buffer.",
        "Never book back-to-back obligations across town without transit margin.",
        "Switch your User Operating Mode to 'low_friction_day' or 'treatment_first' before exhaustion turns into a missed mandatory check-in.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Treating Rest as Laziness & Skipping Alef Care)",
      coreReality:
        "When you feel behind in life, rest feels illegal. Skipping real meals and sleep spikes cortisol, pushes your Threat Dial to 7 before noon, and turns a minor workplace annoyance into a crisis.",
      hackName: "Alef Care Preventive Maintenance",
      hackSteps: [
        "Lock in a non-negotiable sleep floor and real meal window on your calendar before adding overtime.",
        "Take a 10-minute silent decompression buffer between work/treatment and walking into family noise.",
        "Treat sleep and sobriety maintenance as shop preventive maintenance on the rig that pays your bills.",
      ],
    },
    part3: {
      interactivePrompt:
        "Map your next 7 days across Work, Treatment/Supervision, Family, and Alef Care, and name the exact 1-hour buffer block you are protecting.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "A steady, well-paced operator stays free for decades; a burned-out sprinter cannot carry the mission.",
        BUILD_AN_EMPIRE:
          "Fleet managers never run heavy rigs without oil changes. Schedule your recovery margin like a million-dollar asset.",
        CONQUER_YESTERDAY:
          "Yesterday you ran until you crashed. Today you pace the RPM so you cross the 90-day line standing tall.",
        DARKCROWN:
          "Chaos wants you exhausted because tired operators make cheap mistakes. Stay rested, sharp, and untouchable.",
      },
      proofExportBlurb:
        "Completed FM Work Module 08 (Life Balance & Schedule Architecture): Built a sustainable weekly schedule balancing work shifts, treatment blocks, and preventive recovery maintenance.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-09-relapse",
    moduleNumber: 9,
    batch: 2,
    slug: "relapse",
    title: "Module 09: Relapse Drift & Circuit Breakers",
    subtitle: "Catching the 72-hour behavioral drift before the chemical or criminal crash",
    track: "FM_WORK_STABILITY",
    domainLink: "emotionalRegulation",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Relapse Starts Days Before the Crash)",
      coreReality:
        "Nobody goes from a stable 10/10 morning to a relapse or new offense in five minutes. Relapse is a 72-hour drift: exhaustion and resentment first, isolation second, split-ledger secrets third, and proximity to old triggers fourth.",
      hackName: "The 3-Stage Drift Detector",
      hackSteps: [
        "Stage 1 (Internal Drift): Romanticizing old war stories, nursing a grudge, skipping sleep or meals.",
        "Stage 2 (Behavioral Drift): Turning off notifications, skipping a treatment block, keeping cash off the ledger.",
        "Stage 3 (Proximity Danger): Texting Tier 3 Plecostomus contacts or walking into high-risk zones.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (The 'Already Ruined It' Binge Spiral)",
      coreReality:
        "When a slip, missed appointment, or bad night happens, shame says: 'You already blew your streak, might as well burn the whole house down.' That lie turns a 24-hour stumble into a 5-year sentence.",
      hackName: "Corrupted-State Quarantine & 15-Minute Circuit Breaker",
      hackSteps: [
        "Activate Corrupted-State Quarantine: freeze your historical FM Score so your hard-won proof is preserved while you stabilize.",
        "Pull the circuit breaker within 15 minutes of spotting Stage 1 or Stage 2 drift.",
        "Call your Tier 1 Ballast contact and return to your safest physical harbor immediately.",
      ],
    },
    part3: {
      interactivePrompt:
        "Name your #1 Stage 1 internal warning sign, your #1 Stage 2 behavioral warning sign, and the circuit-breaker action you will execute within 15 minutes.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Catching your own drift early proves that recovery is an engineering discipline, not a roll of the dice.",
        BUILD_AN_EMPIRE:
          "Every power plant has trip-wires and containment domes. Build your circuit breakers before the core gets hot.",
        CONQUER_YESTERDAY:
          "Last time you missed the early smoke. This time you spot the drift 72 hours out and lock the brakes.",
        DARKCROWN:
          "Refuse to self-destruct for free. When the drift whispers, pull the breaker and starve the spiral.",
      },
      proofExportBlurb:
        "Completed FM Work Module 09 (Relapse Drift Prevention): Mapped early-stage behavioral warning indicators and established a 15-minute circuit-breaker containment protocol.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-10-apology-and-amends",
    moduleNumber: 10,
    batch: 2,
    slug: "apology-and-amends",
    title: "Module 10: Apology, Living Amends & Restitution",
    subtitle: "Living amends, practical repair, and respecting hard legal and personal boundaries",
    track: "FM_WORK_STABILITY",
    domainLink: "socialRepair",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Talk-Amends vs. Living Amends)",
      coreReality:
        "In early recovery, big emotional apology speeches feel like relief to the speaker, but people who were burned are exhausted by speeches. Words are cheap; changed behavior over 90 days is the only receipt that counts.",
      hackName: "The Living Amends Rule",
      hackSteps: [
        "Deliver 30 to 90 days of quiet, observable behavioral proof before asking anyone to trust your words.",
        "Pay restitution, child support, or practical debts on an automated schedule without asking for applause.",
        "Let your daily reliability speak louder than any explanation.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Forcing Contact & Violating Boundaries to Feel Better)",
      coreReality:
        "If an apology dumps emotional weight onto someone who asked for space — or violates a no-contact or court order — it is not amends; it is control and a legal hazard.",
      hackName: "The Boundary-Safe Repair Filter",
      hackSteps: [
        "Hard Stop: Never initiate contact where contact is legally restricted or causes fresh harm or fear.",
        "When direct amends are safe and welcomed: state the specific damage owned, offer zero excuses, and ask what practical repair looks like.",
        "When direct contact is unsafe or unwanted: execute Indirect Living Amends by building a clean, honorable life on your side of the street.",
      ],
    },
    part3: {
      interactivePrompt:
        "Identify one obligation or relationship where repair is owed, specify whether it calls for Direct or Indirect Living Amends, and name the concrete repair action.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Repairing damage through quiet action — while respecting boundaries — restores dignity to the entire community.",
        BUILD_AN_EMPIRE:
          "Clearing old liabilities and honoring boundaries is how a distressed operator becomes bankable again.",
        CONQUER_YESTERDAY:
          "Yesterday you apologized with promises. Today you make amends with receipts and respected boundaries.",
        DARKCROWN:
          "Balance your ledger through disciplined action so your past never owns your future.",
      },
      proofExportBlurb:
        "Completed FM Work Module 10 (Apology & Living Amends): Established a boundary-safe repair plan prioritizing consistent behavioral proof and financial/practical follow-through.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-11-managing-stress",
    moduleNumber: 11,
    batch: 2,
    slug: "managing-stress",
    title: "Module 11: Managing Stress & Threat Dial Triage",
    subtitle: "Nervous-system downshifting when supervision, bills, and background checks stack up",
    track: "FM_WORK_STABILITY",
    domainLink: "emotionalRegulation",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Hypervigilance Outside the Wire)",
      coreReality:
        "Inside, staying at a Threat Dial of 7/10 keeps you alive because danger is physical. Outside, sitting at a 7/10 in traffic or waiting on a background check floods your body with cortisol until you snap at the wrong person.",
      hackName: "Score the Threat Dial Out Loud",
      hackSteps: [
        "The moment your jaw clenches or chest tightens, assign your Threat Dial a number from 0 to 10.",
        "Naming the number shifts brain activity from the amygdala alarm back to executive control.",
        "Never make a job, relationship, or money decision while your dial is above 6.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Stacking 10 Problems Into One Monster)",
      coreReality:
        "Under stress, the brain fuses ten separate friction points (a $60 bill, a late bus, a court fee next month, a slow HR reply) into one crushing cloud: 'Nothing is working.'",
      hackName: "90-Second Physiological Downshift + Single-Target Triage",
      hackSteps: [
        "Run 3 physiological sighs (two quick nasal inhales, one long slow mouth exhale) for 90 seconds to mechanically lower heart rate.",
        "Split the stressor pile into two columns: 'Actionable in the next 2 hours' vs. 'Parked on a dated list for tomorrow.'",
        "Execute only the single closest 10-minute target.",
      ],
    },
    part3: {
      interactivePrompt:
        "List your top 3 current stressors, score your Threat Dial (0–10), park two items on a dated list, and name the 10-minute action for Target #1.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "A calm operator in a high-stress room lowers the temperature for everyone around them.",
        BUILD_AN_EMPIRE:
          "Pressure bursts unmaintained pipes, but it drives turbines. Channel the PSI into one valve at a time.",
        CONQUER_YESTERDAY:
          "The old version of you let stress dictate the day. Today's version downshifts in 90 seconds and executes.",
        DARKCROWN:
          "Never let a bureaucratic hassle raise your pulse. Stay ice-cold while you dismantle the obstacle.",
      },
      proofExportBlurb:
        "Completed FM Work Module 11 (Stress Triage & Nervous-System Regulation): Practiced the 90-second physiological downshift and single-target problem isolation.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
  {
    id: "fm-work-12-manipulation",
    moduleNumber: 12,
    batch: 2,
    slug: "manipulation",
    title: "Module 12: Manipulation & Angle Defense",
    subtitle: "Retiring survival angles and spotting bottom-feeding setups before they hook you",
    track: "FINANCIAL_BALLAST",
    domainLink: "truthfulness",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Retiring the 'Work an Angle' Reflex)",
      coreReality:
        "In environments where asking straight gets you nothing, people learn to work angles: playing people against each other, manufacturing emergencies, or tailoring stories. Outside, working angles destroys every high-trust job and relationship you touch.",
      hackName: "The Front-Door Ask",
      hackSteps: [
        "Retire backdoor angles. If you need a schedule adjustment, tool, or extension, walk through the front door with clean facts.",
        "If the answer is no, accept the no cleanly without running a side hustle or guilt trip.",
        "Build a reputation as someone who never plays games with schedules or money.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Getting Played by Street Users & Predatory Sharks)",
      coreReality:
        "People with records get targeted by two kinds of manipulators: Plecostomus associates who use guilt ('you think you're better than us?') to pull you into favors, and predatory fintech/employers who exploit urgency.",
      hackName: "The 24-Hour Pause on Urgency & Guilt",
      hackSteps: [
        "Recognize the two manipulation levers: false urgency ('right now') and weaponized guilt/ego ('if you were solid').",
        "Deploy the automatic buffer: 'I do not make financial or schedule commitments on the spot. I will check my ledger and let you know tomorrow.'",
        "Audit financial offers against the Fiduciary vs. Plecostomus test before signing.",
      ],
    },
    part3: {
      interactivePrompt:
        "Rewrite one temptation to 'work an angle' into a clean Front-Door Ask, and write your 1-sentence 24-hour boundary for anyone pressuring you.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "When you refuse both to manipulate and to be manipulated, you model real integrity for everyone watching.",
        BUILD_AN_EMPIRE:
          "Clean contracts and front-door deals scale; backdoor angles always collapse under audit.",
        CONQUER_YESTERDAY:
          "Yesterday you worked angles to survive. Today you walk through the front door with your head up.",
        DARKCROWN:
          "Spot the bait, name the hook, and swim past it. Nobody plays an operator who reads the whole board.",
      },
      proofExportBlurb:
        "Completed FM Work Module 12 (Manipulation & Boundary Defense): Replaced indirect survival angles with direct front-door communication and 24-hour anti-coercion boundaries.",
      citation: CFPB_CREDIT_CITATION,
    },
  },
  {
    id: "fm-work-13-apathy",
    moduleNumber: 13,
    batch: 2,
    slug: "apathy",
    title: "Module 13: Disarming Apathy & Disappointment Fatigue",
    subtitle: "Breaking the 'why bother' freeze when rejections and slow progress drain your drive",
    track: "FM_WORK_STABILITY",
    domainLink: "discipline",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (Apathy Is Armor Against Disappointment)",
      coreReality:
        "Apathy ('I don't care anymore, none of this matters') is rarely laziness. It is the brain's emergency armor after getting hit by background-check rejections, supervision hoops, or slow financial progress. Pretending not to care hurts less than trying and hearing no.",
      hackName: "Call the Armor by Its Real Name",
      hackSteps: [
        "Identify the 'why bother' fog as Disappointment Fatigue — a temporary nervous-system freeze, not who you are.",
        "Reconnect to concrete physical stakes: sleeping in your own bed, controlling your own money, keeping your freedom.",
        "Refuse to let a corporate HR algorithm convince you to quit on your own life.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Waiting to Feel Motivated Before Moving)",
      coreReality:
        "If you wait until you feel inspired to submit the application, log your budget, or clean your space, apathy wins every time. Feelings follow physical motion, never the reverse.",
      hackName: "The 2-Minute Micro-Brick Protocol",
      hackSteps: [
        "When motivation is at 0%, shrink the next task to a 2-minute physical motion your brain cannot argue with.",
        "Put your work boots on, type the first sentence of the form, or walk outside for 120 seconds.",
        "Stack one 2-minute brick to break static friction and restart the flywheel.",
      ],
    },
    part3: {
      interactivePrompt:
        "Name the area where Disappointment Fatigue is heaviest right now, and define one 2-minute Micro-Brick action you will execute immediately.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Showing up on the days when you feel zero motivation is the exact difference between a wish and a legacy.",
        BUILD_AN_EMPIRE:
          "Professionals do not wait for inspiration; they run the checklist when it is raining and cold.",
        CONQUER_YESTERDAY:
          "One 2-minute brick laid on a dead-battery day is worth ten bricks laid when everything feels easy.",
        DARKCROWN:
          "The system counts on you getting tired and quitting quietly. Lay the next brick out of pure defiance.",
      },
      proofExportBlurb:
        "Completed FM Work Module 13 (Overcoming Apathy & Disappointment Fatigue): Deployed the 2-Minute Micro-Brick execution protocol to maintain daily momentum independent of mood.",
      citation: DOL_WORKFORCE_CITATION,
    },
  },
  {
    id: "fm-work-14-resentments",
    moduleNumber: 14,
    batch: 2,
    slug: "resentments",
    title: "Module 14: Resentment Eviction & Sovereign Focus",
    subtitle: "Evicting the people and institutions living rent-free in your head",
    track: "FM_WORK_STABILITY",
    domainLink: "emotionalRegulation",
    part1: {
      heading: "Part 1 — The Inside-Out Calibration (The Rent-Free Eviction Audit)",
      coreReality:
        "You may have real reasons to be angry — an unfair charge, a co-defendant who folded, an ex who walked, or a boss who judged your record. The trap isn't whether your anger is justified; the trap is burning YOUR sleep, focus, and freedom at 2:00 AM while they sleep fine.",
      hackName: "Stop Paying Their Rent With Your Future",
      hackSteps: [
        "Calculate the hourly cost of rehearsing courtroom or street grudges in your head.",
        "Recognize that every hour spent nursing a grudge is free labor donated to the person who wronged you.",
        "Cut their payroll off and redirect that mental RAM into your own build.",
      ],
    },
    part2: {
      heading: "Part 2 — The Friction Point (Using Resentment as Pre-Authorization to Blow Up)",
      coreReality:
        "Unchecked resentment is the #1 fuel tank for relapse and new charges because it hands you a righteous excuse: 'Look how dirty they did me!' Being right about how unfair they were will not unlock a cell door.",
      hackName: "The Sovereign Ledger Transfer",
      hackSteps: [
        "Write the resentment in cold ink: Who, What happened, and What asset it threatened (freedom, pride, money, safety).",
        "Separate 'Their Side of the Street' (past actions you do not control) from 'My Perimeter Rule' (how you block future access).",
        "Convert the heat into one measurable move that upgrades your income, credit, or freedom today.",
      ],
    },
    part3: {
      interactivePrompt:
        "Run the Sovereign Ledger Transfer on one active resentment: state what it is costing your focus, the perimeter rule that closes access, and the upgrade move you are funding instead.",
      motivationLookups: {
        CHANGE_THE_WORLD:
          "Dropping the poison does not excuse what happened — it frees your hands to build something they could never touch.",
        BUILD_AN_EMPIRE:
          "Failing operators obsess over old slights; empire builders reinvest every ounce of energy into the next asset.",
        CONQUER_YESTERDAY:
          "Yesterday you carried a 50-pound bag of old grudges up the hill. Today you drop the bag and move twice as fast.",
        DARKCROWN:
          "The ultimate victory is a clean record, a stacked bank account, and a mind so locked on your mission you forget their name.",
      },
      proofExportBlurb:
        "Completed FM Work Module 14 (Resentment Eviction & Focus Redirection): Executed the Sovereign Ledger Transfer to replace high-risk grievance loops with forward-looking stability actions.",
      citation: SAMHSA_RECOVERY_CITATION,
    },
  },
];

// Validate all 14 modules against INV-NO-ADVICE, INV-NO-DEADLINE, and Verified Citation on load.
for (const mod of FM_WORK_MODULES) {
  assertNoAdvice(mod.title);
  assertNoComputedDeadline(mod.title);
  buildPathItem({
    id: mod.id,
    kind: "context",
    title: mod.part3.proofExportBlurb,
    detail: mod.subtitle,
    citation: mod.part3.citation,
  });
}

export function getFMWorkModuleById(id: FMWorkModuleId): FMWorkModuleDefinition {
  const found = FM_WORK_MODULES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Unknown FM Work module id: ${id}`);
  }
  return found;
}

export function buildHighGravityGroundingInterrupt(
  urgencyBand: FMWorkUrgencyBand,
  threatDial: number,
  quarantineFlag: boolean,
): HighGravityGroundingInterrupt | null {
  const isHighGravity =
    quarantineFlag ||
    urgencyBand === "red" ||
    urgencyBand === "black" ||
    threatDial >= 8;

  if (!isHighGravity) {
    return null;
  }

  return {
    active: true,
    durationSeconds: 90,
    headline: "90-SECOND HIGH-GRAVITY GROUNDING INTERRUPT (CONTAINMENT MODE)",
    reason: `Triggered by urgencyBand=${urgencyBand}, threatDial=${threatDial}/10, quarantineFlag=${quarantineFlag}`,
    steps: [
      "00s–30s: Stop typing and put both feet flat on the floor. Run 3 physiological sighs (two quick inhales through the nose, one slow extended exhale through the mouth).",
      "30s–60s: Name 3 physical objects in the room out loud and drop your shoulders away from your ears. Do not send any text, email, or cash transfer for the next 20 minutes.",
      "60s–90s: Lock in your single safest physical harbor for the next 2 hours and contact 1 Tier 1 Ballast person if needed.",
    ],
    corruptedStateQuarantineNote:
      "Corrupted-State Quarantine Active: Your historical FM Score is frozen and protected. Nothing you built is wiped to zero while you downshift.",
  };
}

/**
 * Deterministic lightweight lookup router — zero multi-turn LLM history bloat.
 */
export function resolveFMWorkLookupPayload(
  payload: FMWorkLookupPayload,
): FMWorkLookupResolution {
  const module = getFMWorkModuleById(payload.activeModuleId);
  const trackSpec = FM_WORK_TRACKS[payload.track];
  const selectedMotivationCopy =
    module.part3.motivationLookups[payload.motivationMode];
  const highGravityInterrupt = buildHighGravityGroundingInterrupt(
    payload.urgencyBand,
    payload.threatDial,
    payload.quarantineFlag,
  );

  const activePartContent =
    payload.partIndex === 1
      ? ({ partIndex: 1 as const, content: module.part1 })
      : payload.partIndex === 2
        ? ({ partIndex: 2 as const, content: module.part2 })
        : ({ partIndex: 3 as const, content: module.part3 });

  return {
    payload,
    trackSpec,
    module,
    selectedMotivationCopy,
    highGravityInterrupt,
    activePartContent,
    disclaimer: NOT_LEGAL_ADVICE,
  };
}

/**
 * Evaluates a user's interactive FM Work reflection and optional external proof share
 * while enforcing all 4 core Felons Melon invariants:
 *   - INV-WARRANT-SAFE-FLUSH
 *   - INV-MEMBRANE-ISOLATION
 *   - INV-NO-ADVICE & INV-NO-DEADLINE
 *   - INV-USER-COPY-FIRST & INV-CONSENT-PER-ARTIFACT
 */
export function evaluateFMWorkModuleSubmission(
  input: FMWorkSubmissionInput,
): FMWorkSubmissionEvaluation {
  const mod = getFMWorkModuleById(input.moduleId);
  const selectedMotivationCopy =
    mod.part3.motivationLookups[input.motivationMode];

  // Invariant 3: Verify no advice or computed deadlines in proof export blurb
  buildPathItem({
    id: mod.id,
    kind: "context",
    title: mod.part3.proofExportBlurb,
    detail: mod.subtitle,
    citation: mod.part3.citation,
  });

  // Invariant 2: Warrant-Safe Open-Case Auto-Flush + Immediate Attorney Triage
  const attorneyUrgency = detectImmediateAttorneyUrgency(input.rawReflectionText);
  const flushedCheck = flushUnadjudicatedOpenCaseContent(input.rawReflectionText);
  const shouldFlush =
    flushedCheck.flushed ||
    attorneyUrgency.requiresImmediateAttorney ||
    Boolean(input.hasExplicitOpenCaseFlag);

  const warrantSafeFlush = {
    flushed: shouldFlush,
    persistedReflectionText: shouldFlush
      ? "[FLUSHED BY FM WARRANT-SAFE POLICY: Open/unadjudicated case details are never stored. Re-enter only after final adjudication.]"
      : flushedCheck.persistedText,
    matchedOpenCaseLabels: Array.from(
      new Set([
        ...flushedCheck.matchedLabels,
        ...attorneyUrgency.triggersMatched,
      ]),
    ),
    sparkyNotice: shouldFlush
      ? flushedCheck.sparkyNotice ??
        attorneyUrgency.attorneyDirective ??
        IMMEDIATE_ATTORNEY_TRIAGE_DIRECTIVE
      : null,
  };

  const pendingChargePlaceholder: PendingChargePlaceholder | null = shouldFlush
    ? attorneyUrgency.dashboardPlaceholder ?? {
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
        label: "Pending Legal Review Placeholder (Zero Case Facts Stored)",
        subtext:
          "Next step: Speak with a licensed defense attorney first. No incident details were saved.",
        storedFactsCount: 0,
      }
    : null;

  // Invariant 1: Strict 3-Column Membrane Isolation
  // Raw reflection is ALWAYS `recovery_core` (`private`) and blocked from external export.
  // The standardized proof blurb is `employment_inference` and only exported when requested AND clean.
  const membraneBoundary = enforceMembraneExportBoundary([
    {
      id: `${mod.id}-raw-reflection`,
      label: `${mod.title} Raw Personal Reflection`,
      rawText: input.rawReflectionText,
      category: "recovery_core",
      disposition: "private",
    },
    {
      id: `${mod.id}-proof-blurb`,
      label: mod.part3.proofExportBlurb,
      rawText: mod.part3.proofExportBlurb,
      category: "employment_inference",
      disposition:
        input.shareProofExternally && !shouldFlush ? "shared" : "private",
    },
  ]);

  const grainAudit = auditCustomGrainForExport(input.rawReflectionText);

  // Invariant 4: INV-USER-COPY-FIRST & INV-CONSENT-PER-ARTIFACT via fm-publication
  let publicationReceipt: Publication | null = null;
  if (input.shareProofExternally && !shouldFlush) {
    const world = createPublicationWorld();
    const destId = input.destinationId ?? "employer-proof-packet";
    registerDestination(world, {
      id: destId,
      name: "FM Verified Character & Skill Proof Packet",
      supportsUnpublish: true,
    });

    const narrativeId = `narrative-${input.userId}-${mod.id}`;
    const artifactId = `artifact-${input.userId}-${mod.id}`;
    registerArtifact(world, {
      id: artifactId,
      narrativeId,
      userId: input.userId,
      label: mod.part3.proofExportBlurb,
    });

    if (input.userCopyDeliveredFirst) {
      recordDeliveryToUser(world, narrativeId, new Date().toISOString());
    }

    publicationReceipt = approvePublication(world, {
      artifactId,
      destinationId: destId,
      consentId: input.artifactConsentId ?? "",
      approvedByUserAt: new Date().toISOString(),
      idempotencyKey: `idem-${artifactId}-${input.artifactConsentId ?? "none"}`,
    });
  }

  return {
    moduleId: mod.id,
    motivationMode: input.motivationMode,
    selectedMotivationCopy,
    warrantSafeFlush,
    attorneyUrgency,
    pendingChargePlaceholder,
    membraneBoundary,
    grainAudit,
    publicationReceipt,
    disclaimer: NOT_LEGAL_ADVICE,
  };
}
