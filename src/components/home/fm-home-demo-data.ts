export type ModuleHighlight = {
  title: string;
  description: string;
};

export type ProofSignal = {
  label: string;
  value: string;
  tone: "emerald" | "sky" | "amber";
};

export type LessonCard = {
  title: string;
  summary: string;
};

export type StateResourceCategory =
  | "housing"
  | "jobs"
  | "idGuidance"
  | "treatment"
  | "food"
  | "transportation"
  | "legalAid"
  | "probationParole";

export type StateResourceItem = {
  title: string;
  detail: string;
  phone?: string;
};

export type StateResourceBundle = {
  code: string;
  name: string;
  categories: Record<StateResourceCategory, StateResourceItem[]>;
};

export type GoalTemplate = {
  id: string;
  title: string;
  category: "employment" | "sobriety" | "housing" | "finances" | "family" | "education" | "mental";
  horizon: "short" | "weekly";
  progress: number;
  done: boolean;
};

export type BudgetCategory = {
  id: string;
  name: string;
  planned: number;
  spent: number;
};

export const HOMEPAGE_MODULE_HIGHLIGHTS: ModuleHighlight[] = [
  {
    title: "Daily Check-Ins",
    description: "Track consistency and momentum.",
  },
  {
    title: "Budget & Money Tools",
    description: "Build financial awareness and accountability.",
  },
  {
    title: "CBI-Based Thinking Tools",
    description: "Recognize destructive patterns and build better responses.",
  },
  {
    title: "AI Coaching",
    description: "Get practical guidance, planning help, and accountable follow-through.",
  },
  {
    title: "Goal Systems",
    description: "Break overwhelming problems into achievable steps.",
  },
  {
    title: "Support Packets",
    description: "Export optional proof for employers, housing, court, or support networks.",
  },
  {
    title: "State Resource Modules",
    description: "Access local reentry resources, housing support, job tools, and guidance.",
  },
  {
    title: "Recovery & Stability Metrics",
    description: "Track measurable progress over time.",
  },
];

export const BEHAVIORAL_PROOF_SIGNALS: ProofSignal[] = [
  { label: "Consistency", value: "Daily follow-through documented", tone: "emerald" },
  { label: "Planning", value: "Goals broken into weekly actions", tone: "sky" },
  { label: "Accountability", value: "Self-reported setbacks with recovery plan", tone: "amber" },
  { label: "Participation", value: "Check-ins and support engagement", tone: "emerald" },
  { label: "Growth", value: "Stress and response trends improving", tone: "sky" },
  { label: "Stability", value: "Budget, housing, and work routines tracked", tone: "amber" },
];

export const LESSON_CARDS: LessonCard[] = [
  {
    title: "Reacting vs Responding",
    summary: "Notice the first impulse, pause, then choose a response tied to your long-term goals.",
  },
  {
    title: "Emotional Escalation",
    summary: "Map early warning signals before stress jumps from manageable to destructive.",
  },
  {
    title: "Future Consequence Thinking",
    summary: "Practice asking what today does to tomorrow before taking action.",
  },
  {
    title: "Survival Mindset Translation",
    summary: "Translate prison or street survival responses into outside-world stability skills.",
  },
  {
    title: "Rebuilding Trust",
    summary: "Use predictable actions and honest repair language when trust is strained.",
  },
  {
    title: "Self-Sabotage Recognition",
    summary: "Catch patterns that look familiar but undermine progress.",
  },
];

export const BUDGET_CATEGORIES: BudgetCategory[] = [
  { id: "rent", name: "Housing", planned: 230, spent: 230 },
  { id: "food", name: "Food", planned: 110, spent: 98 },
  { id: "transport", name: "Transportation", planned: 60, spent: 54 },
  { id: "phone", name: "Phone & Utilities", planned: 48, spent: 45 },
  { id: "legal", name: "Legal / Fees", planned: 34, spent: 22 },
  { id: "recovery", name: "Recovery", planned: 40, spent: 35 },
];

export const STATE_RESOURCE_BUNDLES: StateResourceBundle[] = [
  {
    code: "CO",
    name: "Colorado",
    categories: {
      housing: [
        {
          title: "Transitional Housing Navigator",
          detail: "Match with short-term housing and reentry-focused placements.",
          phone: "(303) 555-1840",
        },
      ],
      jobs: [
        {
          title: "Second Chance Hiring Board",
          detail: "Weekly list of employers open to justice-impacted applicants.",
        },
      ],
      idGuidance: [
        {
          title: "ID Recovery Checklist",
          detail: "Step-by-step path for state ID, birth certificate, and replacement documents.",
        },
      ],
      treatment: [
        {
          title: "Recovery Navigation Line",
          detail: "Find treatment groups, MAT providers, and peer support programs.",
        },
      ],
      food: [
        {
          title: "Community Pantry Locator",
          detail: "Zip-code lookup for daily and weekly food distribution options.",
        },
      ],
      transportation: [
        {
          title: "Reentry Transit Pass",
          detail: "Discount transit enrollment and route planning support.",
        },
      ],
      legalAid: [
        {
          title: "Legal Aid Intake Desk",
          detail: "Support for warrants, court debt, and expungement consultations.",
        },
      ],
      probationParole: [
        {
          title: "Compliance Roadmap",
          detail: "Clear plan for check-ins, forms, deadlines, and documentation.",
        },
      ],
    },
  },
  {
    code: "TX",
    name: "Texas",
    categories: {
      housing: [
        {
          title: "Reentry Housing Access Line",
          detail: "Housing placement support and rapid referral options.",
          phone: "(512) 555-7021",
        },
      ],
      jobs: [
        {
          title: "Texas Work Restart Hub",
          detail: "Resume labs, interview prep, and employer meetups.",
        },
      ],
      idGuidance: [
        {
          title: "State ID Restart Toolkit",
          detail: "Document retrieval with county-specific office instructions.",
        },
      ],
      treatment: [
        {
          title: "Recovery Resource Match",
          detail: "Filter providers by insurance, cash pay, and transportation access.",
        },
      ],
      food: [
        {
          title: "Food Access Navigator",
          detail: "Weekly food support map with pantry and meal-site updates.",
        },
      ],
      transportation: [
        {
          title: "Transit Lift Program",
          detail: "Temporary passes for work, treatment, and officer reporting.",
        },
      ],
      legalAid: [
        {
          title: "Justice Support Clinic",
          detail: "Court paperwork and debt-reduction guidance.",
        },
      ],
      probationParole: [
        {
          title: "Case Plan Companion",
          detail: "Build a compliance calendar with reminders and prep checklists.",
        },
      ],
    },
  },
  {
    code: "CA",
    name: "California",
    categories: {
      housing: [
        {
          title: "County Housing Connect",
          detail: "Locate sober living, transitional, and voucher-backed options.",
        },
      ],
      jobs: [
        {
          title: "Fair Chance Employment Pipeline",
          detail: "Job pathways with interview support and legal-rights summaries.",
        },
      ],
      idGuidance: [
        {
          title: "Document Recovery Queue",
          detail: "Track DMV and records requests from one checklist.",
        },
      ],
      treatment: [
        {
          title: "Recovery Placement Desk",
          detail: "Immediate referrals for outpatient, MAT, and peer support.",
        },
      ],
      food: [
        {
          title: "Food Security Map",
          detail: "Daily food resources sorted by distance and transit access.",
        },
      ],
      transportation: [
        {
          title: "Mobility Support Pass",
          detail: "Reduced transit options for job search and required appointments.",
        },
      ],
      legalAid: [
        {
          title: "Reentry Legal Collective",
          detail: "Record cleanup, court navigation, and rights education.",
        },
      ],
      probationParole: [
        {
          title: "Supervision Planner",
          detail: "Calendar and document vault for meetings and required submissions.",
        },
      ],
    },
  },
];

export const GOAL_TEMPLATES: GoalTemplate[] = [
  {
    id: "g-1",
    title: "Submit two applications with follow-up plans",
    category: "employment",
    horizon: "short",
    progress: 60,
    done: false,
  },
  {
    id: "g-2",
    title: "Complete daily recovery check-in for 7 days",
    category: "sobriety",
    horizon: "weekly",
    progress: 72,
    done: false,
  },
  {
    id: "g-3",
    title: "Confirm housing paperwork checklist",
    category: "housing",
    horizon: "short",
    progress: 100,
    done: true,
  },
  {
    id: "g-4",
    title: "Build emergency fund to first $500 milestone",
    category: "finances",
    horizon: "weekly",
    progress: 46,
    done: false,
  },
  {
    id: "g-5",
    title: "Schedule weekly family repair call",
    category: "family",
    horizon: "weekly",
    progress: 80,
    done: false,
  },
  {
    id: "g-6",
    title: "Finish one training lesson",
    category: "education",
    horizon: "short",
    progress: 55,
    done: false,
  },
  {
    id: "g-7",
    title: "Use pause-and-evaluate workflow before major decisions",
    category: "mental",
    horizon: "short",
    progress: 68,
    done: false,
  },
];

export const RESOURCE_CATEGORY_LABELS: Record<StateResourceCategory, string> = {
  housing: "Housing Resources",
  jobs: "Job Resources",
  idGuidance: "ID and License Guidance",
  treatment: "Treatment Support",
  food: "Food Assistance",
  transportation: "Transportation Help",
  legalAid: "Legal Aid",
  probationParole: "Probation and Parole Guidance",
};
