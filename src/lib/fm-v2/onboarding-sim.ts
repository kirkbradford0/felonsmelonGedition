import { deriveGateBDrafts } from "./intake-helpers";
import { generateSevenDayPlan } from "./week-plan-engine";

export type OnboardingSimPersona = {
  id: string;
  label: string;
  nikola: Record<string, string>;
  intake: Record<string, string | string[]>;
};

export const ONBOARDING_SIM_PERSONAS: OnboardingSimPersona[] = [
  {
    id: "marcus-job-first",
    label: "Marcus — job-first, housing shaky",
    nikola: {
      primary_lane: "Employment / income",
      time_horizon: "This week",
      clarity_level: "Fuzzy but moving",
      communication_style: "Direct and structured",
      record_disclosure_ready: "Need help framing it",
      obstacles_open: "No valid ID, felony record, unreliable transport",
    },
    intake: {
      housing_status: "Temporary / couch",
      employment_status: "Unemployed — looking",
      legal_status: "Probation",
      recovery_status: "Trying on my own",
      urgency_window: "This week",
      city_state: "Columbus, OH",
      age_range: "35–44",
      goal_1_draft: "Land a warehouse job that pays weekly",
      goal_2_draft: "Secure stable housing for 30+ days",
      goal_3_draft: "Stay compliant with probation check-ins",
      income_need: "$2,500–$4,000",
      transportation: "Public transit",
      id_documents: "Missing one document",
      employer_target: "Warehouse / logistics",
      narrative_audience: "Employer",
      one_win_this_week: "Submit 2 applications and call one staffing agency",
      destination_big: "Steady work, own place, no violations",
      accountability_style: "Full accountability",
      avatar_gender: "Male layout",
      ready_to_start: "Yes — let's go",
      court_date: "Yes — next week",
    },
  },
  {
    id: "ashley-recovery-lane",
    label: "Ashley — recovery lane, rebuilding trust",
    nikola: {
      primary_lane: "Recovery / stability",
      time_horizon: "2 weeks",
      clarity_level: "Clear goal",
      communication_style: "Gentle and reflective",
      record_disclosure_ready: "Not ready yet",
      obstacles_open: "Cravings after work; shame talking to family; no sponsor yet",
    },
    intake: {
      housing_status: "Stable housing",
      employment_status: "Employed part-time",
      legal_status: "None",
      recovery_status: "Active program",
      urgency_window: "2 weeks",
      city_state: "Austin, TX",
      age_range: "25–34",
      goal_1_draft: "Hit 30 sober days in a row",
      goal_2_draft: "Rebuild trust with my kids",
      goal_3_draft: "Move from part-time to full-time income",
      employer_target: "Food service",
      narrative_audience: "Family",
      one_win_this_week: "Make one program meeting and one honest check-in call",
      destination_big: "Sober, present parent with stable income",
      accountability_style: "Medium nudges",
      avatar_gender: "Female layout",
      ready_to_start: "Yes — let's go",
      proof_available: ["Program attendance"],
    },
  },
  {
    id: "dre-both-urgent",
    label: "Dre — both lanes, urgent week",
    nikola: {
      primary_lane: "Both — tied together",
      time_horizon: "Today",
      clarity_level: "Lost — need disambiguation",
      communication_style: "Let FM adapt",
      record_disclosure_ready: "Ready to disclose",
      obstacles_open: "Eviction notice Friday; PO visit Thursday; phone cut off tomorrow",
    },
    intake: {
      housing_status: "Unstable / street",
      employment_status: "Gig / day labor",
      legal_status: "Parole",
      recovery_status: "Not in recovery",
      urgency_window: "Today",
      city_state: "Detroit, MI",
      age_range: "45–54",
      goal_1_draft: "Keep a roof for the next 7 days",
      goal_2_draft: "Pick up paid work before PO check-in",
      goal_3_draft: "Get phone service back on",
      transportation: "No reliable transport",
      housing_deadline: "Eviction / leave date soon",
      employer_target: "Whatever pays stable",
      narrative_audience: "Court / PO",
      one_win_this_week: "Confirm housing for tonight and call PO office before Thursday",
      destination_big: "Housed, working, and off parole clean",
      accountability_style: "Full accountability",
      avatar_gender: "Neutral",
      ready_to_start: "Yes — let's go",
      court_date: "Yes — this week",
    },
  },
];

export function runOnboardingSimulation(persona: OnboardingSimPersona) {
  const mergedResponses = {
    ...persona.nikola,
    ...persona.intake,
    obstacle_1_draft: "No valid ID",
    obstacle_2_draft: "felony record",
    obstacle_3_draft: "unreliable transport",
  };

  if (persona.id === "ashley-recovery-lane") {
    mergedResponses.obstacle_1_draft = "Cravings after work";
    mergedResponses.obstacle_2_draft = "shame talking to family";
    mergedResponses.obstacle_3_draft = "no sponsor yet";
  }

  if (persona.id === "dre-both-urgent") {
    mergedResponses.obstacle_1_draft = "Eviction notice Friday";
    mergedResponses.obstacle_2_draft = "PO visit Thursday";
    mergedResponses.obstacle_3_draft = "phone cut off tomorrow";
  }

  const gateB = deriveGateBDrafts(mergedResponses);
  const plan = generateSevenDayPlan({
    goals: gateB.goals,
    obstacles: gateB.obstacles,
    responses: mergedResponses,
  });

  return {
    personaId: persona.id,
    label: persona.label,
    goals: gateB.goals,
    obstacles: gateB.obstacles,
    plan,
  };
}

export function runAllOnboardingSimulations() {
  return ONBOARDING_SIM_PERSONAS.map(runOnboardingSimulation);
}