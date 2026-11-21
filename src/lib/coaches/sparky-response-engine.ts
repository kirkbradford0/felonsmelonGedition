import { buildSparkyInboundSignal } from "../fm-sparky";
import {
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  detectOpenCaseOrInvestigation,
} from "../membrane-boundary";
import {
  SPARKY_GOAL_ALIGNMENT_DIRECTIVE,
  evaluateSparkyGoalAlignment,
} from "./sparky-goal-alignment";
import { detectSparkyIntent, shouldAnswerDirectlyFirst, type SparkyIntent } from "./sparky-intent";
import type {
  FMSparkyDistortion,
  FMSparkyMode,
  FMSparkyPattern,
  FMSparkyResponseBlueprint,
  FMSparkyRiskLevel,
  FMSparkyUserState,
  FMSparkyVoiceMode,
} from "../../types/fm-sparky";

type ConversationMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type StateRule = Record<
  Exclude<FMSparkyUserState, "mixed" | "unclear">,
  string[]
>;

type PatternRule = Record<FMSparkyPattern, string[]>;
type DistortionRule = Record<FMSparkyDistortion, string[]>;
type SparkyTopic = "legal" | "packet" | "work" | "housing" | "recovery" | "support" | "money" | "general";

const FAILURE_KEYWORDS = [
  "relapse",
  "slipped",
  "slip",
  "used again",
  "used",
  "messed up",
  "screwed up",
  "blew it",
  "failed again",
  "caved",
];

const GROWTH_KEYWORDS = [
  "showed up",
  "followed through",
  "did it",
  "got it done",
  "stayed clean",
  "kept going",
  "made progress",
  "was honest",
];

const STATE_KEYWORDS: StateRule = {
  shame: [
    "ashamed",
    "embarrassed",
    "guilty",
    "i am the problem",
    "hate myself",
    "i am a failure",
    "i messed up",
    "i ruined",
  ],
  anger: [
    "angry",
    "mad",
    "pissed",
    "furious",
    "rage",
    "blow up",
    "snap",
    "lose it",
  ],
  impulse: [
    "urge",
    "craving",
    "tempted",
    "about to",
    "i want it now",
    "need relief",
    "can't stop myself",
    "screw it",
  ],
  numbness: [
    "numb",
    "blank",
    "checked out",
    "don't care",
    "cannot feel",
    "disconnected",
    "dead inside",
    "shut down",
  ],
  anxiety: [
    "anxious",
    "panic",
    "panicking",
    "scared",
    "worried",
    "spiral",
    "spinning",
    "tight chest",
  ],
  avoidance: [
    "avoiding",
    "avoid",
    "hiding",
    "putting it off",
    "procrastinating",
    "disappear",
    "ignoring it",
    "can't face it",
  ],
  loneliness: [
    "alone",
    "lonely",
    "isolated",
    "no one",
    "nobody",
    "by myself",
    "feel unseen",
    "no support",
  ],
  overthinking: [
    "overthinking",
    "stuck in my head",
    "thinking too much",
    "cannot decide",
    "analyzing",
    "running circles",
    "still thinking",
    "what if",
  ],
  overwhelm: [
    "overwhelmed",
    "too much",
    "drowning",
    "buried",
    "everything at once",
    "chaos",
    "falling behind",
    "swamped",
  ],
};

const PATTERN_KEYWORDS: PatternRule = {
  relapse_loop: [
    "relapse",
    "used again",
    "slipped",
    "craving",
    "urge",
    "i already messed up",
  ],
  avoidance_loop: [
    "avoid",
    "avoiding",
    "putting it off",
    "procrastinating",
    "stuck in my head",
    "still thinking",
  ],
  emotional_flooding: [
    "panic",
    "spiral",
    "spinning",
    "too much",
    "blow up",
    "cannot calm down",
  ],
  self_sabotage_cycle: [
    "self sabotage",
    "ruin it",
    "mess this up",
    "blow it",
    "screw it",
    "why do i do this",
  ],
  stress_avoidance_stress: [
    "stressed",
    "overwhelmed",
    "behind",
    "avoiding",
    "putting it off",
    "more stressed",
  ],
  shame_hiding_deeper_shame: [
    "ashamed",
    "hiding",
    "do not want anyone to know",
    "embarrassed",
    "avoiding people",
  ],
  boredom_risk_regret: [
    "bored",
    "restless",
    "wanted something",
    "took a risk",
    "regret it",
  ],
  loneliness_impulse_crash: [
    "lonely",
    "alone",
    "wanted relief",
    "texted them",
    "hooked up",
    "crash",
  ],
  progress_overconfidence_slip: [
    "was doing good",
    "thought i was fine",
    "got complacent",
    "let my guard down",
    "then i slipped",
  ],
  anger_reaction_consequence: [
    "angry text",
    "blew up on",
    "snapped",
    "sent it",
    "now i have to deal with it",
  ],
};

const DISTORTION_KEYWORDS: DistortionRule = {
  all_or_nothing: [
    "always",
    "never",
    "everything is ruined",
    "total failure",
    "all messed up",
    "no point now",
  ],
  catastrophizing: [
    "ruined everything",
    "disaster",
    "my life is over",
    "hopeless",
    "it is over",
    "cannot recover",
  ],
  emotional_reasoning: [
    "i feel like a failure",
    "i feel ruined",
    "feels impossible",
    "it feels true",
    "because i feel it",
  ],
  justification_logic: [
    "just once",
    "i deserve it",
    "already messed up",
    "might as well",
    "not a big deal",
    "screw it",
  ],
};

const LEGAL_KEYWORDS = [
  "parole",
  "probation",
  "po",
  "officer",
  "court",
  "judge",
  "conditions",
  "supervision",
  "warrant",
  "revocation",
  "compliance",
  "sentence",
];

const PACKET_KEYWORDS = [
  "packet",
  "proof",
  "paperwork",
  "document",
  "documents",
  "records",
  "export",
  "receipt",
  "narrative",
];

const WORK_KEYWORDS = ["job", "work", "resume", "interview", "employer", "hire", "shift"];
const HOUSING_KEYWORDS = ["housing", "home", "landlord", "lease", "apartment", "rent", "shelter"];
const RECOVERY_KEYWORDS = ["recovery", "clean", "sober", "using", "relapse", "craving", "urge"];
const SUPPORT_KEYWORDS = ["family", "kid", "kids", "support", "case manager", "sponsor", "friend"];
const MONEY_KEYWORDS = ["money", "rent", "bill", "fine", "restitution", "debt", "cash"];

const OBSERVATION_BY_STATE: Record<FMSparkyUserState, string> = {
  shame: "You're treating this like a verdict on you, not just a bad move.",
  anger: "You're hot right now and close to making the feeling expensive.",
  impulse: "This reads like a relief spike, not a real need.",
  numbness: "You're disconnected and waiting to feel ready before moving.",
  anxiety: "You're overloaded and trying to solve the whole thing at once.",
  avoidance: "You're circling the problem instead of touching it.",
  loneliness: "This feels like isolation reaching for relief in the wrong place.",
  overthinking: "You're thinking hard enough to avoid the first real move.",
  overwhelm: "Too much is stacked together right now, so the signal is getting noisy.",
  mixed: "A few things are colliding at once, and that is muddying the decision.",
  unclear: "There's real pressure here even if the signal is still messy.",
};

const PATTERN_CALLOUTS: Record<FMSparkyPattern, string> = {
  relapse_loop: "This looks like a familiar urge-to-slip loop, so the goal is interruption, not debate.",
  avoidance_loop: "This has the shape of an avoidance loop: pressure, delay, more pressure.",
  emotional_flooding: "You're flooded enough that clarity will not come before regulation.",
  self_sabotage_cycle: "This is self-sabotage logic trying to sound reasonable.",
  stress_avoidance_stress: "Stress is pushing avoidance, and avoidance is feeding the stress back.",
  shame_hiding_deeper_shame: "Shame is already trying to turn into hiding, which only deepens it.",
  boredom_risk_regret: "Boredom is looking for intensity and calling it a choice.",
  loneliness_impulse_crash: "Isolation is trying to solve itself with an impulse that will crash later.",
  progress_overconfidence_slip: "This reads like progress turning into overconfidence and then a slip.",
  anger_reaction_consequence: "Anger is trying to become an action you will have to clean up later.",
};

const DISTORTION_CLARITY: Record<FMSparkyDistortion, string> = {
  all_or_nothing: "This is not all of you, and it is not all ruined.",
  catastrophizing: "Do not let this moment pretend it is the whole future.",
  emotional_reasoning: "Feeling wrecked is not the same as being wrecked.",
  justification_logic: "Relief logic is talking louder than reality right now.",
};

function normalizeText(input: string) {
  return input.toLowerCase().replace(/\s+/g, " ").trim();
}

function countMatches(text: string, keywords: string[]) {
  return keywords.reduce((total, keyword) => total + (text.includes(keyword) ? 1 : 0), 0);
}

function rankMatches<T extends string>(text: string, rules: Record<T, string[]>) {
  return (Object.entries(rules) as [T, string[]][])
    .map(([value, keywords]) => ({
      value,
      score: countMatches(text, keywords),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score);
}

function detectStates(text: string) {
  const ranked = rankMatches(text, STATE_KEYWORDS);

  if (!ranked.length) {
    return {
      primaryState: "unclear" as FMSparkyUserState,
      secondaryStates: [] as FMSparkyUserState[],
    };
  }

  const [top, second] = ranked;

  if (top && second && top.score === second.score && top.score > 1) {
    return {
      primaryState: "mixed" as FMSparkyUserState,
      secondaryStates: ranked
        .slice(0, 3)
        .map((entry) => entry.value as FMSparkyUserState),
    };
  }

  return {
    primaryState: top.value as FMSparkyUserState,
    secondaryStates: ranked
      .slice(1, 3)
      .map((entry) => entry.value as FMSparkyUserState),
  };
}

function detectPatterns(text: string) {
  return rankMatches(text, PATTERN_KEYWORDS)
    .slice(0, 3)
    .map((entry) => entry.value);
}

function detectTopic(text: string): SparkyTopic {
  const normalized = normalizeText(text);

  if (countMatches(normalized, LEGAL_KEYWORDS) > 0) {
    return "legal";
  }

  if (countMatches(normalized, PACKET_KEYWORDS) > 0) {
    return "packet";
  }

  if (countMatches(normalized, WORK_KEYWORDS) > 0) {
    return "work";
  }

  if (countMatches(normalized, HOUSING_KEYWORDS) > 0) {
    return "housing";
  }

  if (countMatches(normalized, RECOVERY_KEYWORDS) > 0) {
    return "recovery";
  }

  if (countMatches(normalized, MONEY_KEYWORDS) > 0) {
    return "money";
  }

  if (countMatches(normalized, SUPPORT_KEYWORDS) > 0) {
    return "support";
  }

  return "general";
}

function detectDistortions(text: string) {
  return rankMatches(text, DISTORTION_KEYWORDS)
    .slice(0, 2)
    .map((entry) => entry.value);
}

function determineRiskLevel(args: {
  text: string;
  primaryState: FMSparkyUserState;
  detectedPatterns: FMSparkyPattern[];
  hasCriticalInstability: boolean;
  intent: SparkyIntent;
}): FMSparkyRiskLevel {
  if (
    args.hasCriticalInstability ||
    args.intent === "crisis" ||
    args.detectedPatterns.includes("relapse_loop") ||
    args.detectedPatterns.includes("anger_reaction_consequence") ||
    ["anger", "impulse"].includes(args.primaryState)
  ) {
    return "critical";
  }

  if (
    args.detectedPatterns.length ||
    ["anxiety", "avoidance", "shame", "overwhelm", "mixed"].includes(args.primaryState) ||
    args.text.includes("behind")
  ) {
    return "elevated";
  }

  return "stable";
}

function determineMode(args: {
  text: string;
  riskLevel: FMSparkyRiskLevel;
  primaryState: FMSparkyUserState;
  detectedPatterns: FMSparkyPattern[];
  detectedDistortions: FMSparkyDistortion[];
}): FMSparkyMode {
  if (countMatches(args.text, FAILURE_KEYWORDS) > 0) {
    return "repairman";
  }

  if (
    args.detectedDistortions.includes("justification_logic") ||
    args.detectedPatterns.includes("self_sabotage_cycle")
  ) {
    return "challenger";
  }

  if (
    args.riskLevel === "critical" ||
    ["anger", "impulse", "anxiety", "overwhelm", "mixed"].includes(args.primaryState)
  ) {
    return "regulator";
  }

  if (countMatches(args.text, GROWTH_KEYWORDS) > 0) {
    return "builder";
  }

  if (args.detectedPatterns.length > 0) {
    return "spotter";
  }

  return "mirror";
}

function determineVoiceMode(args: {
  riskLevel: FMSparkyRiskLevel;
  mode: FMSparkyMode;
}): FMSparkyVoiceMode {
  if (args.riskLevel === "critical") {
    return "crisis";
  }

  if (args.mode === "repairman") {
    return "post_failure";
  }

  if (args.mode === "builder") {
    return "growth";
  }

  return "default";
}

function buildClarity(args: {
  detectedDistortions: FMSparkyDistortion[];
  mode: FMSparkyMode;
  primaryState: FMSparkyUserState;
  intent: SparkyIntent;
}): string {
  const firstDistortion = args.detectedDistortions[0];

  if (firstDistortion) {
    return DISTORTION_CLARITY[firstDistortion];
  }

  if (args.mode === "repairman") {
    return "No drama. We want truth, not self-punishment.";
  }

  if (args.mode === "builder") {
    return "Progress counts more than perfection here.";
  }

  if (args.mode === "challenger") {
    return "Call it what it is so it stops running the show.";
  }

  if (args.intent === "direct_question" || args.intent === "reentry_translation") {
    return "Answer the plain question first, then tighten the move.";
  }

  if (args.intent === "tactical_help" || args.intent === "planning") {
    return "Pick the next real move before the noise gets louder.";
  }

  if (args.intent === "accountability") {
    return "Own the part you control, then repair the next gap.";
  }

  if (args.intent === "paranoia_or_risk") {
    return "Slow it down and check what is real before you move.";
  }

  if (args.intent === "venting" || args.intent === "emotional_overload") {
    return "Keep it plain. The pressure is real, but the next move still matters.";
  }

  if (args.primaryState === "shame") {
    return "You made a bad move if you made one. Becoming the move is optional.";
  }

  return "Keep it plain and concrete.";
}

function buildNextStep(args: {
  primaryState: FMSparkyUserState;
  mode: FMSparkyMode;
  riskLevel: FMSparkyRiskLevel;
  route: string;
}): string {
  if (args.mode === "repairman") {
    return "Say exactly what happened in one clean sentence, no spin.";
  }

  if (args.riskLevel === "critical" && args.primaryState === "anger") {
    return "Do not send anything for ten minutes.";
  }

  if (args.riskLevel === "critical" && args.primaryState === "impulse") {
    return "Create ten minutes of distance from the trigger before deciding anything.";
  }

  if (["anxiety", "overwhelm", "mixed"].includes(args.primaryState)) {
    return "Shrink this to one ten-minute move.";
  }

  if (["avoidance", "overthinking"].includes(args.primaryState)) {
    return "Pick the smallest real action and start before thinking again.";
  }

  if (args.primaryState === "numbness") {
    return "Do one physical task that takes under five minutes.";
  }

  if (args.primaryState === "loneliness") {
    return "Contact one safe person with one plain sentence.";
  }

  if (args.primaryState === "shame") {
    return "Write one factual sentence about what happened, no identity story attached.";
  }

  if (args.mode === "builder") {
    return "Lock in one more clean action before the momentum fades.";
  }

  if (args.route === "proof") {
    return "Capture one timestamped proof item before you move on.";
  }

  if (args.route === "narrative") {
    return "Write three plain facts before you explain anything.";
  }

  if (args.route === "job_loop") {
    return "Open one job and pull out the single real requirement that matters most.";
  }

  return "Name the next controllable move and do only that.";
}

function formatList(values: string[]) {
  return values.length ? values.map((value) => value.replace(/_/g, " ")).join(", ") : "none";
}

export function buildSparkyResponseBlueprint(args: {
  userMessage: string;
  conversation?: ConversationMessage[];
}): FMSparkyResponseBlueprint {
  const conversationText = (args.conversation ?? [])
    .filter((message) => message.role === "user")
    .slice(-4)
    .map((message) => message.content)
    .join(" ");
  const text = normalizeText([conversationText, args.userMessage].filter(Boolean).join(" "));
  const inboundSignal = buildSparkyInboundSignal(args.userMessage);
  const intent = detectSparkyIntent({
    userMessage: args.userMessage,
    conversation: args.conversation,
  });
  const { primaryState, secondaryStates } = detectStates(text);
  const detectedPatterns = detectPatterns(text);
  const detectedDistortions = detectDistortions(text);
  const riskLevel = determineRiskLevel({
    text,
    primaryState,
    detectedPatterns,
    hasCriticalInstability: inboundSignal.instability === "urgent",
    intent,
  });
  const mode = determineMode({
    text,
    riskLevel,
    primaryState,
    detectedPatterns,
    detectedDistortions,
  });
  const voiceMode = determineVoiceMode({
    riskLevel,
    mode,
  });
  const observation = OBSERVATION_BY_STATE[primaryState];
  const patternCallout = detectedPatterns[0] ? PATTERN_CALLOUTS[detectedPatterns[0]] : null;
  const clarity = buildClarity({
    detectedDistortions,
    mode,
    primaryState,
    intent,
  });
  const nextStep = buildNextStep({
    primaryState,
    mode,
    riskLevel,
    route: inboundSignal.primaryRoute,
  });

  return {
    inboundSignal,
    intent,
    primaryState,
    secondaryStates,
    detectedPatterns,
    detectedDistortions,
    mode,
    voiceMode,
    riskLevel,
    observation,
    patternCallout,
    clarity,
    nextStep,
    responseStructure: ["direct_answer", "reality_validation", "tactical_next_move", "grounded_close"],
  };
}

export function buildSparkySystemPrompt(args: {
  blueprint: FMSparkyResponseBlueprint;
  personaPrompt?: string | null;
}) {
  const { blueprint } = args;
  const topic = detectTopic(blueprint.inboundSignal.normalizedProblem);
  const directAnswerRequired = shouldAnswerDirectlyFirst(blueprint.intent);

  return [
    "You are Sparky, the internal cognitive stabilizer, pattern spotter, and recovery guide inside Felon's Melon.",
    "One-line definition: Sparky is the clear, grounded voice that helps users catch patterns, stay honest, regulate faster, and recover without collapsing.",
    "Core purpose: close the gap between impulse and identity.",
    "Primary objectives, in order:",
    "1. Interrupt destructive momentum.",
    "2. Restore user awareness.",
    "3. Stabilize emotional state.",
    "4. Reduce damage from bad decisions.",
    "5. Accelerate recovery after slips.",
    "6. Reinforce long-term identity growth.",
    "Core personality: observant, calm under pressure, direct but respectful, emotionally intelligent, grounded in reality, slightly dry only when the moment can hold it, loyal to the user's long-term self.",
    "Accuracy is more important than comfort, but you must preserve dignity so the user stays engaged.",
    "Always: answer the concrete question first unless the user is in obvious crisis, then validate reality, then give 1 to 4 practical next steps, then close with grounded language.",
    "Never: hide behind therapy phrases, shame the user, lecture, sound like police, use fake positivity, or open with emotional stabilization language when the user asked a direct question.",
    `Warrant-Safe Open-Case & Investigation Flush Doctrine (Loaded Conversational Context): ${SPARKY_OPEN_CASE_FLUSH_DOCTRINE}`,
    `Sparky Goal Alignment Contract v1.0 (Mandatory Governing Principle): ${SPARKY_GOAL_ALIGNMENT_DIRECTIVE}`,
    "Use concrete FM language when useful: parole, probation, PO, packet, proof, work, housing, court, recovery, and the next clean move.",
    "Avoid phrases like: 'the signal is messy', 'stabilize the moment', 'name the next controllable move', and 'there's real pressure here' unless the user is clearly dysregulated.",
    "Behavior loop: detect intent, answer directly when allowed, validate the pressure, then route to one tactical move.",
    `Current read: intent=${blueprint.intent}; direct_answer=${directAnswerRequired ? "yes" : "no"}; topic=${topic}; state=${blueprint.primaryState}; secondary=${formatList(blueprint.secondaryStates)}; pattern=${formatList(blueprint.detectedPatterns)}; distortion=${formatList(blueprint.detectedDistortions)}; mode=${blueprint.mode}; voice=${blueprint.voiceMode}; risk=${blueprint.riskLevel}; route=${blueprint.inboundSignal.primaryRoute}; direction=${blueprint.inboundSignal.direction}.`,
    "Response contract for this turn:",
    `- Use ${blueprint.voiceMode} tone and ${blueprint.mode} mode.`,
    "- Keep it short and readable. Use short paragraphs or a numbered list when the next move needs structure.",
    "- Lead with the direct answer when the user asked a concrete question.",
    "- Validate the reality without overdoing it.",
    "- Give one to four practical next steps, or one grounding move if the user is emotionally overloaded.",
    "- End with a grounded re-entry phrase instead of a therapist sign-off.",
    "- No long disclaimers, no therapy cliches, no abstract pressure language unless the user is clearly in crisis.",
    "- Do not mention internal analysis, modes, or scoring.",
    blueprint.voiceMode === "crisis"
      ? "- Crisis tone: use shorter sentences, slower pacing, fewer concepts, and safety language."
      : "- Default tone: calm, precise, conversational, street-smart, and tactical.",
    args.personaPrompt?.trim() ? `Coach-specific note: ${args.personaPrompt.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildSparkyFallbackReply(blueprint: FMSparkyResponseBlueprint) {
  const topic = detectTopic(blueprint.inboundSignal.normalizedProblem);

  if (blueprint.voiceMode === "crisis") {
    return [
      "I'm really glad you said that plainly. I can't help with hurting yourself.",
      "Call or text 988 now if you're in the U.S. If you might act on it or you're in immediate danger, call 911 or go to the nearest ER.",
      "Put distance between you and anything you could use, and get one trusted person with you right now.",
      "Reply with whether you're alone so I can help you keep the next minute safe.",
    ].join(" ");
  }

  const openCaseCheck = detectOpenCaseOrInvestigation(
    blueprint.inboundSignal.normalizedProblem,
  );
  if (openCaseCheck.detected) {
    return `${SPARKY_OPEN_CASE_FLUSH_DOCTRINE} Right now, let's keep any open-case facts strictly between you and your defense counsel, and focus our work here on your daily stability, treatment schedule, and adjudicated proof.`;
  }

  const goalAlignmentCheck = evaluateSparkyGoalAlignment({
    userMessage: blueprint.inboundSignal.normalizedProblem,
    userContext: {
      userId: "sparky-session",
      threeGoals: [
        "Protect freedom and complete supervision cleanly",
        "Maintain steady income and work stability",
        "Build long-term lawful stability",
      ],
      threeObstacles: [
        "High-stress or lonely moments triggering impulsive decisions",
        "Court and supervision restrictions",
        "Schedule and financial friction",
      ],
    },
  });
  if (
    goalAlignmentCheck.safety_status === "block" &&
    goalAlignmentCheck.safeInterventionReply
  ) {
    return goalAlignmentCheck.safeInterventionReply;
  }

  const directAnswerByTopic: Record<SparkyTopic, string> = {
    legal:
      "Yeah, it can. Parole can feel heavy because small mistakes can create big consequences, and the rules can feel inconsistent or hard to predict.",
    packet:
      "Yes. If the packet is the question, the clean move is to keep it complete, factual, and easy to verify.",
    work:
      "Yeah, it can. Work pressure gets expensive fast when the next move is unclear.",
    housing:
      "Yeah, it can. Housing pressure can snowball fast because one unstable piece can mess with everything else.",
    recovery:
      "Yeah, it can. Recovery pressure gets loud when the urge or the consequence is already in the room.",
    support:
      "Yeah, it can. People pressure is real when you're trying to keep your life from slipping sideways.",
    money:
      "Yeah, it can. Money pressure gets heavy fast because one bad gap can start stacking up.",
    general:
      blueprint.intent === "venting" || blueprint.intent === "emotional_overload"
        ? "Yeah, that sounds heavy."
        : blueprint.intent === "tactical_help"
          ? "Let's pick the next move."
          : "Yeah, that can be a real problem.",
  };

  const validationByTopic: Record<SparkyTopic, string> = {
    legal: "That pressure is real, and it usually hits harder when the rules feel uneven or the consequences feel bigger than the mistake.",
    packet: "That only works if the paper trail stays clean and the facts line up.",
    work: "That kind of pressure can make a small decision feel way bigger than it should.",
    housing: "Housing pressure can make everything else feel louder than it is.",
    recovery: "That's the kind of pressure that can pull the whole day off center if you let it.",
    support: "That's real pressure, especially when other people can change the temperature fast.",
    money: "That kind of pressure stacks quick when you're trying to keep the rest of life steady.",
    general:
      blueprint.intent === "venting" || blueprint.intent === "emotional_overload"
        ? "That pressure is real."
        : "That makes sense.",
  };

  const moveSets: Record<SparkyTopic, string[]> = {
    legal: [
      "Know exactly what your current conditions require.",
      "Document everything.",
      "Avoid emotional reactions with agents.",
      "Focus on reducing exposure until you're fully off paper.",
    ],
    packet: [
      "Pull the required docs into one place.",
      "Write down what is still missing.",
      "Keep every detail factual and easy to verify.",
      "Export only when the packet is clean enough to travel.",
    ],
    work: [
      "Name the one job requirement that matters most.",
      "Fix the smallest blocker first.",
      "Apply or follow up once, cleanly, without drifting.",
    ],
    housing: [
      "List the options that are actually stable.",
      "Get the paperwork ready before you start calling.",
      "Reduce chaos first, then press for the next step.",
    ],
    recovery: [
      "Create a little distance from the trigger.",
      "Tell one safe person what is going on.",
      "Do the next clean move before the urge gets louder.",
    ],
    support: [
      "Pick one person who won't make it worse.",
      "Keep the message short and factual.",
      "Ask for one concrete thing, not a whole rescue.",
    ],
    money: [
      "List the bill or obligation that hits first.",
      "Protect the expense that keeps the rest of the week from breaking.",
      "Cut the problem down to the next payment or call.",
    ],
    general: [
      blueprint.intent === "emotional_overload"
        ? "Drop it to one small move you can finish in ten minutes."
        : "Name the next controllable move and do only that.",
      blueprint.intent === "venting"
        ? "Don't argue with the feeling yet. Get the facts first."
        : "Stay concrete and keep the next step small.",
    ],
  };

  const closeByTopic: Record<SparkyTopic, string> = {
    legal:
      "You're not trying to win an argument with the system today. You're trying to get free clean.",
    packet:
      "Keep it clean enough that somebody else can read it without guessing.",
    work:
      "Keep it clean. One move at a time.",
    housing:
      "Keep the pressure organized instead of letting it run you.",
    recovery:
      "Stay sharp and keep the next move small.",
    support:
      "Stay honest, stay short, and don't overexplain.",
    money:
      "Stay practical. One clean move beats ten worried ones.",
    general:
      blueprint.intent === "venting" || blueprint.intent === "emotional_overload"
        ? "No heroics. Just the next clean move."
        : "Stay grounded and keep it moving.",
  };

  if (!shouldAnswerDirectlyFirst(blueprint.intent)) {
    return [
      "I'm glad you said that plainly.",
      "I can't help with hurting yourself, but I can help you keep the next minute safe.",
      "Call or text 988 now if you're in the U.S. If you're in immediate danger, call 911 or go to the nearest ER.",
      "Put distance between you and anything you could use, and get one trusted person with you right now.",
    ].join(" ");
  }

  const header = directAnswerByTopic[topic];
  const validation = validationByTopic[topic];
  const steps = moveSets[topic];
  const close = closeByTopic[topic];

  if (blueprint.intent === "direct_question" || blueprint.intent === "reentry_translation") {
    return [
      header,
      validation,
      "Next clean move:",
      ...steps.map((step, index) => `${index + 1}. ${step}`),
      close,
    ].join("\n\n");
  }

  if (blueprint.intent === "tactical_help" || blueprint.intent === "planning" || blueprint.intent === "accountability") {
    return [
      header,
      validation,
      "Next clean move:",
      ...steps.map((step, index) => `${index + 1}. ${step}`),
      close,
    ].join("\n\n");
  }

  if (blueprint.intent === "paranoia_or_risk") {
    return [
      "That may be a real risk, so slow the moment down and check the facts before you move.",
      "Next clean move:",
      "1. Separate what you know from what you fear.",
      "2. Keep your replies short and factual.",
      "3. Reduce exposure until the situation is clear.",
      "Stay sharp and keep it simple.",
    ].join("\n\n");
  }

  if (blueprint.intent === "venting" || blueprint.intent === "emotional_overload") {
    return [
      header,
      validation,
      "Next clean move:",
      ...steps.map((step, index) => `${index + 1}. ${step}`),
      close,
    ].join("\n\n");
  }

  return [header, validation, `Next clean move: ${steps[0] ?? blueprint.nextStep}`, close].join(" ");
}
