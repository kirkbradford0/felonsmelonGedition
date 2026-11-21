/**
 * Felon's Melon — Master UX Flow State Machine & Canonical 10x10 Triage Engine
 * Governing file for user routing, intake lanes, safety/corrupted-state quarantine
 * (including 1.0 Gabriel risk > 70 override), Sparky interview handoff,
 * canonical Top 100 Reentry Needs (10 categories x 10 items), and milestone progression.
 */

export type FMLane =
  | "fresh_start"
  | "rebuild"
  | "court_prep"
  | "employment"
  | "debt_relief";

export type UserFlowState =
  | "INTAKE_TRIAGE"
  | "CONSENT_GATE"
  | "CORRUPTED_STATE_QUARANTINE"
  | "DAILY_CHECKIN_ACTIVE"
  | "DASHBOARD_HUB"
  | "PROOF_PACKET_REVIEW"
  | "RECRUITER_UNLOCK_READY";

export type UserOperatingMode =
  | "intensive_day_treatment"
  | "iop_work_juggle"
  | "full_time_work_push"
  | "court_supervision_focus"
  | "first_72_hours";

export interface UserSessionContext {
  userId: string;
  lane: FMLane;
  /** User-selectable operating mode that dynamically adjusts triage priorities & schedule blocks */
  userMode?: UserOperatingMode;
  isCrisis: boolean;
  isBadDay: boolean;
  corruptedStateDetected: boolean;
  /** 1.0 Mythos architecture: Gabriel hard override fires automatically when riskScore > 70 */
  riskScore?: number;
  cleanCheckinStreak: number;
  fmScore: number;
  onboardingComplete: boolean;
  consentGranted: boolean;
}

export type ActiveCoachId = "sparky" | "nikola" | "gabriel";

export interface FlowResolution {
  targetState: UserFlowState;
  route: string;
  activeCoach: ActiveCoachId;
  bannerMessage?: string;
}

/**
 * Determines the exact next UI route and state for the user
 */
export function resolveNextUserFlow(ctx: UserSessionContext): FlowResolution {
  // 1. Safety & Crisis Override (Highest Priority - Harbor / Gabriel mode; includes 1.0 riskScore > 70)
  if (
    ctx.isCrisis ||
    ctx.corruptedStateDetected ||
    (typeof ctx.riskScore === "number" && ctx.riskScore > 70)
  ) {
    return {
      targetState: "CORRUPTED_STATE_QUARANTINE",
      route: "/app/safety-gate",
      activeCoach: "gabriel",
      bannerMessage:
        "Safety protocol active. Taking it one step at a time—your historical progress is frozen and protected.",
    };
  }

  // 2. Consent Gate
  if (!ctx.consentGranted) {
    return {
      targetState: "CONSENT_GATE",
      route: "/auth/consent",
      activeCoach: "sparky",
      bannerMessage:
        "Review your privacy rights. Your data never leaves your control.",
    };
  }

  // 3. Initial Onboarding / Triage
  if (!ctx.onboardingComplete) {
    return {
      targetState: "INTAKE_TRIAGE",
      route: "/start/triage",
      activeCoach: "sparky",
      bannerMessage:
        "Tell us what you need right now so we can set up your dashboard.",
    };
  }

  // 4. Milestone Check: Recruiter Unlock Ready (90+ clean streak & FM Score >= 70)
  if (ctx.cleanCheckinStreak >= 90 && ctx.fmScore >= 70) {
    return {
      targetState: "RECRUITER_UNLOCK_READY",
      route: "/app/recruiter-gate",
      activeCoach: "nikola",
      bannerMessage:
        "Milestone reached: Your 90-day clean record is verified and ready for verified employer matching.",
    };
  }

  // 5. Default Active Loop: Dashboard & Daily Check-in
  return {
    targetState: "DASHBOARD_HUB",
    route: "/app/dashboard",
    activeCoach: ctx.lane === "employment" ? "nikola" : "sparky",
    bannerMessage: ctx.isBadDay
      ? "Low energy day detected. We are keeping today light and focused on one small win."
      : "Day " + ctx.cleanCheckinStreak + " check-in ready. Let’s stack proof.",
  };
}

export type TriageCategoryId =
  | "housing"
  | "transportation"
  | "employment_income"
  | "documents_id"
  | "money_legal"
  | "parole_probation"
  | "health_insurance"
  | "mental_health_recovery"
  | "family_relationships"
  | "basics_education_daily";

export interface TriageCategoryDefinition {
  id: TriageCategoryId;
  number: number;
  title: string;
  lane: FMLane;
  firstStep: string;
  interviewQuote?: string;
  defaultPrecheckedFromInterview?: boolean;
  items: string[];
}

/**
 * Canonical 10 Categories x 10 Items = 100 Reentry Needs
 * Sourced verbatim from "Felon's Melon Top 100 Reentry Needs.md" + "FM Triage Pop-up.html"
 */
export const TRIAGE_CATEGORIES: TriageCategoryDefinition[] = [
  {
    id: "housing",
    number: 1,
    title: "Housing",
    lane: "fresh_start",
    firstStep: "Line up a place to sleep for the next 30 days.",
    interviewQuote: "You said you’re at a friend’s place until the end of the month.",
    defaultPrecheckedFromInterview: true,
    items: [
      "Finding a place to sleep the first night out",
      "Finding transitional or sober living",
      "Renting with a record (landlord background checks)",
      "Coming up with first month, last month, and deposit",
      "Getting on public housing or Section 8 waitlists",
      "Staying housed when income is unstable",
      "Rooming with family or friends without it blowing up",
      "Finding housing that meets parole conditions",
      "Getting utilities turned on with no credit history",
      "Avoiding eviction, or recovering from one",
    ],
  },
  {
    id: "transportation",
    number: 2,
    title: "Transportation",
    lane: "fresh_start",
    firstStep: "Map the route to your next appointment or check-in.",
    items: [
      "Getting a bus pass or reduced-fare transit card",
      "Getting a state ID",
      "Reinstating a suspended or revoked driver's license",
      "Paying off fines that block your license",
      "Getting to work when you have no car",
      "Getting to parole or probation check-ins",
      "Getting to appointments (medical, court, treatment)",
      "Buying an affordable used car",
      "Getting car insurance with a record or a lapse",
      "Installing or handling an ignition interlock device",
    ],
  },
  {
    id: "employment_income",
    number: 3,
    title: "Employment and Income",
    lane: "employment",
    firstStep: "Pick three employers that hire people with records and apply to one today.",
    interviewQuote: "You said you need steady work that will hire you with a record.",
    defaultPrecheckedFromInterview: true,
    items: [
      "Writing a resume with gaps",
      "Explaining your record in an interview",
      "Finding felon-friendly employers",
      "Knowing which jobs and licenses are off-limits",
      "Getting clothes and tools for work",
      "Day labor and quick-cash options while you search",
      "Getting a work reference",
      "Using the Work Opportunity Tax Credit and fidelity bonding to help employers say yes",
      "Starting a business or freelancing",
      "Handling a job loss without spiraling",
    ],
  },
  {
    id: "documents_id",
    number: 4,
    title: "Documents and ID",
    lane: "fresh_start",
    firstStep: "List which IDs you have and order the missing ones.",
    interviewQuote: "You said your state ID expired while you were away.",
    defaultPrecheckedFromInterview: true,
    items: [
      "Getting a birth certificate",
      "Replacing a Social Security card",
      "Getting a state ID or driver's license",
      "Getting your prison or jail release paperwork",
      "Getting copies of your court records",
      "Getting a passport",
      "Fixing errors on your background check",
      "Finding out what is actually on your record",
      "Getting your property back from the facility",
      "Keeping all your documents safe and in one place",
    ],
  },
  {
    id: "money_legal",
    number: 5,
    title: "Money and Legal",
    lane: "debt_relief",
    firstStep: "Check which benefits you qualify for and list court fines/fees.",
    items: [
      "Opening a bank account",
      "Understanding restitution, fines, and fees",
      "Setting up a payment plan for court debt",
      "Rebuilding credit",
      "Dealing with child support that built up while inside",
      "Handling old debt and collections",
      "Filing taxes",
      "Learning about expungement or record sealing",
      "Applying for a certificate of rehabilitation or pardon",
      "Finding free or low-cost legal help",
    ],
  },
  {
    id: "parole_probation",
    number: 6,
    title: "Parole, Probation, and Compliance",
    lane: "court_prep",
    firstStep: "Put every check-in and deadline on one calendar.",
    interviewQuote: "You said you report twice a month and keep missing the dates.",
    defaultPrecheckedFromInterview: true,
    items: [
      "Knowing exactly what your conditions are",
      "Talking to your PO honestly and early",
      "What to do after a dirty UA",
      "Handling a missed check-in or appointment",
      "Getting travel permission",
      "Getting a curfew or condition modified",
      "Paying supervision fees",
      "Knowing your rights if you are questioned or searched",
      "Finishing required classes or programs",
      "Getting early termination of supervision",
    ],
  },
  {
    id: "health_insurance",
    number: 7,
    title: "Health and Insurance",
    lane: "fresh_start",
    firstStep: "Find a clinic that takes your coverage or sign up for Medicaid.",
    items: [
      "Signing up for Medicaid or health insurance",
      "Finding a primary care doctor",
      "Getting prescriptions filled and affordable",
      "Dental care",
      "Vision care",
      "Getting medical records",
      "Continuing treatment you started inside",
      "Finding free or sliding-scale clinics",
      "Getting a medical issue looked at without fear of cost",
      "Learning how to navigate the insurance system",
    ],
  },
  {
    id: "mental_health_recovery",
    number: 8,
    title: "Mental Health and Recovery",
    lane: "rebuild",
    firstStep: "Choose one meeting, counselor, or appointment to attend this week.",
    items: [
      "Finding a therapist or counselor",
      "Getting an ADHD, autism, or other evaluation",
      "Finding medication management",
      "Finding AA, NA, or other recovery meetings",
      "Finding a sponsor or recovery peer",
      "Handling cravings and triggers",
      "Handling overwhelm and executive dysfunction",
      "Knowing what to do after a relapse or slip",
      "Finding crisis and support lines",
      "Processing the transition and what prison did to you",
    ],
  },
  {
    id: "family_relationships",
    number: 9,
    title: "Family and Relationships",
    lane: "rebuild",
    firstStep: "Name the three support people you can call when things get heavy.",
    items: [
      "Talking to your spouse or partner after release",
      "Reconnecting with your kids",
      "Handling custody and visitation",
      "Repairing trust with family",
      "Finding new friends who are not part of the old pattern",
      "Dealing with loneliness",
      "Setting boundaries with people from your past",
      "Dating and telling someone about your record",
      "Supporting a family member who is still inside",
      "Handling stigma from your own community or church",
    ],
  },
  {
    id: "basics_education_daily",
    number: 10,
    title: "Basics, Education, and Daily Life",
    lane: "fresh_start",
    firstStep: "Lock in food assistance, working phone service, and a daily routine.",
    items: [
      "Getting food assistance (SNAP, food banks)",
      "Getting a phone and a plan",
      "Getting internet access",
      "Getting an email address and learning the basic tools",
      "Getting clothing and hygiene items",
      "Getting a GED or high school equivalency",
      "Finding trade training or certifications",
      "Getting financial aid for school with a record",
      "Finding a routine and structure for the day",
      "Veterans benefits and veteran-specific resources",
    ],
  },
];

/**
 * The 10 high-frequency first-out items called out in "Felon's Melon Top 100 Reentry Needs.md":
 * state ID, housing the first night, bus pass, health insurance, talking to your PO,
 * the dirty UA conversation, work with a record, bank account, recovery meetings, and food assistance.
 */
const TOP_10_PRIORITY_LABELS = new Set([
  "Finding a place to sleep the first night out",
  "Getting a bus pass or reduced-fare transit card",
  "Finding felon-friendly employers",
  "Getting a state ID or driver's license",
  "Opening a bank account",
  "Talking to your PO honestly and early",
  "What to do after a dirty UA",
  "Signing up for Medicaid or health insurance",
  "Finding AA, NA, or other recovery meetings",
  "Getting food assistance (SNAP, food banks)",
]);

export interface TriageNeedItem {
  id: string;
  code: string;
  label: string;
  categoryId: TriageCategoryId;
  categoryNumber: number;
  categoryTitle: string;
  firstStep: string;
  lane: FMLane;
  urgency: "immediate" | "stabilize" | "growth";
  isTopTenPriority: boolean;
}

export const TRIAGE_NEEDS_CATALOG: TriageNeedItem[] = TRIAGE_CATEGORIES.flatMap(
  (category, catIdx) =>
    category.items.map((label, idx) => {
      const itemNum = catIdx * 10 + idx + 1;
      const isTopTenPriority = TOP_10_PRIORITY_LABELS.has(label);
      const urgency: TriageNeedItem["urgency"] =
        isTopTenPriority || idx < 3
          ? "immediate"
          : idx < 7
            ? "stabilize"
            : "growth";

      return {
        id: `need-${String(itemNum).padStart(3, "0")}`,
        code: `FM-${String(itemNum).padStart(3, "0")}`,
        label: label.trim(),
        categoryId: category.id,
        categoryNumber: category.number,
        categoryTitle: category.title,
        firstStep: category.firstStep,
        lane: category.lane,
        urgency,
        isTopTenPriority,
      };
    }),
);

export interface DashboardAreaTile {
  categoryId: TriageCategoryId;
  title: string;
  firstStep: string;
  lane: FMLane;
  source: "interview" | "added_by_user";
  interviewQuote?: string;
  selectedNeeds: string[];
}

export function buildDashboardAreaTilesFromTriage(
  selectedNeedIds: string[],
  interviewCategoryIds: TriageCategoryId[] = [
    "housing",
    "employment_income",
    "documents_id",
    "parole_probation",
  ],
): DashboardAreaTile[] {
  const interviewSet = new Set<TriageCategoryId>(interviewCategoryIds);
  const selectedItems = TRIAGE_NEEDS_CATALOG.filter((item) =>
    selectedNeedIds.includes(item.id),
  );

  const activeCategoryIds = new Set<TriageCategoryId>(interviewCategoryIds);
  for (const item of selectedItems) {
    activeCategoryIds.add(item.categoryId);
  }

  return TRIAGE_CATEGORIES.filter((cat) => activeCategoryIds.has(cat.id)).map(
    (cat) => {
      const catNeeds = selectedItems
        .filter((item) => item.categoryId === cat.id)
        .map((item) => item.label);

      return {
        categoryId: cat.id,
        title: cat.title,
        firstStep: cat.firstStep,
        lane: cat.lane,
        source: interviewSet.has(cat.id) ? "interview" : "added_by_user",
        interviewQuote: interviewSet.has(cat.id) ? cat.interviewQuote : undefined,
        selectedNeeds: catNeeds,
      };
    },
  );
}

export const FM_LANE_META: Record<
  FMLane,
  { title: string; subtitle: string; badgeColor: string; coach: ActiveCoachId }
> = {
  fresh_start: {
    title: "Fresh Start",
    subtitle: "First 72 Hours · ID · Housing · Basics",
    badgeColor: "#00FF41",
    coach: "sparky",
  },
  rebuild: {
    title: "Rebuild",
    subtitle: "Routine · Recovery · Sundown Protection",
    badgeColor: "#FF5A7A",
    coach: "sparky",
  },
  court_prep: {
    title: "Court Prep",
    subtitle: "Fact Organization · Proof Binder · Supervision",
    badgeColor: "#FFD046",
    coach: "sparky",
  },
  employment: {
    title: "Employment",
    subtitle: "Fair-Chance Work · Disclosure · Recruiter Unlock",
    badgeColor: "#38BDF8",
    coach: "nikola",
  },
  debt_relief: {
    title: "Debt & Stability",
    subtitle: "Fines · Restitution · Monthly Pressure Relief",
    badgeColor: "#A78BFA",
    coach: "sparky",
  },
};

export function isFMLane(value: unknown): value is FMLane {
  return (
    value === "fresh_start" ||
    value === "rebuild" ||
    value === "court_prep" ||
    value === "employment" ||
    value === "debt_relief"
  );
}

export function derivePrimaryLaneFromTriage(selectedIds: string[]): FMLane {
  const counts: Record<FMLane, number> = {
    fresh_start: 0,
    rebuild: 0,
    court_prep: 0,
    employment: 0,
    debt_relief: 0,
  };

  for (const id of selectedIds) {
    const item = TRIAGE_NEEDS_CATALOG.find((entry) => entry.id === id);
    if (item) {
      counts[item.lane] += 1;
    }
  }

  let bestLane: FMLane = "fresh_start";
  let bestCount = -1;

  for (const lane of Object.keys(counts) as FMLane[]) {
    if (counts[lane] > bestCount) {
      bestCount = counts[lane];
      bestLane = lane;
    }
  }

  return bestLane;
}

export const FM_MASTER_FLOW_STORAGE_KEY = "fm:master-flow-context:v1";
export const FM_MASTER_TRIAGE_SELECTIONS_KEY = "fm:master-triage-selections:v1";
export const FM_MASTER_TRIAGE_AREAS_KEY = "fm:master-triage-areas:v1";
export const FM_TREATMENT_SCHEDULE_STORAGE_KEY = "fm:treatment-schedule:v1";

export type TreatmentScheduleTemplateId =
  | "intensive_6hr_split"
  | "iop_morning"
  | "iop_evening"
  | "gop_maintenance";

export type ScheduleDayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export interface TreatmentTimeBlock {
  id: string;
  label: string;
  kind: "clinical_group" | "staff_report_break" | "ua_window" | "po_checkin" | "work_shift";
  days: ScheduleDayOfWeek[];
  startTime: string;
  endTime: string;
  hoursPerDay: number;
  notes: string;
}

export interface TreatmentScheduleTemplate {
  id: TreatmentScheduleTemplateId;
  title: string;
  shortLabel: string;
  recommendedUserMode: UserOperatingMode;
  weeklyClinicalHours: number;
  workShiftCompatibility: string;
  summary: string;
  blocks: TreatmentTimeBlock[];
}

export const TREATMENT_SCHEDULE_TEMPLATES: Record<
  TreatmentScheduleTemplateId,
  TreatmentScheduleTemplate
> = {
  intensive_6hr_split: {
    id: "intensive_6hr_split",
    title: "Intensive / Day Treatment (6 Hrs/Day Split: 8–11 AM & 12–3 PM)",
    shortLabel: "Intensive (8–11 & 12–3)",
    recommendedUserMode: "intensive_day_treatment",
    weeklyClinicalHours: 30,
    workShiftCompatibility: "Evenings (after 3:30 PM) & Weekends only",
    summary:
      "Standard 6-hour daily residential/PHP clinical schedule: 8:00–11:00 AM morning group, 11:00–12:00 PM break while staff write clinical reports, and 12:00–3:00 PM afternoon group (Mon–Fri).",
    blocks: [
      {
        id: "blk-intensive-am",
        label: "Intensive Morning Clinical Block",
        kind: "clinical_group",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "08:00",
        endTime: "11:00",
        hoursPerDay: 3,
        notes: "Mandatory morning group & process session",
      },
      {
        id: "blk-intensive-break",
        label: "Staff Report Charting & Lunch Break",
        kind: "staff_report_break",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "11:00",
        endTime: "12:00",
        hoursPerDay: 1,
        notes: "Clinical staff documentation hour · Quick errands / PO call window",
      },
      {
        id: "blk-intensive-pm",
        label: "Intensive Afternoon Clinical Block",
        kind: "clinical_group",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "12:00",
        endTime: "15:00",
        hoursPerDay: 3,
        notes: "Afternoon CBT / relapse prevention / skills block",
      },
      {
        id: "blk-intensive-ua",
        label: "Morning UA Call-In & Drop Window",
        kind: "ua_window",
        days: ["Mon", "Wed", "Fri"],
        startTime: "06:30",
        endTime: "07:30",
        hoursPerDay: 1,
        notes: "Check color/line before 8:00 AM group",
      },
    ],
  },
  iop_morning: {
    id: "iop_morning",
    title: "I.O.P. Morning Track (9:00 AM – 12:00 PM · Mon/Wed/Fri)",
    shortLabel: "I.O.P. Morning (9–12 M/W/F)",
    recommendedUserMode: "iop_work_juggle",
    weeklyClinicalHours: 9,
    workShiftCompatibility: "Afternoon/Swing Shifts (1:00 PM+) Daily + Full Days Tue/Thu/Sat/Sun",
    summary:
      "3 days/week, 3 hours/session (9 hrs/wk total). Keeps every afternoon and full Tue/Thu open for work shifts, ID appointments, and PO check-ins.",
    blocks: [
      {
        id: "blk-iop-am",
        label: "I.O.P. Morning Group Session",
        kind: "clinical_group",
        days: ["Mon", "Wed", "Fri"],
        startTime: "09:00",
        endTime: "12:00",
        hoursPerDay: 3,
        notes: "Intensive Outpatient 3-hour block (True North / clinical format)",
      },
      {
        id: "blk-iop-ua",
        label: "Random UA Check Window",
        kind: "ua_window",
        days: ["Tue", "Thu"],
        startTime: "07:00",
        endTime: "08:00",
        hoursPerDay: 1,
        notes: "Log confirmation receipt for Proof Dossier",
      },
    ],
  },
  iop_evening: {
    id: "iop_evening",
    title: "I.O.P. Evening Track (6:00 PM – 9:00 PM · Mon/Wed/Fri)",
    shortLabel: "I.O.P. Evening (6–9 M/W/F)",
    recommendedUserMode: "iop_work_juggle",
    weeklyClinicalHours: 9,
    workShiftCompatibility: "Full Day Shift (6:00 AM – 5:00 PM) Mon–Fri + Weekends",
    summary:
      "Built for members working full-time day shifts (trades, warehouse, auto, construction) who attend 3-hour I.O.P. sessions after work.",
    blocks: [
      {
        id: "blk-iop-pm",
        label: "I.O.P. Evening Group Session",
        kind: "clinical_group",
        days: ["Mon", "Wed", "Fri"],
        startTime: "18:00",
        endTime: "21:00",
        hoursPerDay: 3,
        notes: "Post-work evening I.O.P. block · Protects 6:33 PM sundown window",
      },
      {
        id: "blk-day-shift",
        label: "Day Shift Work Window",
        kind: "work_shift",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "07:30",
        endTime: "16:30",
        hoursPerDay: 8,
        notes: "40-hour workweek compatible",
      },
    ],
  },
  gop_maintenance: {
    id: "gop_maintenance",
    title: "G.O.P. / General Outpatient Maintenance (2 Hrs/Wk)",
    shortLabel: "G.O.P. / Aftercare (2h/wk)",
    recommendedUserMode: "full_time_work_push",
    weeklyClinicalHours: 2,
    workShiftCompatibility: "Full-Time Any Shift (40+ hrs/wk)",
    summary:
      "Step-down General Outpatient aftercare: 1 weekly group + 1 individual check-in. Maximum bandwidth for 40+ hr work and 90-day Recruiter Unlock.",
    blocks: [
      {
        id: "blk-gop-wed",
        label: "G.O.P. Weekly Group & 1-on-1",
        kind: "clinical_group",
        days: ["Wed"],
        startTime: "17:30",
        endTime: "19:30",
        hoursPerDay: 2,
        notes: "Weekly continuing care & verification sign-off",
      },
    ],
  },
};

export interface UserOperatingModeDefinition {
  id: UserOperatingMode;
  title: string;
  badge: string;
  lane: FMLane;
  defaultScheduleTemplate: TreatmentScheduleTemplateId;
  description: string;
  priorityCategories: TriageCategoryId[];
}

export const USER_OPERATING_MODES: Record<UserOperatingMode, UserOperatingModeDefinition> = {
  intensive_day_treatment: {
    id: "intensive_day_treatment",
    title: "Intensive Treatment Mode (8–11 & 12–3 Blocked)",
    badge: "30h/wk Clinical · Evening Work Only",
    lane: "rebuild",
    defaultScheduleTemplate: "intensive_6hr_split",
    description:
      "Adjusts triage & dashboard for 6-hour daily treatment (8–11 AM & 12–3 PM). Prioritizes recovery attendance proof, Medicaid, PO compliance, and blocks out 8–3 day shifts.",
    priorityCategories: [
      "mental_health_recovery",
      "parole_probation",
      "health_insurance",
      "transportation",
      "housing",
    ],
  },
  iop_work_juggle: {
    id: "iop_work_juggle",
    title: "I.O.P. + Work Juggling Mode (9h/wk Clinical)",
    badge: "I.O.P. + Shift Work Balance",
    lane: "employment",
    defaultScheduleTemplate: "iop_morning",
    description:
      "Balances 3-day/week I.O.P. (morning or evening) with fair-chance shift work, bus/transit routing, and random UA windows.",
    priorityCategories: [
      "employment_income",
      "mental_health_recovery",
      "transportation",
      "parole_probation",
    ],
  },
  full_time_work_push: {
    id: "full_time_work_push",
    title: "Full-Time Work & Recruiter Push Mode",
    badge: "40h Workweek · 90-Day Gate",
    lane: "employment",
    defaultScheduleTemplate: "gop_maintenance",
    description:
      "Prioritizes immediate felon-friendly job placement, WOTC/bonding packets, and stacking 90 clean check-ins for Recruiter Unlock.",
    priorityCategories: [
      "employment_income",
      "documents_id",
      "transportation",
      "money_legal",
    ],
  },
  court_supervision_focus: {
    id: "court_supervision_focus",
    title: "Court & Supervision Defense Mode",
    badge: "Proof Binder · PO Compliance",
    lane: "court_prep",
    defaultScheduleTemplate: "iop_evening",
    description:
      "Prioritizes court date prep, PO check-in calendars, dirty-UA mitigation plans, and your verified Character Dossier.",
    priorityCategories: [
      "parole_probation",
      "money_legal",
      "documents_id",
      "mental_health_recovery",
    ],
  },
  first_72_hours: {
    id: "first_72_hours",
    title: "First 72 Hours Survival Mode",
    badge: "Just Released · Basics First",
    lane: "fresh_start",
    defaultScheduleTemplate: "intensive_6hr_split",
    description:
      "Strips away noise and focuses strictly on tonight's bed, state ID, SNAP/food, working phone, and first PO report.",
    priorityCategories: [
      "housing",
      "documents_id",
      "basics_education_daily",
      "parole_probation",
    ],
  },
};

export interface SavedUserTreatmentSchedule {
  templateId: TreatmentScheduleTemplateId;
  userMode: UserOperatingMode;
  customBlocks: TreatmentTimeBlock[];
  attendanceLoggedToday: boolean;
}

export function loadUserTreatmentSchedule(): SavedUserTreatmentSchedule {
  const fallback: SavedUserTreatmentSchedule = {
    templateId: "intensive_6hr_split",
    userMode: "intensive_day_treatment",
    customBlocks: [],
    attendanceLoggedToday: false,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(FM_TREATMENT_SCHEDULE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedUserTreatmentSchedule>;
    return {
      templateId:
        parsed.templateId && parsed.templateId in TREATMENT_SCHEDULE_TEMPLATES
          ? parsed.templateId
          : fallback.templateId,
      userMode:
        parsed.userMode && parsed.userMode in USER_OPERATING_MODES
          ? parsed.userMode
          : fallback.userMode,
      customBlocks: Array.isArray(parsed.customBlocks) ? parsed.customBlocks : [],
      attendanceLoggedToday: Boolean(parsed.attendanceLoggedToday),
    };
  } catch {
    return fallback;
  }
}

export function saveUserTreatmentSchedule(schedule: SavedUserTreatmentSchedule): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      FM_TREATMENT_SCHEDULE_STORAGE_KEY,
      JSON.stringify(schedule),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export const DEFAULT_USER_SESSION_CONTEXT: UserSessionContext = {
  userId: "anonymous",
  lane: "fresh_start",
  userMode: "intensive_day_treatment",
  isCrisis: false,
  isBadDay: false,
  corruptedStateDetected: false,
  riskScore: 15,
  cleanCheckinStreak: 7,
  fmScore: 82,
  onboardingComplete: true,
  consentGranted: true,
};

export function loadClientSessionContext(
  overrides?: Partial<UserSessionContext>,
): UserSessionContext {
  if (typeof window === "undefined") {
    return { ...DEFAULT_USER_SESSION_CONTEXT, ...overrides };
  }

  try {
    const raw = window.localStorage.getItem(FM_MASTER_FLOW_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_USER_SESSION_CONTEXT, ...overrides };
    }
    const parsed = JSON.parse(raw) as Partial<UserSessionContext>;
    return {
      ...DEFAULT_USER_SESSION_CONTEXT,
      ...parsed,
      lane: isFMLane(parsed.lane) ? parsed.lane : DEFAULT_USER_SESSION_CONTEXT.lane,
      ...overrides,
    };
  } catch {
    return { ...DEFAULT_USER_SESSION_CONTEXT, ...overrides };
  }
}

export function saveClientSessionContextPatch(
  patch: Partial<UserSessionContext>,
): UserSessionContext {
  const current = loadClientSessionContext();
  const next: UserSessionContext = {
    ...current,
    ...patch,
    lane: isFMLane(patch.lane ?? current.lane)
      ? (patch.lane ?? current.lane)
      : "fresh_start",
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FM_MASTER_FLOW_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  return next;
}

export function loadTriageSelections(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(FM_MASTER_TRIAGE_SELECTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveTriageSelections(ids: string[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(FM_MASTER_TRIAGE_SELECTIONS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadInterviewPrecheckedAreas(): TriageCategoryId[] {
  const defaults: TriageCategoryId[] = [
    "housing",
    "employment_income",
    "documents_id",
    "parole_probation",
  ];
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(FM_MASTER_TRIAGE_AREAS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TriageCategoryId[]) : defaults;
  } catch {
    return defaults;
  }
}

export function saveInterviewPrecheckedAreas(areas: TriageCategoryId[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FM_MASTER_TRIAGE_AREAS_KEY, JSON.stringify(areas));
  } catch {
    // Ignore storage quota errors
  }
}
