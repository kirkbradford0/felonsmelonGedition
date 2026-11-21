export type SparkyConversationMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type SparkyIntent =
  | "direct_question"
  | "venting"
  | "tactical_help"
  | "crisis"
  | "planning"
  | "emotional_overload"
  | "accountability"
  | "reentry_translation"
  | "paranoia_or_risk"
  | "unclear";

const CRISIS_KEYWORDS = [
  "suicide",
  "suicidal",
  "kill myself",
  "take my life",
  "end my life",
  "end it all",
  "hurt myself",
  "self harm",
  "self-harm",
  "overdose",
  "die",
  "want to die",
  "don’t want to live",
  "dont want to live",
  "don't want to live",
  "i want to give up",
  "want to give up",
  "can't go on",
  "cant go on",
];

const QUESTION_STARTERS = [
  "what",
  "why",
  "how",
  "should",
  "can",
  "could",
  "would",
  "do",
  "does",
  "is",
  "are",
  "will",
  "when",
  "where",
  "who",
  "which",
  "did",
  "am",
];

const TACTICAL_HELP_KEYWORDS = [
  "help me",
  "help me pick",
  "help me decide",
  "next move",
  "next step",
  "what should i do",
  "what do i do",
  "how do i",
  "what's the move",
  "whats the move",
  "what is the move",
  "figure out",
  "make a plan",
  "need a plan",
  "talk me through",
  "coach me",
];

const PLANNING_KEYWORDS = [
  "plan",
  "schedule",
  "calendar",
  "tomorrow",
  "today",
  "this week",
  "next week",
  "before",
  "after",
  "prep",
  "prepare",
  "organize",
  "map out",
];

const EMOTIONAL_OVERLOAD_KEYWORDS = [
  "overwhelmed",
  "too much",
  "flooded",
  "panic",
  "panicking",
  "can't think",
  "cant think",
  "brain is fried",
  "shut down",
  "numb",
  "everything is too much",
  "spiraling",
  "freaking out",
  "stressed out",
];

const ACCOUNTABILITY_KEYWORDS = [
  "i messed up",
  "i slipped",
  "i failed",
  "i lied",
  "i dropped the ball",
  "my fault",
  "i need to fix",
  "i need to make this right",
  "own it",
  "be honest",
  "i need to own",
  "i need to answer for",
];

const REENTRY_KEYWORDS = [
  "parole",
  "probation",
  "po",
  "officer",
  "court",
  "judge",
  "reentry",
  "re-entry",
  "supervision",
  "conditions",
  "warrant",
  "packet",
  "proof packet",
  "background",
  "case manager",
  "release",
  "sentence",
  "compliance",
  "requirements",
  "what does this mean",
  "translate this",
  "word this",
  "say this",
];

const PARANOIA_OR_RISK_KEYWORDS = [
  "they're watching",
  "they are watching",
  "following me",
  "set me up",
  "set up",
  "after me",
  "cops",
  "cop",
  "search",
  "raid",
  "danger",
  "unsafe",
  "hot",
  "risk",
  "trouble",
  "someone is after me",
];

const VENTING_KEYWORDS = [
  "this sucks",
  "bullshit",
  "fuck",
  "fed up",
  "pissed",
  "angry",
  "mad",
  "hate this",
  "frustrated",
  "annoyed",
  "done with this",
  "i'm done",
  "im done",
  "i'm sick of this",
  "im sick of this",
];

function normalizeText(input: string) {
  return input.toLowerCase().replace(/\s+/g, " ").trim();
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function startsWithQuestionWord(text: string) {
  const firstWord = text.split(" ", 1)[0] ?? "";
  return QUESTION_STARTERS.includes(firstWord.replace(/[^a-z]/g, ""));
}

function hasDirectQuestionShape(text: string) {
  return text.includes("?") || startsWithQuestionWord(text);
}

function detectIntentFromText(text: string): SparkyIntent {
  if (!text) {
    return "unclear";
  }

  if (includesAny(text, CRISIS_KEYWORDS)) {
    return "crisis";
  }

  if (includesAny(text, EMOTIONAL_OVERLOAD_KEYWORDS)) {
    return "emotional_overload";
  }

  if (includesAny(text, ACCOUNTABILITY_KEYWORDS)) {
    return "accountability";
  }

  if (hasDirectQuestionShape(text)) {
    return "direct_question";
  }

  if (includesAny(text, TACTICAL_HELP_KEYWORDS)) {
    return "tactical_help";
  }

  if (includesAny(text, PLANNING_KEYWORDS)) {
    return "planning";
  }

  if (includesAny(text, REENTRY_KEYWORDS)) {
    return includesAny(text, PARANOIA_OR_RISK_KEYWORDS) ? "paranoia_or_risk" : "reentry_translation";
  }

  if (includesAny(text, PARANOIA_OR_RISK_KEYWORDS)) {
    return "paranoia_or_risk";
  }

  if (includesAny(text, VENTING_KEYWORDS)) {
    return "venting";
  }

  if (/\b(i need|i want|i'm trying to|im trying to)\b/.test(text)) {
    return "tactical_help";
  }

  return "unclear";
}

export function detectSparkyIntent(args: {
  userMessage: string;
  conversation?: SparkyConversationMessage[];
}): SparkyIntent {
  const currentMessage = normalizeText(args.userMessage);
  const currentIntent = detectIntentFromText(currentMessage);

  if (currentIntent !== "unclear") {
    return currentIntent;
  }

  const conversationText = (args.conversation ?? [])
    .filter((message) => message.role === "user")
    .slice(-3)
    .map((message) => message.content)
    .join(" ");

  return detectIntentFromText(normalizeText(conversationText));
}

export function isCrisisIntent(intent: SparkyIntent) {
  return intent === "crisis";
}

export function shouldAnswerDirectlyFirst(intent: SparkyIntent) {
  return intent !== "crisis";
}

export function getSparkyIntentSignalWeight(intent: SparkyIntent) {
  switch (intent) {
    case "direct_question":
      return 2;
    case "tactical_help":
    case "planning":
    case "accountability":
      return 4;
    case "reentry_translation":
      return 3;
    case "paranoia_or_risk":
      return 1;
    case "emotional_overload":
      return 1;
    case "venting":
    case "crisis":
    case "unclear":
    default:
      return 0;
  }
}

export function getSparkyIntentLabel(intent: SparkyIntent) {
  switch (intent) {
    case "direct_question":
      return "direct question";
    case "venting":
      return "venting";
    case "tactical_help":
      return "tactical help";
    case "crisis":
      return "crisis";
    case "planning":
      return "planning";
    case "emotional_overload":
      return "emotional overload";
    case "accountability":
      return "accountability";
    case "reentry_translation":
      return "reentry translation";
    case "paranoia_or_risk":
      return "risk";
    default:
      return "unclear";
  }
}
