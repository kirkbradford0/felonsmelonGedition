import type {
  FMIntakeCategory,
  FMIntakeResult,
  FMIntakeUrgency,
  FMProofOpportunity,
} from "../types/fm-intake";

type CategoryRule = {
  category: FMIntakeCategory;
  keywords: string[];
  blocker: string;
  goal: string;
  proofOpportunity: Omit<FMProofOpportunity, "category">;
};

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: "employment",
    keywords: ["job", "work", "resume", "interview", "employer", "hired", "shift", "promotion"],
    blocker: "Employment pressure is active.",
    goal: "Stabilize work and create a cleaner employment story.",
    proofOpportunity: {
      label: "Work consistency",
      reason: "Work, interviews, or job search activity can become visible evidence.",
      evidenceHint: "Schedule, shift attendance, interview list, resume, supervisor note",
    },
  },
  {
    category: "housing",
    keywords: ["housing", "rent", "landlord", "eviction", "shelter", "lease"],
    blocker: "Housing pressure is active.",
    goal: "Protect housing and organize the strongest explanation fast.",
    proofOpportunity: {
      label: "Housing outreach",
      reason: "Landlord communication and housing follow-through can be documented.",
      evidenceHint: "Payment plan, application, landlord message, support packet",
    },
  },
  {
    category: "legal",
    keywords: ["court", "probation", "parole", "judge", "ticket", "mitigation", "case", "po"],
    blocker: "Legal pressure is active.",
    goal: "Handle legal obligations and prepare a credible explanation.",
    proofOpportunity: {
      label: "Legal compliance proof",
      reason: "Court, probation, or mitigation steps can be turned into a clear record.",
      evidenceHint: "Court date, meeting attendance, payment receipt, packet addendum",
    },
  },
  {
    category: "sobriety",
    keywords: ["sober", "sobriety", "clean", "relapse", "using", "trigger", "meeting", "recovery"],
    blocker: "Sobriety pressure is active.",
    goal: "Protect sobriety and lock support into visible structure.",
    proofOpportunity: {
      label: "Recovery consistency",
      reason: "Meetings, check-ins, and clean follow-through can become proof.",
      evidenceHint: "Meeting log, sponsor contact, treatment attendance, daily check-ins",
    },
  },
  {
    category: "finances",
    keywords: ["money", "pay", "bill", "broke", "debt", "income", "shut off"],
    blocker: "Financial pressure is active.",
    goal: "Reduce immediate money pressure and create one controllable move.",
    proofOpportunity: {
      label: "Financial stabilization effort",
      reason: "Payment steps and income-building moves can be documented.",
      evidenceHint: "Budget note, payment receipt, job application, bill plan",
    },
  },
  {
    category: "family",
    keywords: ["family", "kids", "child", "daughter", "son", "wife", "husband", "partner", "trust"],
    blocker: "Family or relationship pressure is active.",
    goal: "Reduce damage and show steadier follow-through with family responsibilities.",
    proofOpportunity: {
      label: "Family reliability",
      reason: "Showing up consistently for family can become part of the credibility record.",
      evidenceHint: "Visit log, communication plan, support note, schedule follow-through",
    },
  },
  {
    category: "self-control",
    keywords: ["anger", "temper", "self-control", "impulsive", "chaos", "blow up", "fight"],
    blocker: "Self-control pressure is active.",
    goal: "Create a calmer pattern and reduce the next blow-up risk.",
    proofOpportunity: {
      label: "Stability pattern",
      reason: "Calmer routines and avoided blow-ups can be tracked over time.",
      evidenceHint: "Daily routine, check-in log, conflict-free streak, support contact",
    },
  },
  {
    category: "education",
    keywords: ["school", "class", "course", "training", "certificate", "program", "study"],
    blocker: "Education or training pressure is active.",
    goal: "Keep training momentum visible and organized.",
    proofOpportunity: {
      label: "Training progress",
      reason: "Attendance and coursework can become clean proof of forward motion.",
      evidenceHint: "Attendance record, completion certificate, assignment log",
    },
  },
];

function normalizeText(input: string) {
  return input.trim().replace(/\s+/g, " ").slice(0, 1200);
}

function toSentence(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function toTitleCase(value: string) {
  if (!value) {
    return "today's priority";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function includesAny(source: string, needles: string[]) {
  return needles.some((needle) => source.includes(needle));
}

function dedupe<T>(items: T[]) {
  return Array.from(new Set(items));
}

function inferCategories(text: string) {
  const matches = CATEGORY_RULES.filter((rule) => includesAny(text, rule.keywords)).map(
    (rule) => rule.category,
  );

  return matches.length ? dedupe(matches) : (["general"] as FMIntakeCategory[]);
}

function inferUrgency(text: string): FMIntakeUrgency {
  if (
    includesAny(text, [
      "today",
      "tonight",
      "now",
      "asap",
      "by friday",
      "court tomorrow",
      "eviction",
      "relapse",
      "shut off",
      "probation",
    ])
  ) {
    return "high";
  }

  if (includesAny(text, ["this week", "soon", "behind", "pressure", "late", "stressed"])) {
    return "medium";
  }

  return "low";
}

function extractBlockers(text: string, categories: FMIntakeCategory[]) {
  const blockers = CATEGORY_RULES.filter((rule) => categories.includes(rule.category)).map(
    (rule) => rule.blocker,
  );

  if (includesAny(text, ["can't focus", "overwhelmed", "too much", "chaos"])) {
    blockers.push("Too many active pressures are colliding.");
  }

  if (includesAny(text, ["transportation", "ride", "car", "bus"])) {
    blockers.push("Transportation may block follow-through.");
  }

  if (includesAny(text, ["ashamed", "embarrassed", "discouraged", "don't want to explain"])) {
    blockers.push("Shame or discouragement may be slowing action.");
  }

  return dedupe(blockers).slice(0, 4);
}

function extractProofOpportunities(categories: FMIntakeCategory[], text: string) {
  const opportunities = CATEGORY_RULES.filter((rule) => categories.includes(rule.category)).map(
    (rule) => ({
      category: rule.category,
      ...rule.proofOpportunity,
    }),
  );

  if (includesAny(text, ["show", "proof", "verify", "document", "packet"])) {
    opportunities.unshift({
      category: categories[0] ?? "general",
      label: "Immediate proof bundle",
      reason: "The intake already signals a need to show progress to someone else.",
      evidenceHint: "Packet summary, proof sheet, verification code, supporting documents",
    });
  }

  return dedupe(
    opportunities.map((item) => JSON.stringify(item)),
  ).map((item) => JSON.parse(item) as FMProofOpportunity).slice(0, 4);
}

function buildFocus(text: string, categories: FMIntakeCategory[]) {
  const trimmed = normalizeText(text);

  if (!trimmed) {
    return "Today's priority";
  }

  const short = trimmed.slice(0, 120);

  if (categories[0] === "employment") {
    return toTitleCase(short.includes("job") || short.includes("work") ? short : `Work: ${short}`);
  }

  if (categories[0] === "housing") {
    return toTitleCase(short.includes("housing") || short.includes("rent") ? short : `Housing: ${short}`);
  }

  if (categories[0] === "legal") {
    return toTitleCase(short.includes("court") || short.includes("probation") ? short : `Legal: ${short}`);
  }

  return toTitleCase(short);
}

function buildGoals(focus: string, categories: FMIntakeCategory[], urgency: FMIntakeUrgency) {
  const categoryGoals = CATEGORY_RULES.filter((rule) => categories.includes(rule.category)).map(
    (rule) => rule.goal,
  );
  const goals = [...categoryGoals];

  goals.unshift(
    urgency === "high"
      ? `Handle the most urgent part of ${focus.toLowerCase()} first.`
      : `Make ${focus.toLowerCase()} more stable and easier to manage.`,
  );

  goals.push("Turn one real move into visible proof.");

  return dedupe(goals).slice(0, 3);
}

function buildPlan(focus: string, categories: FMIntakeCategory[], urgency: FMIntakeUrgency) {
  const firstAssignment =
    urgency === "high"
      ? `Take the highest-risk step on ${focus.toLowerCase()} in the next 15 minutes.`
      : `Take one direct step on ${focus.toLowerCase()} in the next 15 minutes.`;

  const categoryAction =
    categories[0] === "employment"
      ? "Update, submit, message, or show up for one work-related move today."
      : categories[0] === "housing"
        ? "Make one housing-related call, message, payment step, or document move today."
        : categories[0] === "legal"
          ? "Handle one court, probation, paperwork, or compliance move today."
          : categories[0] === "sobriety"
            ? "Lock one recovery move into the day and make it easy to prove."
            : categories[0] === "finances"
              ? "Make one money-stabilizing move today and write down the result."
              : categories[0] === "family"
                ? "Do one concrete family or relationship follow-through move today."
                : categories[0] === "education"
                  ? "Complete one training or school task that can be tracked."
                  : "Make one move today that reduces chaos and can be documented.";

  const proofAction = "Capture what happened so this does not stay a loose promise.";

  return {
    firstAssignment,
    plan: [firstAssignment, categoryAction, proofAction],
  };
}

export function buildUserLoopPlan(input: string): FMIntakeResult {
  const cleanedInput = normalizeText(input);
  const lowered = cleanedInput.toLowerCase();
  const categories = inferCategories(lowered);
  const urgency = inferUrgency(lowered);
  const focus = buildFocus(cleanedInput, categories);
  const blockers = extractBlockers(lowered, categories);
  const goals = buildGoals(focus, categories, urgency);
  const { firstAssignment, plan } = buildPlan(focus, categories, urgency);
  const proofOpportunities = extractProofOpportunities(categories, lowered);

  const summary = toSentence(
    `${focus} is the clearest priority right now. The intake points to ${categories.join(", ")} pressure and at least one proof opportunity worth capturing early`,
    "This intake needs a cleaner first summary.",
  );

  return {
    rawInput: input,
    cleanedInput,
    focus,
    summary,
    categories,
    urgency,
    blockers,
    goals,
    proofOpportunities,
    coreGoals: goals,
    firstAssignment,
    plan,
    obstacles: blockers.length ? blockers : [cleanedInput || "Current pressure"],
  };
}
