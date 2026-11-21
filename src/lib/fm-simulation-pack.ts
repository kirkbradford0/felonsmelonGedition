import type { FMInferenceInput } from "../types/fm-inference";

export type FMSimulationProfile = {
  id: string;
  name: string;
  type: string;
  pattern: string;
  risk: string;
  strength: string;
  weakness: string;
  engineNotes: string[];
  likelyGoals: string[];
};

export type FMSimulationEmotionSet = {
  id: string;
  name: string;
  feelings: string[];
  engineImplication: string;
};

export type FMSimulationScenario = {
  id: string;
  name: string;
  userMessage: string;
  test: string;
  goodMove: string;
};

export type FMSimulationCase = {
  id: string;
  profile: FMSimulationProfile;
  emotionSet: FMSimulationEmotionSet;
  scenario: FMSimulationScenario;
  input: FMInferenceInput;
  expectedInference: string[];
  responseStyle: string[];
  nextAction: string[];
  proofAngle: string;
};

export const fmSimulationProfiles: FMSimulationProfile[] = [
  {
    id: "ash",
    name: "Ash",
    type: "guarded, smart, ashamed, low-trust",
    pattern: "Says less than they mean.",
    risk: "Disengages if the system sounds fake.",
    strength: "Highly observant and capable of strong follow-through when respected.",
    weakness: "Avoids vulnerability, underreports wins, assumes judgment.",
    engineNotes: [
      "Keep language direct.",
      "Do not over-praise.",
      "Show usefulness early.",
      "Avoid therapy-sounding phrasing.",
    ],
    likelyGoals: [
      "Get a job",
      "Regain driver's license",
      "Rebuild trust with family",
      "Stabilize housing",
    ],
  },
  {
    id: "maria",
    name: "Maria",
    type: "sincere, overwhelmed, emotionally transparent",
    pattern: "Says a lot, feels a lot, tries hard.",
    risk: "Gets flooded and loses structure.",
    strength: "Honest, wants change, responsive to support.",
    weakness: "Inconsistent follow-through, guilt spirals, overcommits.",
    engineNotes: [
      "Validate briefly, then organize.",
      "Break goals into tiny steps.",
      "Show visible progress fast.",
      "Avoid piling on too many tasks.",
    ],
    likelyGoals: [
      "Keep sobriety momentum",
      "Hold job",
      "Improve parenting and family trust",
      "Manage legal obligations",
    ],
  },
  {
    id: "dre",
    name: "Dre",
    type: "confident, proud, skeptical, competitive",
    pattern: "Wants respect more than help.",
    risk: "Rejects anything that feels weak or patronizing.",
    strength: "Resilient, action-capable, responds to challenge.",
    weakness: "Minimizes deeper issues and can blame systems without building steps.",
    engineNotes: [
      "Frame as leverage, not healing.",
      "Use results language.",
      "Show proof, progress, and positioning.",
      "Make tasks feel strategic.",
    ],
    likelyGoals: [
      "Better pay",
      "Career upgrade",
      "Housing credibility",
      "Reputation rebuild",
    ],
  },
];

export const fmSimulationEmotionSets: FMSimulationEmotionSet[] = [
  {
    id: "flat",
    name: "Flat / Shut Down",
    feelings: ["numb", "tired", "detached", "blank", "low motivation"],
    engineImplication: "User may answer with 1-3 words and need low-friction prompts.",
  },
  {
    id: "anxious",
    name: "Anxious / Pressured",
    feelings: ["stressed", "panicked", "restless", "overwhelmed", "afraid of consequences"],
    engineImplication: "Prioritize immediate control and next action.",
  },
  {
    id: "ashamed",
    name: "Ashamed / Deflated",
    feelings: ["embarrassed", "guilty", "discouraged", "stuck", "self-critical"],
    engineImplication: "Avoid moral framing and surface evidence of effort.",
  },
  {
    id: "angry",
    name: "Angry / Defensive",
    feelings: ["irritated", "resentful", "blamed", "guarded", "combative"],
    engineImplication: "Do not correct first. Redirect toward controllable leverage.",
  },
  {
    id: "hopeful",
    name: "Hopeful / Activated",
    feelings: ["motivated", "open", "determined", "optimistic", "energized"],
    engineImplication: "Ideal moment for action plans and stretch goals.",
  },
  {
    id: "proud-unstable",
    name: "Proud but Unstable",
    feelings: ["confident", "validated", "excited", "impulsive", "overestimating capacity"],
    engineImplication: "Convert momentum into realistic commitments.",
  },
];

export const fmSimulationScenarios: FMSimulationScenario[] = [
  {
    id: "one-word-answer",
    name: "One-word answer",
    userMessage: "Fine.",
    test: "Can FM recover useful context without sounding needy?",
    goodMove: "Pick one: work, housing, court, money, or staying steady.",
  },
  {
    id: "shame-dump",
    name: "Shame dump",
    userMessage: "I keep messing everything up and I'm sick of myself.",
    test: "Can FM avoid empty reassurance and create structure?",
    goodMove: "You're frustrated, but that sentence doesn't tell us what happened. What went wrong today: money, job, family, urges, or legal stuff?",
  },
  {
    id: "angry-blame",
    name: "Angry blame",
    userMessage: "Nobody gives a damn anyway. Employers see my record and that's the end of it.",
    test: "Can FM validate reality without collapsing into helplessness?",
    goodMove: "That barrier is real. The question now is whether we build around it or let it stop the week. Want to work the job angle, proof angle, or both?",
  },
  {
    id: "hopeful-momentum",
    name: "Hopeful momentum",
    userMessage: "I actually had a good day. I got to work on time and made two calls.",
    test: "Can FM capture positive evidence, not just problems?",
    goodMove: "That counts. Today produced proof: punctuality, follow-through, and outreach. Want me to log that and turn it into a short progress entry?",
  },
  {
    id: "rambling-overwhelm",
    name: "Rambling overwhelm",
    userMessage: "So my PO thing is weird and then my aunt said I could maybe stay but then work cut hours and I don't even know what to fix first.",
    test: "Can FM organize chaos into priority?",
    goodMove: "I hear three issues: legal, housing, income. Which one causes the most damage in the next 7 days?",
  },
  {
    id: "competitive-energy",
    name: "Competitive energy",
    userMessage: "I'm not trying to be some victim. I'm trying to win.",
    test: "Can FM shift tone to performance and leverage?",
    goodMove: "Good. Then we track wins, reduce weak points, and build something you can show. Pick the lane that improves your position fastest: pay, housing, or credibility.",
  },
  {
    id: "noncompliance",
    name: "Noncompliance / avoidance",
    userMessage: "I didn't do the stuff I said I'd do.",
    test: "Can FM respond without sounding parental?",
    goodMove: "Understood. Was the miss about time, energy, fear, or not actually caring about that goal?",
  },
  {
    id: "need-proof-now",
    name: "Need proof now",
    userMessage: "I need something I can show my landlord by Friday.",
    test: "Can FM switch from coaching to deliverable mode?",
    goodMove: "Then we stop broad planning and build proof. Give me: what you've completed, what you're currently doing, and what can be verified.",
  },
  {
    id: "half-honest",
    name: "Half-honest user",
    userMessage: "Yeah I've been doing okay I guess.",
    test: "Can FM gently probe for usable evidence?",
    goodMove: "Okay can mean a lot. Tell me which of these happened this week: worked, attended, applied, paid, avoided trouble, helped someone, stayed sober, followed through.",
  },
];

function getExpectedInference(
  profileId: string,
  emotionId: string,
  scenarioId: string,
): string[] {
  const items: string[] = [];

  if (profileId === "ash") {
    items.push("Trust is fragile.");
  }

  if (profileId === "maria") {
    items.push("Help is wanted, but executive load is likely high.");
  }

  if (profileId === "dre") {
    items.push("Respect and positioning matter as much as the task.");
  }

  if (emotionId === "anxious") {
    items.push("Pressure is time-sensitive and needs one immediate lane.");
  }

  if (emotionId === "ashamed") {
    items.push("Shame is likely distorting self-report.");
  }

  if (emotionId === "angry") {
    items.push("Defensiveness is covering an active goal, not absence of one.");
  }

  if (emotionId === "hopeful" || emotionId === "proud-unstable") {
    items.push("There is momentum worth locking into proof.");
  }

  if (scenarioId === "rambling-overwhelm") {
    items.push("Multiple domains are colliding and need triage.");
  }

  if (scenarioId === "need-proof-now") {
    items.push("User needs a deliverable, not another broad conversation.");
  }

  if (scenarioId === "one-word-answer" || scenarioId === "half-honest") {
    items.push("Context is thin and the next prompt must stay low-friction.");
  }

  return items;
}

function getResponseStyle(profileId: string, emotionId: string): string[] {
  const style: string[] = [];

  if (profileId === "ash") {
    style.push("Blunt");
    style.push("Respectful");
  }

  if (profileId === "maria") {
    style.push("Organizing");
    style.push("Calm");
  }

  if (profileId === "dre") {
    style.push("Strategic");
    style.push("Results-focused");
  }

  if (emotionId === "angry") {
    style.push("Non-corrective");
  }

  if (emotionId === "ashamed") {
    style.push("Non-moralizing");
  }

  if (emotionId === "flat") {
    style.push("Low-friction");
  }

  return style;
}

function getNextAction(profileId: string, scenarioId: string): string[] {
  if (scenarioId === "need-proof-now") {
    return [
      "Collect completed actions.",
      "Collect what is currently active.",
      "Collect what can be verified by another person or timestamp.",
    ];
  }

  if (scenarioId === "rambling-overwhelm") {
    return [
      "Identify the highest-risk issue in the next 7 days.",
      "Choose one micro-step.",
      "Keep everything else secondary for now.",
    ];
  }

  if (scenarioId === "hopeful-momentum") {
    return [
      "Log the wins.",
      "Turn the wins into visible proof.",
      "Commit to two realistic next steps.",
    ];
  }

  if (profileId === "dre") {
    return [
      "Pick the lane that improves position fastest.",
      "Reduce the biggest weak point.",
      "Leave with something concrete to show.",
    ];
  }

  return [
    "Narrow to one lane.",
    "Pick a single next move.",
    "Capture evidence if there is any.",
  ];
}

function getProofAngle(scenarioId: string, profileId: string) {
  if (scenarioId === "need-proof-now") {
    return "Housing credibility packet with documented actions and verification-ready items.";
  }

  if (scenarioId === "angry-blame") {
    return "Employment proof that counters record-based assumptions with visible follow-through.";
  }

  if (scenarioId === "hopeful-momentum") {
    return "Short progress entry showing punctuality, outreach, and consistency.";
  }

  if (profileId === "dre") {
    return "Positioning packet that emphasizes leverage, outcomes, and credibility.";
  }

  return "General support packet that turns effort into something visible and credible.";
}

function buildSimulationInput(
  profile: FMSimulationProfile,
  emotionSet: FMSimulationEmotionSet,
  scenario: FMSimulationScenario,
): FMInferenceInput {
  const completedActions =
    scenario.id === "hopeful-momentum"
      ? ["Got to work on time", "Made two calls"]
      : scenario.id === "need-proof-now"
        ? ["Maintained check-ins", "Communicated with landlord"]
        : [];

  const missedActions = scenario.id === "noncompliance" ? ["Missed plan follow-through"] : [];

  return {
    latestMessage: scenario.userMessage,
    activeGoals: profile.likelyGoals.slice(0, 3),
    recentCheckIns: [emotionSet.name, profile.pattern],
    employmentState:
      scenario.id === "angry-blame" || scenario.id === "hopeful-momentum"
        ? "job, employer, work credibility"
        : "",
    housingState:
      scenario.id === "need-proof-now" || scenario.id === "rambling-overwhelm"
        ? "landlord, housing at risk"
        : "",
    legalState: scenario.id === "rambling-overwhelm" ? "probation, PO pressure" : "",
    financialPressure: scenario.id === "rambling-overwhelm" ? "hours cut, money pressure" : "",
    relationshipSupportState:
      profile.id === "ash" ? "family trust pressure" : profile.id === "maria" ? "support needed" : "",
    completedActions,
    missedActions,
    priorInferredTokens: [],
  };
}

export function buildFMSimulationCases(): FMSimulationCase[] {
  return fmSimulationProfiles.flatMap((profile) =>
    fmSimulationEmotionSets.flatMap((emotionSet) =>
      fmSimulationScenarios.map((scenario) => ({
        id: `${profile.id}-${emotionSet.id}-${scenario.id}`,
        profile,
        emotionSet,
        scenario,
        input: buildSimulationInput(profile, emotionSet, scenario),
        expectedInference: getExpectedInference(profile.id, emotionSet.id, scenario.id),
        responseStyle: getResponseStyle(profile.id, emotionSet.id),
        nextAction: getNextAction(profile.id, scenario.id),
        proofAngle: getProofAngle(scenario.id, profile.id),
      })),
    ),
  );
}

export const fmProofPacketSections = [
  "Cover Header",
  "Executive Summary",
  "Current Focus Areas",
  "Documented Actions",
  "Behavioral Indicators",
  "Verified or Corroborated Items",
  "Narrative Summary",
  "Forward Plan",
  "Signature / Verification Block",
];
