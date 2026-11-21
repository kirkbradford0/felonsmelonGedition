export type IntakeQuestionType = "choice" | "text" | "multi";

export type IntakeQuestion = {
  id: string;
  prompt: string;
  type: IntakeQuestionType;
  options?: string[];
  nikolaHint?: string;
  required?: boolean;
};

export const GATE_A_OPENING_PROMPT =
  "What are the three biggest obstacles in your life right now?";

export const NIKOLA_DISAMBIGUATION_QUESTIONS: IntakeQuestion[] = [
  {
    id: "primary_lane",
    prompt: "Which lane needs FM first?",
    type: "choice",
    options: ["Employment / income", "Recovery / stability", "Both — tied together"],
    nikolaHint: "No wrong answer. This sets coach priority.",
    required: true,
  },
  {
    id: "time_horizon",
    prompt: "How fast does the next move need to land?",
    type: "choice",
    options: ["Today", "1–3 days", "This week", "2 weeks", "This month"],
    required: true,
  },
  {
    id: "clarity_level",
    prompt: "How clear is your primary goal right now?",
    type: "choice",
    options: ["Clear goal", "Fuzzy but moving", "Lost — need disambiguation"],
    required: true,
  },
  {
    id: "communication_style",
    prompt: "How should FM talk to you today?",
    type: "choice",
    options: ["Direct and structured", "Gentle and reflective", "Let FM adapt"],
    required: true,
  },
  {
    id: "record_disclosure_ready",
    prompt: "Record disclosure readiness",
    type: "choice",
    options: ["Ready to disclose", "Need help framing it", "Not ready yet"],
    required: true,
  },
  {
    id: "obstacles_open",
    prompt: GATE_A_OPENING_PROMPT,
    type: "text",
    nikolaHint: "Name them straight. No shame here — just signal.",
    required: true,
  },
];

export const GATE_A_OBSTACLES_QUESTION: IntakeQuestion = {
  id: "obstacles_open",
  prompt: GATE_A_OPENING_PROMPT,
  type: "text",
  nikolaHint: "Name them straight. No shame here — just signal.",
  required: true,
};

const GATE_A_CORE_QUESTION_IDS = new Set([
  "housing_status",
  "employment_status",
  "legal_status",
  "recovery_status",
  "urgency_window",
  "city_state",
  "goal_1_draft",
  "goal_2_draft",
  "goal_3_draft",
  "skills_top",
  "destination_big",
  "narrative_audience",
  "proof_available",
]);

const GATE_A_BASE_INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "housing_status",
    prompt: "Where are you sleeping tonight?",
    type: "choice",
    options: ["Stable housing", "Temporary / couch", "Shelter", "Unstable / street", "Incarcerated / facility"],
    required: true,
  },
  {
    id: "employment_status",
    prompt: "What's your work situation right now?",
    type: "choice",
    options: ["Employed full-time", "Employed part-time", "Gig / day labor", "Unemployed — looking", "Unemployed — not looking yet"],
    required: true,
  },
  {
    id: "legal_status",
    prompt: "Any active legal supervision?",
    type: "choice",
    options: ["None", "Parole", "Probation", "Pre-trial", "Other court order"],
    required: true,
  },
  {
    id: "recovery_status",
    prompt: "Recovery status (honest tap — private by default)",
    type: "choice",
    options: ["Active program", "Trying on my own", "Not in recovery", "Prefer not to say"],
    required: true,
  },
  {
    id: "urgency_window",
    prompt: "How urgent is your next move?",
    type: "choice",
    options: ["Today", "1–3 days", "This week", "2 weeks", "This month"],
    required: true,
  },
  {
    id: "city_state",
    prompt: "What city and state are you in?",
    type: "text",
    required: true,
  },
  {
    id: "age_range",
    prompt: "Age range",
    type: "choice",
    options: ["18–24", "25–34", "35–44", "45–54", "55+"],
    required: true,
  },
  {
    id: "goal_1_draft",
    prompt: "Goal #1 — what do you want most in the next 90 days?",
    type: "text",
    required: true,
  },
  {
    id: "goal_2_draft",
    prompt: "Goal #2 — second priority",
    type: "text",
    required: true,
  },
  {
    id: "goal_3_draft",
    prompt: "Goal #3 — third priority",
    type: "text",
    required: true,
  },
  {
    id: "income_need",
    prompt: "Minimum income you need per month to survive?",
    type: "choice",
    options: ["Under $1,500", "$1,500–$2,500", "$2,500–$4,000", "$4,000+", "Not sure"],
  },
  {
    id: "transportation",
    prompt: "How do you get around?",
    type: "choice",
    options: ["Own car", "Borrowed car", "Public transit", "Bike / walk", "No reliable transport"],
  },
  {
    id: "id_documents",
    prompt: "ID situation",
    type: "choice",
    options: ["Valid ID + SS card", "Missing one document", "Missing multiple", "Don't know"],
  },
  {
    id: "phone_reliable",
    prompt: "Do you have a reliable phone and number?",
    type: "choice",
    options: ["Yes", "Sometimes", "No"],
  },
  {
    id: "internet_access",
    prompt: "Internet access for job search?",
    type: "choice",
    options: ["Daily", "Few times a week", "Rarely", "None"],
  },
  {
    id: "felony_disclosure",
    prompt: "Comfort disclosing record to employers?",
    type: "choice",
    options: ["Ready now", "Need help framing it", "Avoid if possible", "Case by case"],
  },
  {
    id: "skills_top",
    prompt: "Strongest skill you can prove today",
    type: "text",
    nikolaHint:
      "Hair stylist, forklift, framing, line cook — whatever you can prove. Sparky sends the claw out the moment you name it.",
    required: true,
  },
  {
    id: "work_history_gap",
    prompt: "Longest gap in work history (years)",
    type: "choice",
    options: ["Under 1 year", "1–3 years", "3–5 years", "5+ years"],
  },
  {
    id: "education_level",
    prompt: "Highest education completed",
    type: "choice",
    options: ["GED / HS", "Some college", "Trade cert", "Associate+", "None yet"],
  },
  {
    id: "substance_risk",
    prompt: "Biggest relapse / use risk trigger this month",
    type: "text",
  },
  {
    id: "support_person",
    prompt: "One person who would take your call today?",
    type: "choice",
    options: ["Yes — family", "Yes — friend", "Yes — sponsor / program", "No one right now"],
  },
  {
    id: "court_date",
    prompt: "Any court, PO, or compliance date in the next 14 days?",
    type: "choice",
    options: ["Yes — this week", "Yes — next week", "Not in 14 days", "Not applicable"],
  },
  {
    id: "housing_deadline",
    prompt: "Housing deadline pressure?",
    type: "choice",
    options: ["Eviction / leave date soon", "Stable for 30+ days", "No housing deadline"],
  },
  {
    id: "debt_pressure",
    prompt: "Debt or fines blocking progress?",
    type: "choice",
    options: ["Heavy", "Manageable", "Minimal", "None"],
  },
  {
    id: "childcare",
    prompt: "Childcare affects your schedule?",
    type: "choice",
    options: ["Major factor", "Some factor", "Not a factor", "No kids"],
  },
  {
    id: "health_barrier",
    prompt: "Health barrier to work this month?",
    type: "choice",
    options: ["Yes — physical", "Yes — mental health", "Both", "No"],
  },
  {
    id: "sleep_quality",
    prompt: "Sleep last 7 nights",
    type: "choice",
    options: ["Solid", "Uneven", "Poor", "Crisis"],
  },
  {
    id: "daily_structure",
    prompt: "Typical wake time on a weekday",
    type: "choice",
    options: ["Before 7am", "7–9am", "9–11am", "After 11am / variable"],
  },
  {
    id: "accountability_style",
    prompt: "How do you want FM to push you?",
    type: "choice",
    options: ["Light touch", "Medium nudges", "Full accountability", "I'll set custom later"],
  },
  {
    id: "avatar_gender",
    prompt: "Dashboard avatar style",
    type: "choice",
    options: ["Male layout", "Female layout", "Neutral"],
    required: true,
  },
  {
    id: "destination_big",
    prompt: "Big-picture destination — where is this all headed?",
    type: "text",
    required: true,
  },
  {
    id: "employer_target",
    prompt: "Type of employer you'd say yes to first",
    type: "choice",
    options: ["Warehouse / logistics", "Construction / trades", "Food service", "Remote / tech", "Whatever pays stable"],
  },
  {
    id: "narrative_audience",
    prompt: "Who needs your story first?",
    type: "choice",
    options: ["Employer", "Landlord", "Court / PO", "Family", "Myself"],
    required: true,
  },
  {
    id: "proof_available",
    prompt: "Proof you can gather this week",
    type: "multi",
    options: ["References", "Certificates", "Pay stubs", "Program attendance", "Volunteer hours", "None yet"],
  },
  {
    id: "biggest_fear",
    prompt: "What are you most afraid will happen if nothing changes?",
    type: "text",
  },
  {
    id: "one_win_this_week",
    prompt: "One win you could realistically get this week",
    type: "text",
    required: true,
  },
  {
    id: "ready_to_start",
    prompt: "Ready to finish this interview and build your narrative?",
    type: "choice",
    options: ["Yes — let's go", "Need one more day", "Not sure yet"],
    required: true,
  },
  {
    id: "sober_days",
    prompt: "If recovery applies — sober days in a row (honest estimate)",
    type: "choice",
    options: ["0–7", "8–30", "31–90", "90+", "Not tracking / N/A"],
  },
  {
    id: "mentor_available",
    prompt: "Do you have a mentor, sponsor, or case manager in the loop?",
    type: "choice",
    options: ["Yes — active", "Yes — occasional", "Not yet", "No"],
  },
  {
    id: "weekday_availability",
    prompt: "Hours per weekday you can commit to rebuilding tasks",
    type: "choice",
    options: ["Under 1 hour", "1–2 hours", "3–4 hours", "5+ hours"],
  },
  {
    id: "proudest_previous_win",
    prompt: "One thing you have done before that proves you can finish hard things",
    type: "text",
  },
];

export const GATE_A_CORE_QUESTIONS: IntakeQuestion[] = [
  ...GATE_A_BASE_INTAKE_QUESTIONS.filter((question) =>
    GATE_A_CORE_QUESTION_IDS.has(question.id),
  ),
  GATE_A_OBSTACLES_QUESTION,
];

export const GATE_A_ENRICHMENT_QUESTIONS: IntakeQuestion[] =
  GATE_A_BASE_INTAKE_QUESTIONS.filter(
    (question) => !GATE_A_CORE_QUESTION_IDS.has(question.id),
  );

export const GATE_A_INTAKE_QUESTIONS: IntakeQuestion[] = [
  ...GATE_A_CORE_QUESTIONS,
  ...GATE_A_ENRICHMENT_QUESTIONS,
];

export const GATE_A_TOTAL = GATE_A_INTAKE_QUESTIONS.length;
export const GATE_A_CORE_TOTAL = GATE_A_CORE_QUESTIONS.length;
export const GATE_A_ENRICHMENT_TOTAL = GATE_A_ENRICHMENT_QUESTIONS.length;

export const FM_V2_MODULE_CATALOG = [
  { module_id: "A", module_name: "Core onboarding" },
  { module_id: "B", module_name: "Goals + narrative" },
  { module_id: "C", module_name: "7-day plan" },
  { module_id: "D", module_name: "Next module" },
  { module_id: "H", module_name: "Python Skills" },
  { module_id: "I", module_name: "JavaScript / Antigravity" },
  { module_id: "J", module_name: "Codex / Claude Code" },
  { module_id: "K", module_name: "VS Code" },
  { module_id: "L", module_name: "HVAC – Plumbing" },
  { module_id: "M", module_name: "HVAC – Heating/AC" },
] as const;