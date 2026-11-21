export type FMLearningModule = {
  id: string;
  title: string;
  domain: string;
  coreShift: string;
  sessionLength: string;
  unlock: string;
  status: "Ready" | "Day 14";
  tone: "blue" | "green" | "teal" | "yellow";
  route: string;
  openingPrompt: string;
  dailyPrompt: string;
  lessons: string[];
  proofSignals: string[];
  nextAction: string;
};

export const FM_LEARNING_MODULES: FMLearningModule[] = [
  {
    id: "mindset-stability",
    title: "Mindset & Stability",
    domain: "Stability",
    coreShift: "Reaction to awareness and choice",
    sessionLength: "5-8 min daily / 12-15 min weekly",
    unlock: "Available Day 1",
    status: "Ready",
    tone: "blue",
    route: "/learning-markets#mindset-stability",
    openingPrompt:
      "Slow things down enough to notice what is happening before the reaction takes over.",
    dailyPrompt:
      "What is one feeling or thought you noticed today before acting on it?",
    lessons: [
      "The Trigger Loop",
      "Thoughts Aren't Facts",
      "The Pause",
      "Trigger Mapping",
      "Identity Under Pressure",
      "Stress Tolerance: Riding the Wave",
      "The Reset",
      "Building the New Pattern",
    ],
    proofSignals: [
      "Daily check-in completed",
      "Emotional temperature logged 5+ days/week",
      "Reflection prompt answered",
      "Lesson completed",
      "Reset used after a hard day",
      "Weekly deep session completed",
      "30-day consistency streak",
    ],
    nextAction: "Log one check-in and name the first thought that showed up.",
  },
  {
    id: "reentry-legal",
    title: "Reentry & Legal",
    domain: "Legal / reentry",
    coreShift: "Fog to trackable structure",
    sessionLength: "5-8 min daily / 10-12 min weekly",
    unlock: "Available Day 1",
    status: "Ready",
    tone: "yellow",
    route: "/learning-markets#reentry-legal",
    openingPrompt:
      "Name every obligation clearly so dates, documents, and follow-through are not trapped in memory.",
    dailyPrompt:
      "Is any legal, court, program, or reentry obligation due in the next 7 days?",
    lessons: [
      "Know Your Obligations Cold",
      "The Appointment System",
      "Documentation Is Defense",
      "Working With Your PO",
      "Restitution, Fines, and the Money System",
      "Building Your Reentry Narrative",
    ],
    proofSignals: [
      "Compliance tracker updated",
      "Appointment logged with outcome",
      "All appointments made in a week",
      "Payment logged",
      "Documentation folder active",
      "Weekly review completed",
      "30-day no-miss compliance streak",
    ],
    nextAction: "List the next obligation, due date, status, and document needed.",
  },
  {
    id: "just-left-prison",
    title: "Just Left Prison?",
    domain: "Reentry",
    coreShift: "Inside survival to outside survival",
    sessionLength: "6-10 min daily / 15 min setup",
    unlock: "Available Day 1",
    status: "Ready",
    tone: "green",
    route: "/just-left-prison",
    openingPrompt:
      "Translate prison survival into outside-world survival without shaming how you adapted.",
    dailyPrompt:
      "What is one outside move I can make today with less risk and more structure?",
    lessons: [
      "You're Not Crazy",
      "The Cellblock Map vs. The Outside Map",
      "The First 72 Hours",
      "Destination Training",
      "Information Safety",
      "Threat Dial",
      "Skills That Still Work",
      "Skills That Need Translation",
      "Daily Outside Reset",
    ],
    proofSignals: [
      "72-hour checklist started",
      "Safe call logged",
      "Harmless destination completed",
      "Information boundary used",
      "Threat dial checked",
      "Daily reset completed",
      "Outside map updated",
      "30-day structure streak",
    ],
    nextAction: "Pick one harmless destination and write the first outside step.",
  },
  {
    id: "employment-prep",
    title: "Employment Prep",
    domain: "Employment",
    coreShift: "Unstable income to employability and upward motion",
    sessionLength: "5-8 min daily / 15 min weekly",
    unlock: "Available Day 1; deeper work after Day 30",
    status: "Ready",
    tone: "green",
    route: "/learning-markets#employment-prep",
    openingPrompt:
      "Start with where work really stands: working, looking, paused, or complicated.",
    dailyPrompt:
      "What did you do this week that an employer could fairly understand as progress?",
    lessons: [
      "Where You Actually Stand",
      "The Background Check Conversation",
      "What You Actually Bring",
      "The Job Search System",
      "Fair Chance Employers",
      "Keeping the Job You Get",
      "The Raise Conversation",
    ],
    proofSignals: [
      "Employment status logged",
      "Applications tracked",
      "Interview completed",
      "Disclosure script drafted",
      "Resume updated",
      "Raise prep sheet completed",
      "Job attendance log maintained",
      "30-day employment consistency",
    ],
    nextAction: "Write one honest paragraph about work history, skills, and current goal.",
  },
  {
    id: "financial-literacy",
    title: "Financial Basics",
    domain: "Financial",
    coreShift: "Money drift to visibility and planning",
    sessionLength: "5-8 min daily / 12 min weekly",
    unlock: "Available Day 14",
    status: "Day 14",
    tone: "teal",
    route: "/learning-markets#financial-literacy",
    openingPrompt:
      "Look clearly at what is coming in, what is going out, and what needs attention next.",
    dailyPrompt:
      "Did anything change with money this week that should be logged before it gets fuzzy?",
    lessons: [
      "Where Your Money Is Actually Going",
      "The Debt Map",
      "The Survival Budget",
      "The Spending Trap: Where Money Leaks",
      "Banking and Financial Systems",
      "Small Wins: Building Financial Momentum",
      "Money and the Long Game",
    ],
    proofSignals: [
      "Survival budget completed",
      "Debt map built",
      "Bill paid on time and logged",
      "Financial win logged",
      "Weekly money review completed",
      "Spending leak identified",
      "Savings deposit logged",
      "30-day no-missed-obligation streak",
    ],
    nextAction: "Estimate the last 30 days in fixed, necessary, and flexible spending.",
  },
];

export function getReadyLearningModuleCount() {
  return FM_LEARNING_MODULES.filter((module) => module.status === "Ready").length;
}
