import {
  getPrimaryLane,
  hasLegalPressure,
  isHousingUnstable,
} from "./intake-helpers";

export type WeekPlanInput = {
  goals: string[];
  obstacles: string[];
  responses: Record<string, string | string[]>;
};

function pickDocumentDay(responses: Record<string, string | string[]>) {
  const idStatus = String(responses.id_documents ?? "").toLowerCase();

  if (idStatus.includes("missing")) {
    return "Day 2 — Documents: Replace missing ID/SS card and list every work reference you can reach this week.";
  }

  return "Day 2 — Documents: Gather ID, work history, and one reference contact.";
}

function pickStabilityDay(
  responses: Record<string, string | string[]>,
  goals: string[],
  lane: ReturnType<typeof getPrimaryLane>,
) {
  if (isHousingUnstable(responses)) {
    return "Day 3 — Housing: Contact one shelter, landlord, or housing program and confirm your next 72-hour sleep plan.";
  }

  if (lane === "recovery") {
    return "Day 3 — Recovery: Attend one meeting, check-in, or sponsor call and log it for your proof packet.";
  }

  const audience = String(responses.narrative_audience ?? "Employer");
  return `Day 3 — Narrative: Finalize your letter for ${audience.toLowerCase()} and save a copy for applications.`;
}

function pickOutreachDay(
  responses: Record<string, string | string[]>,
  goals: string[],
  lane: ReturnType<typeof getPrimaryLane>,
) {
  const employerTarget = String(responses.employer_target ?? "stable work");
  const primaryGoal = goals[0] || "stable work";

  if (lane === "recovery" && !goals[0]?.toLowerCase().includes("job")) {
    return `Day 4 — Stability: Take one concrete step toward ${primaryGoal} (meeting, program intake, or support call).`;
  }

  if (hasLegalPressure(responses)) {
    return `Day 4 — Compliance + outreach: Confirm PO/court requirements, then apply to 2 ${employerTarget.toLowerCase()} roles.`;
  }

  return `Day 4 — Outreach: Apply to 2 roles or programs matched to ${primaryGoal} (${employerTarget.toLowerCase()}).`;
}

function pickObstacleDay(obstacles: string[], responses: Record<string, string | string[]>) {
  const blocker = obstacles[0] || "your top blocker";
  const transport = String(responses.transportation ?? "").toLowerCase();
  const housingDeadline = String(responses.housing_deadline ?? "").toLowerCase();
  const blockerLower = blocker.toLowerCase();

  if (
    housingDeadline.includes("eviction") ||
    housingDeadline.includes("leave date") ||
    blockerLower.includes("eviction") ||
    blockerLower.includes("housing")
  ) {
    return `Day 5 — Obstacle strike: Direct action on ${blocker} (housing deadline this week).`;
  }

  if (transport.includes("no reliable")) {
    return `Day 5 — Obstacle strike: Solve transport for one trip tied to ${blocker} (ride, bus pass, or walkable option).`;
  }

  return `Day 5 — Obstacle strike: Direct action on ${blocker}.`;
}

function pickProofDay(responses: Record<string, string | string[]>) {
  const proof = responses.proof_available;
  const proofList = Array.isArray(proof) ? proof.join(", ") : String(proof ?? "");

  if (proofList && !proofList.toLowerCase().includes("none")) {
    return `Day 6 — Proof: Upload or log ${proofList.toLowerCase()} into your FM packet.`;
  }

  return "Day 6 — Proof: Log attendance, applications, or training for your FM packet.";
}

export function generateSevenDayPlan(input: WeekPlanInput) {
  const urgency = String(input.responses.urgency_window ?? "This week");
  const oneWin =
    String(input.responses.one_win_this_week ?? "").trim() ||
    "Complete one concrete step toward your top goal";
  const lane = getPrimaryLane(input.responses);

  const days = [
    `Day 1 — Today: ${oneWin}`,
    pickDocumentDay(input.responses),
    pickStabilityDay(input.responses, input.goals, lane),
    pickOutreachDay(input.responses, input.goals, lane),
    pickObstacleDay(input.obstacles, input.responses),
    pickProofDay(input.responses),
    "Day 7 — Review: Check wins, adjust next week, and set one non-negotiable for Monday.",
  ];

  return {
    urgency,
    marching_orders_today: oneWin,
    days,
    lane,
    generated_at: new Date().toISOString(),
  };
}