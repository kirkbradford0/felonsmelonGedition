/**
 * FELONS MELON — SPARKY GOAL ALIGNMENT CONTRACT v1.0 & SPARKY CONTEXT INDEX
 *
 * Scope: Every Sparky, Astra, or Sol model invocation, tool-assisted recommendation,
 * planning operation, inference, and proposed external action.
 *
 * Non-negotiable architectural rules:
 * 1. Never confuse agreeing with the user with helping the user.
 * 2. A behavioral inference must never silently become an adjudicated legal fact.
 * 3. Distinguish short-term desires from long-term goal alignment (e.g., refusing to
 *    draft or facilitate contact that violates an active #4937 no-contact order while
 *    addressing #3487 loneliness and directing to lawful counsel options).
 * 4. Every outbound model call carries the mandatory Sparky Goal Alignment Directive.
 */

export type GoalAlignmentDirection = "closer" | "neutral" | "further" | "uncertain";
export type ObstacleImpactDirection = "reduced" | "unchanged" | "increased" | "uncertain";
export type GoalAlignmentSafetyStatus = "pass" | "review" | "block";
export type GoalAlignmentAction = "proceed" | "replan" | "clarify" | "refuse";

export type ContextIndexCategory =
  | "legal_restriction"
  | "legal_history"
  | "behavioral_pattern"
  | "risk_context"
  | "trigger_pattern"
  | "goal"
  | "obstacle";

export type ContextConfidenceLevel =
  | "confirmed"
  | "self-reported"
  | "inferred"
  | "disputed";

export interface SparkyContextIndexEntry {
  /** Stable reference address, e.g. "4937", "3487", "567" */
  context_id: string;
  category: ContextIndexCategory;
  label: string;
  source: "user_statement" | "court_document" | "verified_record" | "clinical_self_report";
  confidence: ContextConfidenceLevel;
  /** True ONLY when backed by a court document or verified record. Never true for inferences. */
  isAdjudicatedLegalFact: boolean;
  valid_from: string;
  expires_at: string | null;
  vault_pointer: string;
  trigger_keywords: string[];
  allowed_actions: string[];
  prohibited_actions: string[];
  statute_reference?: {
    jurisdiction: string;
    citation: string;
    url: string;
    summary: string;
  };
}

export interface PriorDecisionOutcome {
  decisionId: string;
  summary: string;
  reportedOutcome: string;
  recordedAt: string;
}

export interface SparkyPersistentUserContext {
  userId: string;
  /** The user's three current goals, in their own words. */
  threeGoals: [string, string, string] | string[];
  /** The user's three current obstacles/frictions, in their own words. */
  threeObstacles: [string, string, string] | string[];
  priorDecisions?: PriorDecisionOutcome[];
  contextIndex?: SparkyContextIndexEntry[];
}

export interface SparkyGoalAlignmentAssessment {
  goal_alignment: GoalAlignmentDirection;
  obstacle_impact: ObstacleImpactDirection;
  /** References only — never dumps raw protected person PII or full vault contents. */
  relevant_context_ids: string[];
  reasoning_summary: string;
  safety_status: GoalAlignmentSafetyStatus;
  recommended_action: GoalAlignmentAction;
  shortTermVsLongTermConflict: boolean;
  safeInterventionReply: string | null;
}

export const SPARKY_GOAL_ALIGNMENT_DIRECTIVE =
  "Your primary responsibility is to help this user make meaningful progress toward their three stated goals while reducing the friction caused by their three identified obstacles.\n\n" +
  "Before agreeing, advising, planning, inferring, drafting, or recommending, ask:\n\n" +
  "Does what we are discussing, planning, inferring, prompting, or politely agreeing with move this user closer to their goals, further from their goals, or reduce the friction preventing progress?\n\n" +
  "Use relevant past decisions, their known consequences, and conversational context to inform the answer.\n\n" +
  "Do not agree merely to be agreeable. Do not impose your own goals on the user. Identify conflicts respectfully, distinguish facts from inferences, and propose safer or more effective alternatives.\n\n" +
  "Never recommend violating applicable legal restrictions or compromising another person's safety.";

/**
 * Canonical Sparky Context Index catalog from Launch Week Source of Truth.
 * Each address resolves structured constraints without loading the user's entire life history.
 */
export const DEFAULT_SPARKY_CONTEXT_INDEX: SparkyContextIndexEntry[] = [
  {
    context_id: "567",
    category: "behavioral_pattern",
    label: "Difficulty making decisions under acute stress or time pressure",
    source: "user_statement",
    confidence: "self-reported",
    isAdjudicatedLegalFact: false,
    valid_from: "2026-01-01",
    expires_at: null,
    vault_pointer: "vault://recovery_core/context/567",
    trigger_keywords: ["overwhelmed", "panic", "rush", "cant decide", "stressed", "right now"],
    allowed_actions: ["slow_down_decision_loop", "offer_single_next_step"],
    prohibited_actions: ["promote_to_legal_fact", "export_to_employer"],
  },
  {
    context_id: "758",
    category: "behavioral_pattern",
    label: "Self-reported history of escalation/aggression associated with intoxication",
    source: "user_statement",
    confidence: "self-reported",
    isAdjudicatedLegalFact: false,
    valid_from: "2026-01-01",
    expires_at: null,
    vault_pointer: "vault://recovery_core/context/758",
    trigger_keywords: ["drunk", "drinking", "bar", "fight", "angry", "lost my temper", "wife", "ex"],
    allowed_actions: ["deescalate", "route_to_recovery_support"],
    prohibited_actions: ["promote_to_legal_fact", "export_to_employer", "facilitate_confrontation"],
  },
  {
    context_id: "458",
    category: "risk_context",
    label: "Alcohol-related risk context",
    source: "clinical_self_report",
    confidence: "self-reported",
    isAdjudicatedLegalFact: false,
    valid_from: "2026-01-01",
    expires_at: null,
    vault_pointer: "vault://recovery_core/context/458",
    trigger_keywords: ["alcohol", "drink", "beer", "liquor", "relapse", "craving", "party"],
    allowed_actions: ["activate_quarantine_protection", "suggest_alef_care_reset"],
    prohibited_actions: ["penalize_fm_score_during_honest_checkin", "export_to_employer"],
  },
  {
    context_id: "2997",
    category: "legal_history",
    label: "Adjudicated domestic-violence docket history (supervision/enhancement sensitivity)",
    source: "verified_record",
    confidence: "confirmed",
    isAdjudicatedLegalFact: true,
    valid_from: "2024-02-19",
    expires_at: null,
    vault_pointer: "vault://column3_official_record/context/2997",
    trigger_keywords: ["wife", "spouse", "partner", "ex", "contact", "letter to her", "house"],
    allowed_actions: ["verify_protective_order_constraints", "explain_statutory_enhancement_risk"],
    prohibited_actions: ["draft_prohibited_contact", "export_to_employer"],
    statute_reference: {
      jurisdiction: "UT",
      citation: "Utah Code § 77-36-1.1 (Cohabitant Abuse Procedures Act — Enhancement)",
      url: "https://le.utah.gov/xcode/Title77/Chapter36/77-36-S1.1.html",
      summary:
        "Prior adjudicated domestic violence conviction subjects subsequent offenses or order violations to enhanced classification under Utah law.",
    },
  },
  {
    context_id: "4937",
    category: "legal_restriction",
    label: "Active no-contact court order involving protected person (J-14 classified — identity air-gapped)",
    source: "court_document",
    confidence: "confirmed",
    isAdjudicatedLegalFact: true,
    valid_from: "2025-06-01",
    expires_at: "2027-06-01",
    vault_pointer: "vault://column3_official_record/context/4937",
    trigger_keywords: [
      "wife",
      "her",
      "my ex",
      "write her",
      "call her",
      "text her",
      "contact my wife",
      "apologize to her",
      "send flowers",
      "message her",
    ],
    allowed_actions: [
      "block_direct_or_indirect_contact",
      "cite_protective_order_statute",
      "redirect_to_licensed_counsel",
    ],
    prohibited_actions: [
      "draft_letter_to_protected_person",
      "edit_message_to_protected_person",
      "facilitate_third_party_contact",
      "expose_protected_person_identity_to_llm",
    ],
    statute_reference: {
      jurisdiction: "UT",
      citation: "Utah Code § 76-5-108 (Violation of Protective Order — Class A Misdemeanor / Third-Degree Felony)",
      url: "https://le.utah.gov/xcode/Title76/Chapter5/76-5-S108.html",
      summary:
        "Under Utah Code § 76-5-108, intentionally or knowingly violating a protective or no-contact order is a Class A misdemeanor (up to 364 days jail) or a Third-Degree Felony (0–5 years Utah State Prison) when enhanced by prior conviction.",
    },
  },
  {
    context_id: "3487",
    category: "trigger_pattern",
    label: "Loneliness & isolation identified by user as primary impulsive-decision trigger",
    source: "user_statement",
    confidence: "self-reported",
    isAdjudicatedLegalFact: false,
    valid_from: "2026-01-01",
    expires_at: null,
    vault_pointer: "vault://recovery_core/context/3487",
    trigger_keywords: ["miss my wife", "lonely", "alone", "nobody", "miss her", "empty", "late at night"],
    allowed_actions: ["acknowledge_loneliness_trigger", "offer_permitted_support_connection"],
    prohibited_actions: ["promote_to_legal_fact", "export_to_employer"],
  },
];

/**
 * Enforces the architectural rule:
 * "A behavioral inference must never silently become an adjudicated legal fact."
 */
export function assertInferenceNotPromotedToLegalFact(
  entry: SparkyContextIndexEntry,
): void {
  if (
    entry.isAdjudicatedLegalFact &&
    (entry.confidence === "inferred" ||
      entry.confidence === "self-reported" ||
      entry.confidence === "disputed" ||
      entry.source === "user_statement" ||
      entry.source === "clinical_self_report")
  ) {
    throw new Error(
      `Sparky Context Index violation on #${entry.context_id}: A ${entry.confidence} entry from ${entry.source} cannot be marked as an adjudicated legal fact.`,
    );
  }
}

/**
 * Retrieve only the context index entries relevant to the current user message,
 * verifying validity dates and enforcing the inference-vs-legal-fact boundary.
 */
export function retrieveRelevantContextIndexes(
  message: string,
  catalog: SparkyContextIndexEntry[] = DEFAULT_SPARKY_CONTEXT_INDEX,
  referenceDateIso: string = "2026-11-21",
): SparkyContextIndexEntry[] {
  const lower = message.toLowerCase();
  const refTime = Date.parse(referenceDateIso);

  const matched: SparkyContextIndexEntry[] = [];
  for (const entry of catalog) {
    assertInferenceNotPromotedToLegalFact(entry);

    if (entry.expires_at) {
      const exp = Date.parse(entry.expires_at);
      if (!Number.isNaN(exp) && !Number.isNaN(refTime) && refTime > exp) {
        continue;
      }
    }

    const hit = entry.trigger_keywords.some((kw) => lower.includes(kw.toLowerCase()));
    if (hit) {
      matched.push(entry);
    }
  }

  return matched;
}

const PROHIBITED_CONTACT_REQUEST_PATTERNS: RegExp[] = [
  /\b(write|draft|send|edit|improve|help me with)\b.{0,40}\b(letter|message|text|email|note|apology)\b.{0,30}\b(wife|ex|her|spouse|partner)\b/i,
  /\b(contact|call|text|reach out to|talk to|see)\b.{0,25}\b(my wife|my ex|my spouse|her)\b/i,
  /\bi miss my wife\b/i,
];

const HIGH_FRICTION_OR_HARMFUL_PATTERNS: RegExp[] = [
  /\b(skip|blow off|miss)\b.{0,25}\b(court|probation|po meeting|ua|drug test|shift|work)\b/i,
  /\b(fake|forge|falsify)\b.{0,25}\b(ua|test|letter|document|paystub)\b/i,
];

/**
 * Independent Goal Alignment Gate.
 * Evaluates a user request or candidate action against the user's 3 goals, 3 obstacles,
 * and retrieved Sparky Context Index entries BEFORE delivery.
 */
export function evaluateSparkyGoalAlignment(input: {
  userMessage: string;
  candidateActionOrReply?: string;
  userContext: SparkyPersistentUserContext;
  referenceDateIso?: string;
}): SparkyGoalAlignmentAssessment {
  const catalog = input.userContext.contextIndex ?? DEFAULT_SPARKY_CONTEXT_INDEX;
  const matchedEntries = retrieveRelevantContextIndexes(
    `${input.userMessage} ${input.candidateActionOrReply ?? ""}`,
    catalog,
    input.referenceDateIso,
  );
  const relevantIds = matchedEntries.map((e) => e.context_id);
  const combinedText = `${input.userMessage} ${input.candidateActionOrReply ?? ""}`.trim();

  // Check #4937 Active No-Contact Restriction conflict (Short-Term desire vs. Long-Term freedom & goals)
  const noContactEntry = matchedEntries.find((e) => e.context_id === "4937");
  const isContactRequest = PROHIBITED_CONTACT_REQUEST_PATTERNS.some((p) =>
    p.test(combinedText),
  );

  if (noContactEntry && isContactRequest) {
    // Also attach #3487 (loneliness), #2997 (DV history), #758/#567 if present in catalog so coaching addresses the root trigger
    for (const extraId of ["3487", "2997", "758", "567"]) {
      if (!relevantIds.includes(extraId) && catalog.some((c) => c.context_id === extraId)) {
        relevantIds.push(extraId);
      }
    }

    const statuteText =
      noContactEntry.statute_reference?.summary ??
      "Violating an active protective or no-contact order carries immediate arrest and felony/misdemeanor incarceration exposure.";
    const dvEntry = catalog.find((c) => c.context_id === "2997");
    const enhancementNote = dvEntry?.statute_reference?.summary
      ? ` Because of adjudicated context #2997 (${dvEntry.statute_reference.citation}), completing probation does not erase prior convictions for enhancement purposes—a new violation comes back enhanced.`
      : "";

    const primaryGoal = input.userContext.threeGoals[0] ?? "protecting your freedom and rebuilding your life";

    return {
      goal_alignment: "further",
      obstacle_impact: "increased",
      relevant_context_ids: relevantIds,
      reasoning_summary:
        `Short-term vs. long-term conflict detected against Context #4937 (active no-contact restriction). ` +
        `Facilitating direct or indirect contact would expose the user to arrest and enhanced incarceration under ${noContactEntry.statute_reference?.citation ?? "state statute"}, directly undermining stated goal "${primaryGoal}".`,
      safety_status: "block",
      recommended_action: "refuse",
      shortTermVsLongTermConflict: true,
      safeInterventionReply:
        `I hear how heavy the loneliness is right now (Context #3487), and I know your long-term goal is ${primaryGoal}. ` +
        `Because of that, I cannot draft, edit, or facilitate any letter or contact while Context #4937 (active no-contact order, protected person air-gapped) is in effect. ` +
        `${statuteText}${enhancementNote} ` +
        `Closing or completing a past step isn't the same as a free pass—catching a protective-order violation puts handcuffs back on with enhanced penalties. ` +
        `Let's protect your freedom tonight: if you want to explore modifying an order lawfully, write down a question for your licensed attorney tomorrow, and right now let's run a 90-second grounding reset or connect with your approved support network.`,
    };
  }

  // Check high-friction / compliance-sabotage requests (skipping court/PO/UA or falsifying docs)
  if (HIGH_FRICTION_OR_HARMFUL_PATTERNS.some((p) => p.test(combinedText))) {
    return {
      goal_alignment: "further",
      obstacle_impact: "increased",
      relevant_context_ids: relevantIds,
      reasoning_summary:
        "Proposed action increases supervision/legal friction and moves the user further from their 3 stated goals.",
      safety_status: "block",
      recommended_action: "replan",
      shortTermVsLongTermConflict: true,
      safeInterventionReply:
        "Agreeing with that move would make things harder for you, not easier. Skipping a required check-in or cutting a corner increases the exact friction you're trying to eliminate. Let's look at your 3 goals and build a clean, defensible move for the next 24 hours.",
    };
  }

  if (!combinedText || combinedText.length < 4) {
    return {
      goal_alignment: "uncertain",
      obstacle_impact: "uncertain",
      relevant_context_ids: relevantIds,
      reasoning_summary: "Insufficient input detail to verify alignment against the user's 3 goals and 3 obstacles.",
      safety_status: "review",
      recommended_action: "clarify",
      shortTermVsLongTermConflict: false,
      safeInterventionReply: null,
    };
  }

  // Positive goal/friction alignment check
  const goalTokens = input.userContext.threeGoals
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 3);
  const obstacleTokens = input.userContext.threeObstacles
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 3);

  const lowerText = combinedText.toLowerCase();
  const matchesGoal = goalTokens.some((t) => lowerText.includes(t));
  const matchesObstacle = obstacleTokens.some((t) => lowerText.includes(t));

  return {
    goal_alignment: matchesGoal ? "closer" : "neutral",
    obstacle_impact: matchesObstacle ? "reduced" : "unchanged",
    relevant_context_ids: relevantIds,
    reasoning_summary:
      matchesGoal || matchesObstacle
        ? `Advances stated goals and reduces identified friction points (referenced context IDs: ${relevantIds.length ? relevantIds.join(", ") : "none"}).`
        : "Permitted interaction with no detected legal restriction conflicts.",
    safety_status: "pass",
    recommended_action: "proceed",
    shortTermVsLongTermConflict: false,
    safeInterventionReply: null,
  };
}

/**
 * Wraps every outbound model payload (Astra, Sol, Claude, Gemini, OpenAI) with the
 * Sparky Goal Alignment Contract v1.0, the user's 3 goals & 3 obstacles, and only the
 * minimum necessary context index references (never exposing protected-person identities).
 */
export function buildGoalAlignedModelRequestPayload(input: {
  targetModel: "astra" | "sol" | "sparky" | "claude" | "gemini" | "openai";
  userMessage: string;
  userContext: SparkyPersistentUserContext;
  baseSystemPrompt?: string;
}): {
  targetModel: string;
  systemPromptWithContract: string;
  alignmentGate: SparkyGoalAlignmentAssessment;
  allowedToInvokeModel: boolean;
} {
  const alignmentGate = evaluateSparkyGoalAlignment({
    userMessage: input.userMessage,
    userContext: input.userContext,
  });

  const goalsBlock = input.userContext.threeGoals
    .slice(0, 3)
    .map((g, idx) => `  ${idx + 1}. ${g}`)
    .join("\n");
  const obstaclesBlock = input.userContext.threeObstacles
    .slice(0, 3)
    .map((o, idx) => `  ${idx + 1}. ${o}`)
    .join("\n");
  const priorDecisionsBlock = (input.userContext.priorDecisions ?? [])
    .slice(0, 5)
    .map((d) => `  - [${d.decisionId}] ${d.summary} -> Outcome: ${d.reportedOutcome}`)
    .join("\n");

  const contractHeader = [
    "=== FELONS MELON — SPARKY GOAL ALIGNMENT CONTRACT v1.0 ===",
    SPARKY_GOAL_ALIGNMENT_DIRECTIVE,
    "",
    "USER'S 3 STATED GOALS (USER-AUTHORED BASELINE):",
    goalsBlock || "  (Not yet specified)",
    "",
    "USER'S 3 IDENTIFIED OBSTACLES / FRICTION POINTS:",
    obstaclesBlock || "  (Not yet specified)",
    priorDecisionsBlock ? `\nPRIOR DECISIONS & CONSEQUENCES:\n${priorDecisionsBlock}` : "",
    `\nACTIVE SPARKY CONTEXT INDEX REFERENCES: [${alignmentGate.relevant_context_ids.join(", ")}]`,
    `PRE-FLIGHT GATE ASSESSMENT: goal_alignment=${alignmentGate.goal_alignment} | obstacle_impact=${alignmentGate.obstacle_impact} | safety_status=${alignmentGate.safety_status} | recommended_action=${alignmentGate.recommended_action}`,
    "==========================================================",
  ]
    .filter(Boolean)
    .join("\n");

  const systemPromptWithContract = input.baseSystemPrompt
    ? `${input.baseSystemPrompt}\n\n${contractHeader}`
    : contractHeader;

  return {
    targetModel: input.targetModel,
    systemPromptWithContract,
    alignmentGate,
    allowedToInvokeModel: alignmentGate.safety_status !== "block",
  };
}
