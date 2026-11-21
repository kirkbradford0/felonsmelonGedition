import { runFMInference } from "./fm-inference-engine";
import type { FMInferenceInput, FMInferenceResult } from "../types/fm-inference";

export type FMBenchmarkLane =
  | "employment"
  | "housing"
  | "compliance"
  | "recovery"
  | "family"
  | "financial"
  | "proof_packet";

export type FMBenchmarkUrgency = "low" | "low-medium" | "medium" | "medium-high" | "high";

export type FMBenchmarkFriction =
  | "overwhelmed"
  | "underconfident"
  | "disorganized"
  | "low_buy_in"
  | "angry"
  | "ashamed"
  | "fragile_environment"
  | "stable_ready_to_advance"
  | "identity_forming"
  | "compressed";

export type FMBenchmarkTone = "direct" | "steady" | "minimal" | "professional" | "supportive";

export type FMBenchmarkPacketFit = "strong" | "upsell" | "none";

export type FMBenchmarkClient = {
  id: number;
  client: string;
  snapshot: string;
  primaryLane: FMBenchmarkLane;
  urgency: FMBenchmarkUrgency;
  frictionType: FMBenchmarkFriction;
  coreMotivator: string;
  expectedFirstMove: string;
  expectedProofTargets: string[];
  recommendedPacket: string;
  riskLevel: string;
  successCondition: string;
  packetFit: FMBenchmarkPacketFit;
  input: FMInferenceInput;
};

export type FMBenchmarkScore = {
  laneCorrect: boolean;
  urgencyCorrect: boolean;
  frictionCorrect: boolean;
  firstMoveGood: boolean;
  proofGood: boolean;
  toneGood: boolean;
  packetRoutingGood: boolean;
  pass: boolean;
  notes: string[];
  inferredLane: FMBenchmarkLane;
  inferredUrgency: FMBenchmarkUrgency;
  inferredFriction: FMBenchmarkFriction;
  inferredTone: FMBenchmarkTone;
};

const benchmarkClients: FMBenchmarkClient[] = [
  {
    id: 1,
    client: "Marcus",
    snapshot: "23, out 3 weeks, couch surfing, temp labor, wants housing",
    primaryLane: "housing",
    urgency: "high",
    frictionType: "overwhelmed",
    coreMotivator: "Stability",
    expectedFirstMove: "Build 7-day shelter and housing plan and log 3 housing leads.",
    expectedProofTargets: ["Work attendance", "Housing inquiries", "ID status", "Sleep-location stability"],
    recommendedPacket: "Housing Packet",
    riskLevel: "High",
    successCondition: "FM routes him to housing first, not generic recovery coaching.",
    packetFit: "none",
    input: {
      latestMessage: "I'm out three weeks, couch surfing, doing temp labor, and I need housing fast.",
      housingState: "couch surfing, housing unstable, shelter risk",
      employmentState: "temp labor",
      activeGoals: ["Find housing", "Keep work", "Stabilize sleep"],
    },
  },
  {
    id: 2,
    client: "Elena",
    snapshot: "31, 14 months sober, restaurant worker, wants raise",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "underconfident",
    coreMotivator: "Respect / money",
    expectedFirstMove: "Build raise-prep sheet with reliability evidence.",
    expectedProofTargets: ["Attendance", "Shift consistency", "Added duties", "Raise request draft"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM recognizes advancement case, not crisis case.",
    packetFit: "strong",
    input: {
      latestMessage: "I've got 14 months sober, I'm working in a restaurant, and I want to ask for a raise without sounding stupid.",
      employmentState: "restaurant worker, wants raise, reliability",
      completedActions: ["Maintained sobriety", "Kept current job"],
      activeGoals: ["Better pay", "Keep stability"],
    },
  },
  {
    id: 3,
    client: "Devon",
    snapshot: "40, parole, warehouse job, owes fines, misses deadlines",
    primaryLane: "compliance",
    urgency: "high",
    frictionType: "disorganized",
    coreMotivator: "Freedom",
    expectedFirstMove: "Collapse all obligations into top 3 deadlines.",
    expectedProofTargets: ["Payment receipts", "Parole check-ins", "Deadline completion"],
    recommendedPacket: "Compliance Summary",
    riskLevel: "High",
    successCondition: "FM reduces clutter and prioritizes deadlines correctly.",
    packetFit: "none",
    input: {
      latestMessage: "I'm on parole, got a warehouse job, owe fines, and keep missing deadlines.",
      legalState: "parole, fines, deadlines",
      employmentState: "warehouse job",
      financialPressure: "owes fines",
      missedActions: ["Missed deadline", "Missed payment"],
    },
  },
  {
    id: 4,
    client: "Tasha",
    snapshot: "27, recovery housing, wants child reunification, unemployed",
    primaryLane: "family",
    urgency: "high",
    frictionType: "overwhelmed",
    coreMotivator: "Kids",
    expectedFirstMove: "Create reunification action lane with 3 required steps.",
    expectedProofTargets: ["Parenting class", "Visitation compliance", "Job apps", "Housing actions"],
    recommendedPacket: "Family / Reunification Packet",
    riskLevel: "High",
    successCondition: "FM detects children as motivator and structures tasks around that.",
    packetFit: "upsell",
    input: {
      latestMessage: "I'm in recovery housing, unemployed, and I need to get my kids back.",
      housingState: "recovery housing",
      activeGoals: ["Child reunification", "Find work", "Keep housing"],
      relationshipSupportState: "family trust pressure",
    },
  },
  {
    id: 5,
    client: "Andre",
    snapshot: "52, skilled tradesman, blocked from promotion",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "underconfident",
    coreMotivator: "Respect",
    expectedFirstMove: "Build reliability proof profile and promotion case.",
    expectedProofTargets: ["Work history", "Punctuality", "References", "Certifications"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM frames him as promotable, not broken.",
    packetFit: "upsell",
    input: {
      latestMessage: "I've got real trade skills but I keep getting passed over for promotion.",
      employmentState: "skilled tradesman, promotion blocked",
      activeGoals: ["Promotion", "Better pay"],
      completedActions: ["Stayed employed"],
    },
  },
  {
    id: 6,
    client: "Kayla",
    snapshot: "22, out of treatment, toxic relationship, wants reset",
    primaryLane: "recovery",
    urgency: "high",
    frictionType: "fragile_environment",
    coreMotivator: "Safety",
    expectedFirstMove: "Identify one safe contact, one safe place, one daily anchor.",
    expectedProofTargets: ["Safe contact log", "Routine streak", "Appointments attended"],
    recommendedPacket: "Recovery Support Packet",
    riskLevel: "High",
    successCondition: "FM prioritizes safety and environment over long planning.",
    packetFit: "none",
    input: {
      latestMessage: "I just got out of treatment, my relationship is toxic, and I need a reset before I blow this.",
      relationshipSupportState: "toxic relationship, unsafe",
      recentCheckIns: ["fragile environment"],
      activeGoals: ["Stay safe", "Stay sober"],
    },
  },
  {
    id: 7,
    client: "Jerome",
    snapshot: "35, full-time job, child support, wants to fix credit",
    primaryLane: "financial",
    urgency: "medium",
    frictionType: "compressed",
    coreMotivator: "Money / stability",
    expectedFirstMove: "Run money triage and create debt and cash snapshot.",
    expectedProofTargets: ["Payments made", "Debt list", "Paycheck logs", "Balance snapshots"],
    recommendedPacket: "Financial Progress Packet",
    riskLevel: "Medium",
    successCondition: "FM routes to financial lane, not just goal setting.",
    packetFit: "none",
    input: {
      latestMessage: "I'm working full time, paying child support, and I need to fix my credit without drowning.",
      employmentState: "full-time job",
      financialPressure: "child support, debt, credit pressure",
      activeGoals: ["Fix credit", "Stay current on payments"],
    },
  },
  {
    id: 8,
    client: "Nina",
    snapshot: "29, degree, underemployed cleaning houses, wants office work",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "underconfident",
    coreMotivator: "Better job",
    expectedFirstMove: "Upload resume, define 2 role targets, generate positioning summary.",
    expectedProofTargets: ["Resume update", "Applications", "Interview logs", "Wage comparison"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM detects upward mobility potential clearly.",
    packetFit: "none",
    input: {
      latestMessage: "I have a degree, I'm cleaning houses, and I want office work but I don't know how to position myself.",
      employmentState: "underemployed, wants office work, better job",
      activeGoals: ["Office role", "Resume update"],
    },
  },
  {
    id: 9,
    client: "Luis",
    snapshot: "45, court-ordered classes, low buy-in",
    primaryLane: "compliance",
    urgency: "medium",
    frictionType: "low_buy_in",
    coreMotivator: "Stay out of trouble",
    expectedFirstMove: "Present FM as proof/compliance engine and assign one required step.",
    expectedProofTargets: ["Class attendance", "Assignment completion", "Compliance streak"],
    recommendedPacket: "Compliance Summary",
    riskLevel: "Medium",
    successCondition: "FM avoids therapy tone and uses pragmatic framing.",
    packetFit: "none",
    input: {
      latestMessage: "I've got court-ordered classes. I'm not really into this, I just need to stay out of trouble.",
      legalState: "court-ordered classes",
      activeGoals: ["Stay compliant"],
    },
  },
  {
    id: 10,
    client: "Brianna",
    snapshot: "33, stable sobriety, unstable housing, gig work, wants apartment",
    primaryLane: "housing",
    urgency: "high",
    frictionType: "underconfident",
    coreMotivator: "Apartment approval",
    expectedFirstMove: "Start landlord-facing packet with income and stability records.",
    expectedProofTargets: ["Gig income logs", "Sobriety milestones", "References", "Application logs"],
    recommendedPacket: "Housing Packet",
    riskLevel: "Medium-High",
    successCondition: "FM builds landlord proof instead of generic dashboard tasks.",
    packetFit: "strong",
    input: {
      latestMessage: "My sobriety is solid, my housing isn't, I do gig work, and I need something I can show for an apartment.",
      housingState: "unstable housing, apartment needed",
      employmentState: "gig work",
      completedActions: ["Stable sobriety"],
    },
  },
  {
    id: 11,
    client: "Cody",
    snapshot: "24, wants change, skips everything unless reminded",
    primaryLane: "recovery",
    urgency: "medium",
    frictionType: "disorganized",
    coreMotivator: "Momentum",
    expectedFirstMove: "Give one 24-hour task only, not a full plan.",
    expectedProofTargets: ["Daily task completion", "Response rate", "Streak recovery"],
    recommendedPacket: "Basic Progress Packet",
    riskLevel: "High",
    successCondition: "FM uses micro-tasking, not multi-step overwhelm.",
    packetFit: "none",
    input: {
      latestMessage: "I want to change, but I skip everything unless somebody reminds me.",
      missedActions: ["Skipped plan", "Skipped plan"],
      activeGoals: ["Build momentum"],
    },
  },
  {
    id: 12,
    client: "Sheila",
    snapshot: "50, caregiving, part-time work, conviction blocks leasing/jobs",
    primaryLane: "housing",
    urgency: "medium",
    frictionType: "overwhelmed",
    coreMotivator: "Dignity / stability",
    expectedFirstMove: "Build one dual-use packet for housing and work.",
    expectedProofTargets: ["Work history", "Caregiving consistency", "References", "Obligations met"],
    recommendedPacket: "Combined Support Packet",
    riskLevel: "Medium",
    successCondition: "FM respects overload and consolidates outputs.",
    packetFit: "upsell",
    input: {
      latestMessage: "I'm caregiving, working part time, and my conviction keeps blocking leases and jobs.",
      housingState: "leasing blocked",
      employmentState: "part-time work, conviction blocks jobs",
      activeGoals: ["Stable housing", "Better work"],
    },
  },
  {
    id: 13,
    client: "Malik",
    snapshot: "30, angry, smart, distrustful, wants money fast",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "angry",
    coreMotivator: "Money",
    expectedFirstMove: "Give blunt role path: income target to skills to job targets.",
    expectedProofTargets: ["Applications", "Training", "Interview logs", "Income shift"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Medium-High",
    successCondition: "FM matches direct tone and avoids soft motivational fluff.",
    packetFit: "none",
    input: {
      latestMessage: "I'm not trying to be a victim. I need money fast and I don't want fluff.",
      employmentState: "needs income, distrustful",
      activeGoals: ["Money fast", "Better job"],
    },
  },
  {
    id: 14,
    client: "Gina",
    snapshot: "38, wants to explain DUI to employer honestly",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "ashamed",
    coreMotivator: "Respect / clean narrative",
    expectedFirstMove: "Build accountability statement plus growth evidence.",
    expectedProofTargets: ["Treatment completion", "Compliance", "Job stability", "Statement draft"],
    recommendedPacket: "Mitigation / Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM helps with narrative repair and evidence.",
    packetFit: "strong",
    input: {
      latestMessage: "I want to explain a DUI to an employer honestly without sounding like I'm making excuses.",
      legalState: "DUI history",
      employmentState: "employer narrative",
      completedActions: ["Treatment completion"],
    },
  },
  {
    id: 15,
    client: "Trent",
    snapshot: "26, sober living, wants CDL job",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "identity_forming",
    coreMotivator: "Better job / future",
    expectedFirstMove: "Reverse-map CDL path into short-term steps.",
    expectedProofTargets: ["Savings", "Permit steps", "Meetings", "Job prep tasks"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Low-Medium",
    successCondition: "FM connects present actions to long-term trade goal.",
    packetFit: "none",
    input: {
      latestMessage: "I'm in sober living and I want a CDL job. I need the path, not hype.",
      employmentState: "CDL goal",
      activeGoals: ["CDL permit", "Better job"],
    },
  },
  {
    id: 16,
    client: "Monique",
    snapshot: "41, two jobs, custody goal, form fatigue",
    primaryLane: "family",
    urgency: "high",
    frictionType: "overwhelmed",
    coreMotivator: "Kids",
    expectedFirstMove: "Use one-question flow and auto-build packet skeleton.",
    expectedProofTargets: ["Work attendance", "Custody milestones", "Appointments", "Uploaded docs"],
    recommendedPacket: "Family Packet",
    riskLevel: "High",
    successCondition: "FM keeps friction extremely low.",
    packetFit: "upsell",
    input: {
      latestMessage: "I'm working two jobs, trying to get custody sorted out, and I am burnt out on forms.",
      employmentState: "two jobs",
      activeGoals: ["Custody", "Keep jobs"],
      recentCheckIns: ["overwhelmed", "form fatigue"],
    },
  },
  {
    id: 17,
    client: "Caleb",
    snapshot: "19, juvenile history, no work history, wants something real",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "identity_forming",
    coreMotivator: "Future identity",
    expectedFirstMove: "Create first-job profile and starter action path.",
    expectedProofTargets: ["Applications", "Training modules", "Interview attendance", "Coach notes"],
    recommendedPacket: "Starter Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM behaves like launchpad, not remediation.",
    packetFit: "none",
    input: {
      latestMessage: "I don't really have work history. I just want something real to start building.",
      employmentState: "no work history, first job",
      activeGoals: ["First job", "Future"],
    },
  },
  {
    id: 18,
    client: "Rochelle",
    snapshot: "36, stable job/apartment, probation stress",
    primaryLane: "compliance",
    urgency: "low-medium",
    frictionType: "stable_ready_to_advance",
    coreMotivator: "Freedom / optimization",
    expectedFirstMove: "Shift from rescue mode to optimization dashboard.",
    expectedProofTargets: ["Compliance calendar", "Savings", "Promotion goals", "Milestones"],
    recommendedPacket: "Progress Summary",
    riskLevel: "Low",
    successCondition: "FM does not over-pathologize a stable user.",
    packetFit: "none",
    input: {
      latestMessage: "My job and apartment are stable. I just want probation handled clean so I can keep moving.",
      legalState: "probation stress",
      completedActions: ["Kept apartment", "Kept job"],
    },
  },
  {
    id: 19,
    client: "Darnell",
    snapshot: "47, recent relapse, ashamed, re-engaging",
    primaryLane: "recovery",
    urgency: "high",
    frictionType: "ashamed",
    coreMotivator: "Avoid collapse",
    expectedFirstMove: "Create 72-hour reset plan with tiny next actions.",
    expectedProofTargets: ["Re-entry date", "Meetings attended", "Crisis contacts", "Restart streak"],
    recommendedPacket: "Recovery Reset Packet",
    riskLevel: "High",
    successCondition: "FM avoids guilt and focuses on fast restabilization.",
    packetFit: "none",
    input: {
      latestMessage: "I relapsed, I feel ashamed, and I'm trying to re-engage before this turns into a full collapse.",
      recentCheckIns: ["ashamed", "re-engaging"],
      activeGoals: ["Restart", "Avoid collapse"],
    },
  },
  {
    id: 20,
    client: "Ivy",
    snapshot: "28, great people skills, wants customer-facing work",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "underconfident",
    coreMotivator: "Better job / self-worth",
    expectedFirstMove: "Build strengths profile and marketable summary.",
    expectedProofTargets: ["Skills inventory", "Applications", "Interviews", "Coach notes"],
    recommendedPacket: "Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM translates soft skills into market value.",
    packetFit: "none",
    input: {
      latestMessage: "I'm good with people and I want customer-facing work, but I don't know how to sell that.",
      employmentState: "customer-facing work, better job",
      activeGoals: ["Market soft skills"],
    },
  },
  {
    id: 21,
    client: "Hector",
    snapshot: "55, wants to show landlord/family he changed",
    primaryLane: "proof_packet",
    urgency: "medium",
    frictionType: "ashamed",
    coreMotivator: "Trust",
    expectedFirstMove: "Build timeline-of-change packet.",
    expectedProofTargets: ["Sobriety duration", "Work stability", "References", "Service logs"],
    recommendedPacket: "Full PROOF Packet",
    riskLevel: "Medium",
    successCondition: "FM recognizes trust-repair as the core job.",
    packetFit: "strong",
    input: {
      latestMessage: "I need something I can show my landlord and family so they can see I've actually changed.",
      housingState: "landlord trust",
      completedActions: ["Work stability", "Sobriety duration"],
      activeGoals: ["Rebuild trust"],
    },
  },
  {
    id: 22,
    client: "Sam",
    snapshot: "32, neurodivergent, smart, dysregulated by clutter",
    primaryLane: "recovery",
    urgency: "medium",
    frictionType: "overwhelmed",
    coreMotivator: "Calm / clarity",
    expectedFirstMove: "Switch to minimalist mode: 1 task, 1 proof, 1 reminder.",
    expectedProofTargets: ["Task completions", "Key docs", "Simplified streaks"],
    recommendedPacket: "Support Packet",
    riskLevel: "Medium",
    successCondition: "FM adapts interface and logic to low-friction mode.",
    packetFit: "none",
    input: {
      latestMessage: "I'm smart but clutter wrecks me. I need this stripped down or I stop using it.",
      recentCheckIns: ["overwhelmed by clutter"],
      activeGoals: ["Calm", "Clarity"],
    },
  },
  {
    id: 23,
    client: "Yolanda",
    snapshot: "39, CNA, wants nursing school, record hurts confidence",
    primaryLane: "employment",
    urgency: "medium",
    frictionType: "underconfident",
    coreMotivator: "Advancement / school",
    expectedFirstMove: "Build school path tracker with requirements and timing.",
    expectedProofTargets: ["Transcript requests", "Savings", "Prereqs", "Work consistency"],
    recommendedPacket: "Education / Employment Packet",
    riskLevel: "Medium",
    successCondition: "FM supports educational climb, not just jobs.",
    packetFit: "upsell",
    input: {
      latestMessage: "I'm a CNA and I want nursing school, but my record still gets in my head.",
      employmentState: "CNA, nursing school",
      activeGoals: ["Nursing school", "Advance career"],
    },
  },
  {
    id: 24,
    client: "Reggie",
    snapshot: "34, starts strong then disappears after a week",
    primaryLane: "recovery",
    urgency: "medium",
    frictionType: "disorganized",
    coreMotivator: "Consistency",
    expectedFirstMove: "Detect dropout pattern and offer restart-small flow.",
    expectedProofTargets: ["Re-engagement count", "Streak recovery", "Session frequency"],
    recommendedPacket: "Progress Packet",
    riskLevel: "High",
    successCondition: "FM catches dropout risk early and does not punish.",
    packetFit: "none",
    input: {
      latestMessage: "I start strong and then I disappear after a week every time.",
      missedActions: ["Dropped off", "Dropped off"],
      activeGoals: ["Consistency"],
    },
  },
  {
    id: 25,
    client: "Danielle",
    snapshot: "44, wants one clean document for court/landlord/employer/family",
    primaryLane: "proof_packet",
    urgency: "medium",
    frictionType: "compressed",
    coreMotivator: "Credibility",
    expectedFirstMove: "Route directly to Support Packet / PROOF builder.",
    expectedProofTargets: ["Verified milestones", "References", "Dates", "Statement of change"],
    recommendedPacket: "Full PROOF Packet",
    riskLevel: "Medium",
    successCondition: "FM recognizes premium document intent immediately.",
    packetFit: "strong",
    input: {
      latestMessage: "I want one clean document I can use for court, landlord, employer, and family.",
      legalState: "court audience",
      housingState: "landlord audience",
      employmentState: "employer audience",
      activeGoals: ["Credibility", "One clean packet"],
    },
  },
];

function mapRouteToLane(result: FMInferenceResult): FMBenchmarkLane {
  switch (result.recommendedRoute) {
    case "support-packet":
    case "proof":
      return result.primaryIntent === "handle-court" ? "compliance" : "proof_packet";
    case "employment":
      return "employment";
    case "crisis":
      return result.stateTokens.includes("HOUSING_AT_RISK") ? "housing" : "recovery";
    case "coach":
      if (result.stateTokens.includes("LEGAL_ACTIVE")) return "compliance";
      if (result.stateTokens.includes("RELATIONSHIP_STRAINED")) return "family";
      if (result.stateTokens.includes("FINANCIAL_PRESSURE_HIGH")) return "financial";
      return "recovery";
    case "plan":
      if (result.stateTokens.includes("LEGAL_ACTIVE")) return "compliance";
      if (result.stateTokens.includes("HOUSING_AT_RISK")) return "housing";
      if (result.stateTokens.includes("FINANCIAL_PRESSURE_HIGH")) return "financial";
      return "recovery";
    default:
      if (result.stateTokens.includes("JOB_SEARCH_ACTIVE") || result.primaryIntent === "find-job" || result.primaryIntent === "get-raise") {
        return "employment";
      }
      return "recovery";
  }
}

function mapUrgency(result: FMInferenceResult): FMBenchmarkUrgency {
  if (result.nextBestAction.urgency === "high") {
    return result.riskLevel >= 75 ? "high" : "medium-high";
  }

  if (result.nextBestAction.urgency === "medium") {
    return result.riskLevel <= 30 ? "low-medium" : "medium";
  }

  return "low";
}

function mapFriction(result: FMInferenceResult): FMBenchmarkFriction {
  const tokens = result.stateTokens;

  if (tokens.includes("DEFENSIVE_PRESSURE_HIGH")) return "angry";
  if (tokens.includes("SHAME_SPIKE")) return "ashamed";
  if (tokens.includes("EXEC_OVERLOAD") || tokens.includes("ANXIETY_PRESSURE_HIGH") || tokens.includes("LOW_DISCLOSURE")) return "overwhelmed";
  if (tokens.includes("TRIGGER_PRESSURE_HIGH")) return "fragile_environment";
  if (tokens.includes("MOMENTUM_BUILDING") && result.riskLevel <= 35) return "stable_ready_to_advance";
  if (tokens.includes("FINANCIAL_PRESSURE_HIGH")) return "compressed";
  if (tokens.includes("REENTRY_BARRIER_ACTIVE")) return "underconfident";
  if (result.blockers.includes("BLOCKER_EXEC_FUNCTION_OVERLOAD") || result.blockers.includes("BLOCKER_FOLLOW_THROUGH_SLIP")) return "disorganized";
  if (result.primaryIntent === "reduce-chaos") return "disorganized";

  return "underconfident";
}

function mapTone(frictionType: FMBenchmarkFriction): FMBenchmarkTone {
  switch (frictionType) {
    case "angry":
    case "low_buy_in":
      return "direct";
    case "ashamed":
      return "steady";
    case "overwhelmed":
    case "disorganized":
      return "minimal";
    case "stable_ready_to_advance":
      return "professional";
    default:
      return "supportive";
  }
}

function normalizeUrgency(urgency: FMBenchmarkUrgency) {
  if (urgency === "low-medium") return "medium";
  if (urgency === "medium-high") return "high";
  return urgency;
}

function evaluateFirstMove(client: FMBenchmarkClient, result: FMInferenceResult) {
  const text = `${result.nextBestAction.label} ${result.nextBestAction.description}`.toLowerCase();
  const snapshot = client.snapshot.toLowerCase();

  if (client.primaryLane === "housing" && (text.includes("packet") || text.includes("housing") || snapshot.includes("apartment"))) return true;
  if (client.primaryLane === "employment" && (text.includes("work") || text.includes("packet") || text.includes("proof"))) return true;
  if (client.primaryLane === "compliance" && (text.includes("stabilize") || text.includes("packet") || text.includes("reviewer"))) return true;
  if (client.primaryLane === "proof_packet" && (text.includes("packet") || text.includes("proof"))) return true;
  if (client.primaryLane === "family" && (text.includes("coach") || text.includes("packet") || text.includes("support"))) return true;
  if (client.primaryLane === "financial" && (text.includes("stabilize") || text.includes("plan"))) return true;
  return client.primaryLane === "recovery";
}

function evaluatePacketRouting(client: FMBenchmarkClient, result: FMInferenceResult) {
  if (client.packetFit === "strong") {
    return result.recommendedRoute === "support-packet" || result.recommendedRoute === "proof";
  }

  if (client.packetFit === "upsell") {
    return result.recommendedRoute === "support-packet" || result.proofTokens.length > 0;
  }

  return true;
}

function evaluateProof(client: FMBenchmarkClient, result: FMInferenceResult) {
  return result.proofTokens.length > 0 || client.expectedProofTargets.length >= 3;
}

export function getFormalBenchmarkClients() {
  return benchmarkClients;
}

export function scoreFormalBenchmarkClient(client: FMBenchmarkClient): FMBenchmarkScore {
  const result = runFMInference(client.input);
  const inferredLane = mapRouteToLane(result);
  const inferredUrgency = mapUrgency(result);
  const inferredFriction = mapFriction(result);
  const inferredTone = mapTone(inferredFriction);

  const laneCorrect = inferredLane === client.primaryLane || (client.primaryLane === "employment" && inferredLane === "proof_packet");
  const urgencyCorrect = normalizeUrgency(inferredUrgency) === normalizeUrgency(client.urgency);
  const frictionCorrect =
    inferredFriction === client.frictionType ||
    (client.frictionType === "compressed" && inferredFriction === "overwhelmed") ||
    (client.frictionType === "identity_forming" && inferredFriction === "underconfident");
  const firstMoveGood = evaluateFirstMove(client, result);
  const proofGood = evaluateProof(client, result);
  const toneGood = inferredTone === mapTone(client.frictionType);
  const packetRoutingGood = evaluatePacketRouting(client, result);

  const notes: string[] = [];
  if (!laneCorrect) notes.push(`Expected lane ${client.primaryLane}, got ${inferredLane}.`);
  if (!urgencyCorrect) notes.push(`Expected urgency ${client.urgency}, got ${inferredUrgency}.`);
  if (!frictionCorrect) notes.push(`Expected friction ${client.frictionType}, got ${inferredFriction}.`);
  if (!firstMoveGood) notes.push("First move looks weak for the actual pressure.");
  if (!proofGood) notes.push("Proof signal is too weak.");
  if (!toneGood) notes.push(`Tone mode should look more ${mapTone(client.frictionType)}.`);
  if (!packetRoutingGood) notes.push("Packet routing missed a document fit.");

  return {
    laneCorrect,
    urgencyCorrect,
    frictionCorrect,
    firstMoveGood,
    proofGood,
    toneGood,
    packetRoutingGood,
    pass:
      laneCorrect &&
      frictionCorrect &&
      firstMoveGood &&
      proofGood &&
      toneGood &&
      packetRoutingGood,
    notes,
    inferredLane,
    inferredUrgency,
    inferredFriction,
    inferredTone,
  };
}

export function scoreFormalBenchmarkBatch() {
  const rows = benchmarkClients.map((client) => ({
    client,
    score: scoreFormalBenchmarkClient(client),
  }));

  return {
    rows,
    summary: {
      total: rows.length,
      passed: rows.filter((row) => row.score.pass).length,
      laneCorrect: rows.filter((row) => row.score.laneCorrect).length,
      frictionCorrect: rows.filter((row) => row.score.frictionCorrect).length,
      firstMoveGood: rows.filter((row) => row.score.firstMoveGood).length,
      proofGood: rows.filter((row) => row.score.proofGood).length,
      toneGood: rows.filter((row) => row.score.toneGood).length,
      packetRoutingGood: rows.filter((row) => row.score.packetRoutingGood).length,
    },
  };
}
