export function parseObstacleList(text: string) {
  return text
    .split(/[\n,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 3);
}

export function padDraftList(values: string[], size = 3) {
  const padded = values.map((value) => value.trim()).filter(Boolean).slice(0, size);

  while (padded.length < size) {
    padded.push("");
  }

  return padded;
}

export function deriveGateBDrafts(
  responses: Record<string, string | string[]>,
  storedGoals?: string[] | null,
  storedObstacles?: string[] | null,
) {
  const goalsFromResponses = [
    String(responses.goal_1_draft ?? ""),
    String(responses.goal_2_draft ?? ""),
    String(responses.goal_3_draft ?? ""),
  ];

  const directObstacleResponses = [
    String(responses.obstacle_1_draft ?? ""),
    String(responses.obstacle_2_draft ?? ""),
    String(responses.obstacle_3_draft ?? ""),
  ];
  const obstaclesFromResponses = directObstacleResponses.some(Boolean)
    ? directObstacleResponses
    : parseObstacleList(String(responses.obstacles_open ?? ""));

  const goals = padDraftList(
    storedGoals?.some(Boolean) ? storedGoals : goalsFromResponses,
  );
  const obstacles = padDraftList(
    storedObstacles?.some(Boolean) ? storedObstacles : obstaclesFromResponses,
  );

  return { goals, obstacles };
}

export function getPrimaryLane(responses: Record<string, string | string[]>) {
  const lane = String(responses.primary_lane ?? "");

  if (lane.toLowerCase().includes("employment")) {
    return "employment" as const;
  }

  if (lane.toLowerCase().includes("recovery")) {
    return "recovery" as const;
  }

  if (lane.toLowerCase().includes("both")) {
    return "both" as const;
  }

  return "unknown" as const;
}

export function isHousingUnstable(responses: Record<string, string | string[]>) {
  const housing = String(responses.housing_status ?? "").toLowerCase();
  return (
    housing.includes("temporary") ||
    housing.includes("shelter") ||
    housing.includes("unstable") ||
    housing.includes("eviction")
  );
}

export function hasLegalPressure(responses: Record<string, string | string[]>) {
  const legal = String(responses.legal_status ?? "").toLowerCase();
  const court = String(responses.court_date ?? "").toLowerCase();
  return (
    (legal !== "none" && legal.length > 0) ||
    court.includes("this week") ||
    court.includes("next week")
  );
}