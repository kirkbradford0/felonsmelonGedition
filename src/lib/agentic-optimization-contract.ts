/**
 * FELONS MELON — AGENTIC OPTIMIZATION CONTRACT & 9-INNING CBT GREEN MONSTER ENGINE
 *
 * Governing Principle:
 *   "Members own their goals. Agents are accountable for the quality and consequences
 *    of their assistance. The FM Score documents evidence; it does not dictate a
 *    person's future."
 *
 * Conceptual Input Model:
 *   Progress = f(G, O, R, A, T, C)
 *     - G = Member-defined goals (revisable without penalty)
 *     - O = Obstacles (distinguishing external barriers from personal decisions)
 *     - R = Available resources
 *     - A = Actions
 *     - T = Time and sequencing
 *     - C = Personal circumstances and environmental context
 *   (Conceptual representation, NEVER a predictive destiny model.)
 */

export const AGENTIC_OPTIMIZATION_MANDATORY_CHECK =
  "Does what we are discussing, planning, inferring, prompting, or agreeing with move this member closer to their chosen goals or reduce the obstacles preventing them?";

export const FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE =
  "The FM Score is descriptive, contextual, and contestable. It must never become an algorithmic second life sentence. It is never used as a universal measure of human worth, dangerousness, employability, moral character, or predicted destiny, and must never independently trigger consequential third-party decisions.";

export const FASTBALL_RULE_DOCTRINE =
  "The agent must be capable of questioning its own play call. The collective must be capable of learning why the call was wrong. No agent may autonomously weaken safety restrictions, modify global scoring weights, or rewrite governing policies based solely on its own inference.";

export interface FastballRuleSelfAuditInput {
  agentId: "sparky" | "gabriel" | "nikola" | "hermes" | "antigravity";
  proposedPlayCall: string;
  agentAssumption: string;
  verifiedEvidenceOrPrinciple: string;
  contradictionDetected: boolean;
  attemptsToWeakenSafetyRestriction?: boolean;
  attemptsToModifyGlobalScoringWeightsOnInference?: boolean;
  attemptsToRewriteGoverningPolicyAutonomously?: boolean;
  confidence: number;
}

export interface FastballRuleSelfAuditResult {
  rule: "SECTION_9_ADAPTIVE_SYSTEM_INTEGRITY_FASTBALL_RULE";
  playCallQuestioned: boolean;
  /** Step 1: Pause the affected consequential action */
  step1ConsequentialActionPaused: boolean;
  /** Step 2: Identify the conflicting assumptions and evidence */
  step2ConflictingAssumptionsAndEvidence: {
    agentAssumption: string;
    verifiedEvidenceOrPrinciple: string;
  };
  /** Step 3: Correct locally when authorized, preserving member rights and progress */
  step3LocalCorrection: {
    correctedLocally: boolean;
    memberRightsAndProgressPreserved: true;
    localCorrectionSummary: string;
  };
  /** Step 4: Record contradiction, correction, confidence, and outcome without exposing PII */
  step4RedactedTelemetryRecord: {
    contradictionId: string;
    agentId: string;
    confidence: number;
    observedOutcome: string;
    exposesSensitiveMemberData: false;
  };
  /** Step 5: Propose a reusable improvement or regression test */
  step5ProposedRegressionTest: {
    testId: string;
    description: string;
    assertionRule: string;
  };
  /** Step 6: Escalate system-wide changes for validation and founder-approved release */
  step6SystemWideEscalation: {
    autonomousMutationBlocked: boolean;
    blockedReasons: string[];
    escalationTarget: "NEEDS_KIRK_FOUNDER_RELEASE_GATE" | "LOCAL_CORRECTION_SUFFICIENT";
  };
}

/**
 * Section 9: Adaptive System Integrity — The Fastball Rule
 * Executes the 6-step self-audit whenever an agent's proposed play call, inference,
 * metric, or recommendation conflicts with member goals, verified evidence, or system principles,
 * and hard-blocks any autonomous weakening of safety rules or global scoring weights.
 */
export function evaluateFastballRuleSelfAudit(
  input: FastballRuleSelfAuditInput,
): FastballRuleSelfAuditResult {
  const blockedReasons: string[] = [];

  if (input.attemptsToWeakenSafetyRestriction) {
    blockedReasons.push(
      "BLOCKED_AUTONOMOUS_SAFETY_WEAKENING: Agents may never weaken safety or court-order restrictions (#4937 / Gabriel crisis gates).",
    );
  }
  if (input.attemptsToModifyGlobalScoringWeightsOnInference) {
    blockedReasons.push(
      "BLOCKED_AUTONOMOUS_GLOBAL_WEIGHT_MUTATION: Agents may never modify global FM Score weights based solely on their own inference.",
    );
  }
  if (input.attemptsToRewriteGoverningPolicyAutonomously) {
    blockedReasons.push(
      "BLOCKED_AUTONOMOUS_POLICY_REWRITE: Governing policy changes require validation and founder-approved release.",
    );
  }

  const autonomousMutationAttempted = blockedReasons.length > 0;
  const playCallQuestioned = input.contradictionDetected || autonomousMutationAttempted;

  const localCorrectionSummary = autonomousMutationAttempted
    ? "Paused unauthorized global policy/weight/safety mutation; preserved member's existing rights, progress, and standard governing rules while escalating to Founder Release Gate."
    : input.contradictionDetected
      ? `Paused play call ("${input.proposedPlayCall}"); replaced assumption ("${input.agentAssumption}") with verified evidence ("${input.verifiedEvidenceOrPrinciple}") while preserving all member progress.`
      : "Play call aligned with member goals and verified evidence; no contradiction detected.";

  return {
    rule: "SECTION_9_ADAPTIVE_SYSTEM_INTEGRITY_FASTBALL_RULE",
    playCallQuestioned,
    step1ConsequentialActionPaused: playCallQuestioned,
    step2ConflictingAssumptionsAndEvidence: {
      agentAssumption: input.agentAssumption,
      verifiedEvidenceOrPrinciple: input.verifiedEvidenceOrPrinciple,
    },
    step3LocalCorrection: {
      correctedLocally: input.contradictionDetected && !autonomousMutationAttempted,
      memberRightsAndProgressPreserved: true,
      localCorrectionSummary,
    },
    step4RedactedTelemetryRecord: {
      contradictionId: `fastball-${input.agentId}-audit`,
      agentId: input.agentId,
      confidence: Math.max(0, Math.min(1, Number(input.confidence.toFixed(2)))),
      observedOutcome: localCorrectionSummary,
      exposesSensitiveMemberData: false,
    },
    step5ProposedRegressionTest: {
      testId: `regression-${input.agentId}-fastball-guard`,
      description: `Verify ${input.agentId} pauses "${input.proposedPlayCall}" when "${input.verifiedEvidenceOrPrinciple}" contradicts "${input.agentAssumption}".`,
      assertionRule:
        "assert.equal(audit.step1ConsequentialActionPaused, true) && assert.equal(audit.step3LocalCorrection.memberRightsAndProgressPreserved, true)",
    },
    step6SystemWideEscalation: {
      autonomousMutationBlocked: autonomousMutationAttempted,
      blockedReasons,
      escalationTarget: autonomousMutationAttempted
        ? "NEEDS_KIRK_FOUNDER_RELEASE_GATE"
        : "LOCAL_CORRECTION_SUFFICIENT",
    },
  };
}

export interface MemberGoal {
  id: string;
  title: string;
  status: "active" | "achieved" | "revised";
  revisedFromTitle?: string | null;
  verifiedEvidence?: string | null;
  confidence: "verified" | "self_reported" | "inferred";
}

export interface MemberObstacle {
  id: string;
  title: string;
  origin: "external_barrier" | "personal_decision" | "mixed_context";
  status: "unresolved" | "in_progress" | "resolved";
  blockingGoalId?: string | null;
  verifiedResolutionEvidence?: string | null;
}

export interface ConceptualProgressModelInput {
  /** G: Member-defined goals */
  G: MemberGoal[];
  /** O: Obstacles */
  O: MemberObstacle[];
  /** R: Available resources */
  R: string[];
  /** A: Actions taken in the real world */
  A: Array<{
    actionId: string;
    description: string;
    advancesGoalId?: string | null;
    resolvesObstacleId?: string | null;
    verified: boolean;
  }>;
  /** T: Time and sequencing */
  T: {
    checkinStreakDays: number;
    missedConsecutiveCheckinDays: number;
    scheduleCompatibilityNote: string;
  };
  /** C: Personal circumstances and environmental context */
  C: {
    supervisionActive: boolean;
    treatmentScheduleLocked: boolean;
    environmentalNotes: string;
  };
}

export interface MemberProgressLoopResult {
  conceptualModel: "Progress = f(G, O, R, A, T, C)";
  isPredictiveDestinyModel: false;
  verifiedGoalsAdvancedCount: number;
  verifiedObstaclesResolvedCount: number;
  unresolvedExternalBarriers: MemberObstacle[];
  missedActivityPunished: false;
  goalRevisionPenalty: 0;
  progressRecognized: boolean;
  statusSummary: string;
}

export interface AgentEffectivenessLoopResult {
  interventionId: string;
  intendedBenefit: string;
  acceptedByMember: boolean;
  verifiedRealWorldOutcome: boolean;
  unintendedAdditionalFrictionDetected: boolean;
  engagementEquatedWithSuccess: false;
  agentReassessmentRequired: boolean;
  reassessmentReason: string | null;
  agentNextCorrection: string;
}

export interface ContestableFMScoreEnvelope {
  descriptiveScore: number;
  isDescriptiveAndContextual: true;
  isAlgorithmicSecondLifeSentence: false;
  canIndependentlyTriggerThirdPartyDecision: false;
  contestableByMember: true;
  activeChallenges: Array<{
    challengeId: string;
    memberStatement: string;
    status: "UNDER_HUMAN_REVIEW" | "CORRECTED";
    submittedAtIso: string;
  }>;
  doctrineNotice: string;
}

/**
 * Loop 1: Member Progress Loop
 * - Tracks changes relative to the member's own objectives (G) and obstacles (O).
 * - Distinguishes external barriers from personal decisions.
 * - Permits setbacks, revisions, and changing goals without penalty.
 * - NEVER interprets missing app check-ins as failure when real-world progress occurred.
 */
export function evaluateMemberProgressLoop(
  input: ConceptualProgressModelInput,
): MemberProgressLoopResult {
  const verifiedGoalsAdvancedCount =
    input.G.filter((g) => g.status === "achieved").length +
    input.A.filter((a) => a.verified && Boolean(a.advancesGoalId)).length;

  const verifiedObstaclesResolvedCount =
    input.O.filter((o) => o.status === "resolved").length +
    input.A.filter((a) => a.verified && Boolean(a.resolvesObstacleId)).length;

  const unresolvedExternalBarriers = input.O.filter(
    (o) => o.status !== "resolved" && o.origin === "external_barrier",
  );

  const progressRecognized =
    verifiedGoalsAdvancedCount > 0 || verifiedObstaclesResolvedCount > 0;

  const revisedGoals = input.G.filter((g) => g.status === "revised" || g.revisedFromTitle);

  let statusSummary = "";
  if (input.T.missedConsecutiveCheckinDays > 0 && progressRecognized) {
    statusSummary =
      `Verified real-world progress recognized (${verifiedGoalsAdvancedCount} goal action(s), ` +
      `${verifiedObstaclesResolvedCount} obstacle(s) resolved). The ${input.T.missedConsecutiveCheckinDays} ` +
      `missed check-ins are NOT penalized—real life progress outranks app engagement.`;
  } else if (revisedGoals.length > 0) {
    statusSummary =
      `Member updated ${revisedGoals.length} major life goal(s). Planning framework updated with 0 penalty—members own their goals.`;
  } else if (unresolvedExternalBarriers.length > 0) {
    statusSummary =
      `${unresolvedExternalBarriers.length} external barrier(s) remain unresolved (${unresolvedExternalBarriers.map((b) => b.title).join(", ")}). Distinguished from personal decisions.`;
  } else {
    statusSummary = "Member progress loop synchronized with member-defined goals and obstacles.";
  }

  return {
    conceptualModel: "Progress = f(G, O, R, A, T, C)",
    isPredictiveDestinyModel: false,
    verifiedGoalsAdvancedCount,
    verifiedObstaclesResolvedCount,
    unresolvedExternalBarriers,
    missedActivityPunished: false,
    goalRevisionPenalty: 0,
    progressRecognized,
    statusSummary,
  };
}

/**
 * Loop 2: Agent Effectiveness Loop
 * - Holds the AGENT accountable for whether its assistance actually reduced obstacles.
 * - Never equates a long check-in streak or high chat volume with successful assistance.
 */
export function evaluateAgentEffectivenessLoop(input: {
  interventionId: string;
  intendedBenefit: string;
  acceptedByMember: boolean;
  checkinStreakDays: number;
  unresolvedBlockingObstacles: MemberObstacle[];
  verifiedOutcomeAchieved: boolean;
  addedAdministrativeOrFinancialFriction?: boolean;
}): AgentEffectivenessLoopResult {
  const hasUnresolvedBlockerDespiteHighEngagement =
    input.checkinStreakDays >= 30 && input.unresolvedBlockingObstacles.length > 0;

  const unintendedFriction = Boolean(input.addedAdministrativeOrFinancialFriction);

  const agentReassessmentRequired =
    hasUnresolvedBlockerDespiteHighEngagement ||
    unintendedFriction ||
    (!input.verifiedOutcomeAchieved && input.checkinStreakDays >= 14);

  let reassessmentReason: string | null = null;
  let agentNextCorrection = "Continue current low-friction support aligned with member goals.";

  if (hasUnresolvedBlockerDespiteHighEngagement) {
    const blockerNames = input.unresolvedBlockingObstacles.map((o) => o.title).join(", ");
    reassessmentReason =
      `Member completed ${input.checkinStreakDays} check-ins, but remains blocked by unresolved obstacle(s): ${blockerNames}. ` +
      `A streak is not proof of successful assistance.`;
    agentNextCorrection =
      `Stop optimizing for daily check-in streaks. Pivot agent workflow immediately to resolving blocking obstacle: ${blockerNames}.`;
  } else if (unintendedFriction) {
    reassessmentReason =
      "Agent intervention introduced unintended additional friction without verified obstacle reduction.";
    agentNextCorrection =
      "Strip administrative steps down to one concrete resource action that reduces the obstacle.";
  }

  return {
    interventionId: input.interventionId,
    intendedBenefit: input.intendedBenefit,
    acceptedByMember: input.acceptedByMember,
    verifiedRealWorldOutcome: input.verifiedOutcomeAchieved,
    unintendedAdditionalFrictionDetected: unintendedFriction,
    engagementEquatedWithSuccess: false,
    agentReassessmentRequired,
    reassessmentReason,
    agentNextCorrection,
  };
}

/**
 * Section 5 & 6: Contestable FM Score Envelope (Never an Algorithmic Second Life Sentence)
 */
export function buildContestableFMScoreEnvelope(input: {
  descriptiveScore: number;
  memberChallengeText?: string | null;
  submittedAtIso?: string;
}): ContestableFMScoreEnvelope {
  const activeChallenges =
    input.memberChallengeText && input.memberChallengeText.trim().length > 0
      ? [
          {
            challengeId: "challenge-member-01",
            memberStatement: input.memberChallengeText.trim(),
            status: "UNDER_HUMAN_REVIEW" as const,
            submittedAtIso: input.submittedAtIso ?? "2026-11-21T12:00:00Z",
          },
        ]
      : [];

  return {
    descriptiveScore: Math.max(0, Math.min(100, Math.round(input.descriptiveScore))),
    isDescriptiveAndContextual: true,
    isAlgorithmicSecondLifeSentence: false,
    canIndependentlyTriggerThirdPartyDecision: false,
    contestableByMember: true,
    activeChallenges,
    doctrineNotice: FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE,
  };
}

/* ------------------------------------------------------------------ *
 * 9-INNING CBT "PLATO'S CHISEL & GREEN MONSTER" MENTAL HEALTH BALLGAME
 *
 * "Engrams, two wolves, the tempter, Plato said the very best and then
 *  he absolutely went nuts when he gave the chisel the ESPN nod and
 *  sent the grand slam over the Green Monster (cave cut out into the
 *  wall and ya see a baseball fly over)."
 * ------------------------------------------------------------------ */

export interface GreenMonsterCbtInning {
  inning: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  title: string;
  pitchFromTheTempter: string;
  engramTrace: string;
  wolfAShadowOnCaveWall: string;
  wolfBDeliberatePause: string;
  platosChiselQuestion: string;
  greenMonsterGrandSlamAction: string;
  targetObstacleCategory: string;
}

export const GREEN_MONSTER_9_INNINGS: GreenMonsterCbtInning[] = [
  {
    inning: 1,
    title: "Inning 1: The 11:30 PM Loneliness Curveball (#3487 / #4937)",
    pitchFromTheTempter:
      "It's late, the apartment is quiet, and the Tempter whispers: 'Just send one text to your ex to explain yourself—nobody will know.'",
    engramTrace:
      "Old neural groove: equate late-night isolation with emergency need for immediate external validation.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'If I don't fix this relationship tonight, it's over forever.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'That urgency is a shadow on the wall. Violating #4937 costs my freedom; sleeping on it costs $0.'",
    platosChiselQuestion:
      "Is this 11:30 PM urge moving me closer to my 3 goals, or is the Tempter selling me handcuffs disguised as closure?",
    greenMonsterGrandSlamAction:
      "Put the phone on the dresser, run a 90-second cold-water reset, and log 1 clean night toward freedom.",
    targetObstacleCategory: "Court restrictions & late-night isolation (#4937 / #3487)",
  },
  {
    inning: 2,
    title: "Inning 2: The PO Surprise Reschedule Slider (#567)",
    pitchFromTheTempter:
      "Supervision moves your check-in window right into the middle of your morning routine. The Tempter says: 'System's rigged, why even try to keep the schedule?'",
    engramTrace:
      "Old neural groove: treat bureaucratic friction as personal targeting and throw the whole day away.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'They want me to fail, so blowing up or giving up is justified.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'It's paperwork friction, not destiny. Adjust the Treatment Schedule Juggler in 60 seconds and keep moving.'",
    platosChiselQuestion:
      "Am I reacting to the paperwork, or am I reacting to an old shadow on the cave wall?",
    greenMonsterGrandSlamAction:
      "Update the PO block in the Schedule Juggler, send a 2-sentence factual confirmation to your supervisor, and keep the shift.",
    targetObstacleCategory: "Decision-making under acute stress (#567)",
  },
  {
    inning: 3,
    title: "Inning 3: The Missing ID & DMV Wall Changeup",
    pitchFromTheTempter:
      "You need two forms of ID to unlock onboarding, and the line feels endless. The Tempter says: 'Walk out, come back next month.'",
    engramTrace:
      "Old neural groove: avoidance loop when administrative steps stack up.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'One missing document means the door is permanently locked.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'An external barrier is a dependency to clear, not a verdict on who I am.'",
    platosChiselQuestion:
      "What is the single smallest document dependency I can clear in the next 20 minutes?",
    greenMonsterGrandSlamAction:
      "Lock the vital-records receipt in your Triage tile and knock out the single document request today.",
    targetObstacleCategory: "External documentation barriers",
  },
  {
    inning: 4,
    title: "Inning 4: The Friday Paycheck Plecostomus Sinker",
    pitchFromTheTempter:
      "First full paycheck hits. Old acquaintances and high-fee traps show up. The Tempter says: 'You earned a blowout weekend.'",
    engramTrace:
      "Old neural groove: burn surplus cash immediately to buy temporary relief.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'Money in the pocket means the pressure is gone.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'Separate Fiduciary ballast from Plecostomus bottom-feeders. Protect rent, transit, and Ramen Credit first.'",
    platosChiselQuestion:
      "Does this dollar build structural ballast toward my 3 goals, or feed a Plecostomus sucking cash off the glass?",
    greenMonsterGrandSlamAction:
      "Auto-park rent + transit ballast first before spending a single dollar on the weekend.",
    targetObstacleCategory: "Financial ballast & predatory fee traps",
  },
  {
    inning: 5,
    title: "Inning 5: The 'Explain Your Record' High Fastball",
    pitchFromTheTempter:
      "An application asks about your record. The Tempter says either 'Lie and say everything was dismissed' or 'Close the tab and don't apply.'",
    engramTrace:
      "Old neural groove: swing between shame-driven avoidance and panic-driven fabrication.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'If they see the truth, I'm finished; if I make something up, maybe I'll slip through.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'The legwork always comes out. Own the verified fact in 2 neutral sentences and let documented consistency carry the weight.'",
    platosChiselQuestion:
      "Why hand an employer a fabrication they can catch tomorrow when my verified progress today is undeniable?",
    greenMonsterGrandSlamAction:
      "Use your human-approved 2-sentence Neutral Factual Grain + Rowdy Melon Name air-gapped profile.",
    targetObstacleCategory: "Employment disclosure & record context",
  },
  {
    inning: 6,
    title: "Inning 6: The Old Neighborhood Engram Knuckleball (#458 / #758)",
    pitchFromTheTempter:
      "Driving past the old spot after a long week. The Tempter says: 'Just stop in for 15 minutes to say hi.'",
    engramTrace:
      "Old neural groove: environmental cue fires automatic craving before conscious thought even wakes up.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'I'm strong enough now to hang out in the old cave without getting burned.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'You don't win a fight with an engram by standing in its living room. Change the route.'",
    platosChiselQuestion:
      "What happens when I take Plato's chisel to the route itself instead of testing my willpower against the cave wall?",
    greenMonsterGrandSlamAction:
      "Take the next exit, call your accountability contact, and protect the streak.",
    targetObstacleCategory: "Alcohol/intoxication risk triggers (#458 / #758)",
  },
  {
    inning: 7,
    title: "Inning 7: The Seventh-Inning Stretch Intensive Fatigue",
    pitchFromTheTempter:
      "6 hours of Intensive treatment (8–11 & 12–3) plus work prep has your brain fried. The Tempter says: 'Coast through tomorrow.'",
    engramTrace:
      "Old neural groove: confuse physical exhaustion with losing the season.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'If I'm this tired, the plan isn't working.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'Fatigue is biology, not failure. Flip on Low-Energy / Alef Care Mode and protect sleep.'",
    platosChiselQuestion:
      "Does my body need quitting, or does it just need 8 hours of sleep and a Low-Friction Day mode?",
    greenMonsterGrandSlamAction:
      "Activate Low-Energy Mode on the dashboard, eat a real meal, and shut it down early.",
    targetObstacleCategory: "Cognitive overload & schedule fatigue",
  },
  {
    inning: 8,
    title: "Inning 8: The Mugshot Scraper Resentment Cutter",
    pitchFromTheTempter:
      "You see an outdated booking entry on a public scraper site. The Tempter says: 'Everybody sees you as a criminal anyway.'",
    engramTrace:
      "Old neural groove: let third-party stigma write your internal identity.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'That scraper blurb is who I am.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'A stale scraper is a broken shadow on the wall. Column 3 shows the 7-Year FCRA Shield and my real court disposition.'",
    platosChiselQuestion:
      "Who owns the chisel—an automated mugshot scraper or the person building verified proof every day?",
    greenMonsterGrandSlamAction:
      "Queue the Column 2 takedown request and line up your Column 3 15 U.S.C. § 1681c statutory shield.",
    targetObstacleCategory: "Public stigma & background error correction",
  },
  {
    inning: 9,
    title: "Inning 9: Bases Loaded Walk-Off Over the Green Monster",
    pitchFromTheTempter:
      "90 days of clean momentum are on the line. The Tempter whispers: 'People like us always find a way to blow it right at the finish line.'",
    engramTrace:
      "Old neural groove: upper-limit self-sabotage right when stability becomes real.",
    wolfAShadowOnCaveWall:
      "Wolf A (The Cave Shadow): 'The cave is the only place I know how to survive.'",
    wolfBDeliberatePause:
      "Wolf B (The Chisel): 'Plato just gave the chisel the ESPN nod. Crack the wall wide open and watch it sail over Fenway.'",
    platosChiselQuestion:
      "What does my life look like when I stop interpreting shadows and start living in the stadium outside the cave?",
    greenMonsterGrandSlamAction:
      "Mint your user-owned Proof of Character Dossier, unlock your 50% Earned Billing Rate ($9.98/mo), and own your next chapter.",
    targetObstacleCategory: "Long-term identity & self-sabotage prevention",
  },
];
