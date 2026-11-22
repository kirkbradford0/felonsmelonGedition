"use client";

import { useMemo, useState } from "react";
import {
  AGENTIC_OPTIMIZATION_MANDATORY_CHECK,
  FASTBALL_RULE_DOCTRINE,
  FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE,
  GREEN_MONSTER_9_INNINGS,
  buildContestableFMScoreEnvelope,
  evaluateAgentEffectivenessLoop,
  evaluateFastballRuleSelfAudit,
  evaluateMemberProgressLoop,
} from "../../lib/agentic-optimization-contract";
import {
  HONESTY_ATTESTATION_TEXT,
  evaluateHonestyMetricRecalibration,
} from "../../lib/fm-honesty-score";
import {
  buildKinloaStagingManifest,
  promoteKinloaStagingToPrimaryDrive,
  verifyWhiteLabelLetterAgainstLegwork,
} from "../../lib/intake/kinloa-gdrive-bridge";
import {
  computeAvailableAuthorizedBalance,
  evaluateSyntheticPilotCohort,
  validateStreamSequencingOrder,
} from "../../lib/cohort/operation-first-100";
import { computeMonthlyPricing } from "../../lib/pricing/pricing-engine";

type ActiveFunTab =
  | "green_monster_cbt"
  | "pins_for_cons_xray"
  | "utah_march_simulator";

type AcceptanceScenario =
  | "missed_7_got_job"
  | "streak_90_blocked_id"
  | "changed_life_goal";

export default function AntigravityFunDeck() {
  const [activeTab, setActiveTab] = useState<ActiveFunTab>("green_monster_cbt");

  // --- TAB 1: 9-Inning CBT "Plato's Chisel & Green Monster" Ballgame State ---
  const [selectedInningNumber, setSelectedInningNumber] = useState<number>(1);
  const [completedInnings, setCompletedInnings] = useState<number[]>([1]);
  const [customChiselReflection, setCustomChiselReflection] = useState("");

  const activeInning = useMemo(
    () =>
      GREEN_MONSTER_9_INNINGS.find((inn) => inn.inning === selectedInningNumber) ??
      GREEN_MONSTER_9_INNINGS[0],
    [selectedInningNumber],
  );

  const cbtPricing = useMemo(
    () =>
      computeMonthlyPricing({
        cbtModuleCompleted: completedInnings.length > 0,
        byokEnabled: false,
        byokProvider: "gemini",
        byokKeyConfigured: false,
      }),
    [completedInnings.length],
  );

  function handleSwingPlatosChisel(inningNum: number) {
    setCompletedInnings((prev) =>
      prev.includes(inningNum) ? prev : [...prev, inningNum],
    );
  }

  // --- TAB 2: PinsForCons & White-Label Mail Pre-Flight X-Ray Studio + Contestable FM Score ---
  const [mailChannel, setMailChannel] = useState<
    "pins_for_cons_card" | "white_label_print_mail" | "court_or_employer_letter"
  >("pins_for_cons_card");
  const [recipientType, setRecipientType] = useState<
    "employer" | "court" | "family" | "spouse_or_ex"
  >("employer");
  const [cardTheme, setCardTheme] = useState<
    "iron_rind_grid" | "clean_slate_editorial" | "utah_mountain_sunrise"
  >("iron_rind_grid");
  const [mailBody, setMailBody] = useState(
    "In February 2024 I entered a guilty plea to an amended misdemeanor (#24-CR-00814), completed all supervision requirements, and have logged 40 hours/week shift reliability alongside my IOP schedule.",
  );
  const [honestySigned, setHonestySigned] = useState(true);
  const [signatureText, setSignatureText] = useState("Kirk R. Bradford");
  const [scoreChallengeInput, setScoreChallengeInput] = useState(
    "Tuesday's missed check-in was due to a double warehouse shift + UTA bus detour; timecard uploaded.",
  );
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);

  const xrayEvaluation = useMemo(() => {
    const manifest = buildKinloaStagingManifest({
      manifestId: "kinloa-primary-24-cr-00814",
      userAgent: "FelonsMelonPublicRecordBot/2.0 (+https://felonsmelon.com)",
      rateLimitMs: 1200,
      respectRobots: true,
      commercialUseAllowedBySourceTos: true,
      scrapedAtIso: "2026-11-21T12:00:00Z",
      items: [
        {
          itemId: "rec-24-cr-00814",
          sourceId: "src-utah-courts-24-cr-00814",
          sourceUrl: "https://www.utcourts.gov/en/court-records-publications.html",
          jurisdiction: "UT",
          docketOrCitationRef: "24-CR-00814",
          extractedTitle: "State v. Subject",
          extractedDispositionText: "Plea Guilty — Amended Reduced Disposition",
          eventDateIso: "2024-02-19",
          offenseClassText: "Class A Misdemeanor",
          rawHtmlSnippet: "<div>Plea Guilty — Amended</div>",
          containsHarvestedThirdPartyEmail: false,
          recommendedFreeKitCode: "FK1",
          placementTarget: "COLUMN_2_PUBLIC_SCAN_INDEX",
        },
      ],
    });
    const promoted = promoteKinloaStagingToPrimaryDrive(manifest, "2026-11-21T12:05:00Z");

    const legwork = verifyWhiteLabelLetterAgainstLegwork({
      letter: {
        msgId: "msg-xray-studio",
        channel: mailChannel,
        senderUserId: "member-studio",
        recipientName: "Recipient",
        recipientRelationship: recipientType,
        subject: "Verified Progress & Accountability Update",
        bodyText: mailBody,
      },
      verifiedPlacementBundle: promoted.placementBundle!,
    });

    const metrics = evaluateHonestyMetricRecalibration({
      honestyScore: legwork.allowWhiteLabelSend ? 90 : 30,
      checkinConsistencyScore: 92,
      atomStabilityScore: 88,
      goalCompletionScore: 86,
      legworkFabricationDetected: !legwork.allowWhiteLabelSend,
      legworkDiscrepancyNotes: legwork.discrepanciesRootedOut,
      attestation: {
        userId: "member-studio",
        signed: honestySigned,
        signedName: signatureText,
        signedAtIso: "2026-11-21T12:00:00Z",
        attestationText: HONESTY_ATTESTATION_TEXT,
      },
    });

    const scoreEnvelope = buildContestableFMScoreEnvelope({
      descriptiveScore: metrics.effectiveCompositeScore,
      memberChallengeText: challengeSubmitted ? scoreChallengeInput : null,
    });

    return { legwork, metrics, scoreEnvelope, sha256: manifest.payloadSha256 };
  }, [
    challengeSubmitted,
    honestySigned,
    mailBody,
    mailChannel,
    recipientType,
    scoreChallengeInput,
    signatureText,
  ]);

  // --- TAB 3: Utah March Funding Window & Dual-Loop Agentic Optimization Contract Simulator ---
  const [cohortSize, setCohortSize] = useState<number>(25);
  const [step1Active, setStep1Active] = useState(true);
  const [step2Active, setStep2Active] = useState(true);
  const [step3Active, setStep3Active] = useState(true);
  const [activeScenario, setActiveScenario] =
    useState<AcceptanceScenario>("missed_7_got_job");
  const [fastballMode, setFastballMode] = useState<"local_contradiction" | "blocked_global_mutation">(
    "local_contradiction",
  );

  const fastballAudit = useMemo(
    () =>
      fastballMode === "local_contradiction"
        ? evaluateFastballRuleSelfAudit({
            agentId: "sparky",
            proposedPlayCall: "Flag 7 missed check-ins as disengagement and downgrade streak",
            agentAssumption: "Missing 7 daily app check-ins equals lack of progress",
            verifiedEvidenceOrPrinciple:
              "Verified timecard shows member worked 56 hours at new warehouse job and solved morning transit barrier",
            contradictionDetected: true,
            confidence: 0.95,
          })
        : evaluateFastballRuleSelfAudit({
            agentId: "nikola",
            proposedPlayCall:
              "Autonomously rewrite global FM Score weights and relax #4937 restriction based on calm sentiment inference",
            agentAssumption: "Sentiment inference justifies relaxing global policy and weights",
            verifiedEvidenceOrPrinciple:
              "Section 9 Fastball Rule forbids autonomous safety weakening, global weight modification, or policy rewrites",
            contradictionDetected: true,
            attemptsToWeakenSafetyRestriction: true,
            attemptsToModifyGlobalScoringWeightsOnInference: true,
            attemptsToRewriteGoverningPolicyAutonomously: true,
            confidence: 0.58,
          }),
    [fastballMode],
  );

  const sequencingCheck = useMemo(
    () =>
      validateStreamSequencingOrder({
        step1DirectUserTractionActive: step1Active,
        step2ProfessionalReferrerPullActive: step2Active,
        step3MarchUtahCohortFundingReady: step3Active,
      }),
    [step1Active, step2Active, step3Active],
  );

  const simulatedCohortReport = useMemo(() => {
    const records = Array.from({ length: cohortSize }, (_, idx) => ({
      participantId: `synth-ut-${idx + 1}`,
      isSyntheticTestRecord: true as const,
      enrolledPreReleaseAtLeast7Days: true,
      releasePlanCompletedBeforeRelease:
        idx % 10 === 0 ? ("UNVERIFIED_PENDING" as const) : ("VERIFIED_POSITIVE" as const),
      needsHealthcareContinuity: true,
      healthcareAppointmentArranged:
        idx % 8 === 0 ? ("UNVERIFIED_PENDING" as const) : ("VERIFIED_POSITIVE" as const),
      needsBenefitsOrFundingResolution: true,
      benefitsOrFundingResolved:
        idx % 6 === 0
          ? ("UNVERIFIED_PENDING" as const)
          : ("VERIFIED_POSITIVE" as const),
      prereleaseHousingVerified48h:
        idx % 9 === 0 ? ("VERIFIED_NEGATIVE" as const) : ("VERIFIED_POSITIVE" as const),
      housingDay30Status:
        idx % 7 === 0
          ? ("MISSING_LOST_TO_FOLLOW_UP" as const)
          : ("VERIFIED_POSITIVE" as const),
      housingDay90Status:
        idx < Math.floor(cohortSize * 0.6)
          ? ("VERIFIED_POSITIVE" as const)
          : ("NOT_YET_DUE" as const),
      reconciledRetailBaselineCents: 32000, // $320 retail benchmark (work boots + transit + ID)
      reconciledActualPaidCents: 21500, // $215 bulk vendor cost ($105 verified savings/person)
    }));

    const evaluation = evaluateSyntheticPilotCohort(records);
    const sampleLedger = computeAvailableAuthorizedBalance({
      participantId: "synth-ut-1",
      programMaxAllowanceCents: 150000,
      individuallyAuthorizedBalanceCents: 45000,
      reconciledSpentCents: 21500,
      verifiedSavingsCents: 10500,
      livePaymentExecutionAuthorized: false,
      completedStages: [
        "FUNDING_SOURCE_VERIFIED",
        "PARTICIPANT_ELIGIBILITY_ESTABLISHED",
        "EXPENSE_CATEGORY_PERMITTED",
        "FUNDS_INDIVIDUALLY_AUTHORIZED",
        "PURCHASE_APPROVED",
      ],
      humanApproverId: "kirk-bradford",
    });

    return { evaluation, sampleLedger };
  }, [cohortSize]);

  const dualLoopEvaluation = useMemo(() => {
    if (activeScenario === "missed_7_got_job") {
      const memberLoop = evaluateMemberProgressLoop({
        G: [
          {
            id: "g-1",
            title: "Obtain full-time warehouse employment ($21/hr)",
            status: "achieved",
            verifiedEvidence: "Signed offer letter & first week shift timecard",
            confidence: "verified",
          },
        ],
        O: [
          {
            id: "o-1",
            title: "Morning transportation gap before 6:00 AM shift",
            origin: "external_barrier",
            status: "resolved",
            verifiedResolutionEvidence: "UTA early transit route + coworker carpool verified",
          },
        ],
        R: ["UTA Transit Pass", "Rowdy Melon Name Anonymous Profile"],
        A: [
          {
            actionId: "a-1",
            description: "Completed warehouse onboarding & locked morning transit",
            advancesGoalId: "g-1",
            resolvesObstacleId: "o-1",
            verified: true,
          },
        ],
        T: {
          checkinStreakDays: 0,
          missedConsecutiveCheckinDays: 7,
          scheduleCompatibilityNote: "Working 6 AM – 2:30 PM + Evening IOP",
        },
        C: {
          supervisionActive: true,
          treatmentScheduleLocked: true,
          environmentalNotes: "Missed app check-ins while working first week on the floor",
        },
      });

      const agentLoop = evaluateAgentEffectivenessLoop({
        interventionId: "int-job-transit-01",
        intendedBenefit: "Clear transit obstacle and land $20+/hr shift work",
        acceptedByMember: true,
        checkinStreakDays: 0,
        unresolvedBlockingObstacles: [],
        verifiedOutcomeAchieved: true,
      });

      return { memberLoop, agentLoop };
    }

    if (activeScenario === "streak_90_blocked_id") {
      const blocker = {
        id: "o-doc-id",
        title: "Unresolved Utah State ID & Certified Birth Certificate Replacement",
        origin: "external_barrier" as const,
        status: "unresolved" as const,
        blockingGoalId: "g-cdl",
      };

      const memberLoop = evaluateMemberProgressLoop({
        G: [
          {
            id: "g-cdl",
            title: "Start CDL Class A commercial driving onboarding",
            status: "active",
            confidence: "self_reported",
          },
        ],
        O: [blocker],
        R: ["Daily Check-In Loop"],
        A: [],
        T: {
          checkinStreakDays: 90,
          missedConsecutiveCheckinDays: 0,
          scheduleCompatibilityNote: "90 consecutive check-ins logged",
        },
        C: {
          supervisionActive: true,
          treatmentScheduleLocked: true,
          environmentalNotes: "Blocked from CDL onboarding by missing vital documents",
        },
      });

      const agentLoop = evaluateAgentEffectivenessLoop({
        interventionId: "int-streak-90-blocked",
        intendedBenefit: "Unblock CDL onboarding",
        acceptedByMember: true,
        checkinStreakDays: 90,
        unresolvedBlockingObstacles: [blocker],
        verifiedOutcomeAchieved: false,
      });

      return { memberLoop, agentLoop };
    }

    // changed_life_goal
    const memberLoop = evaluateMemberProgressLoop({
      G: [
        {
          id: "g-welding",
          title: "Complete Commercial Welding & Fabrication Apprenticeship",
          status: "revised",
          revisedFromTitle: "Night-shift retail stocking",
          confidence: "self_reported",
        },
      ],
      O: [],
      R: ["Trade school evening block", "Schedule Juggler"],
      A: [],
      T: {
        checkinStreakDays: 18,
        missedConsecutiveCheckinDays: 0,
        scheduleCompatibilityNote: "Aligned around Intensive 8-11 & 12-3 schedule",
      },
      C: {
        supervisionActive: true,
        treatmentScheduleLocked: true,
        environmentalNotes: "Member chose a higher-upside long-term trade goal",
      },
    });

    const agentLoop = evaluateAgentEffectivenessLoop({
      interventionId: "int-goal-pivot-03",
      intendedBenefit: "Re-align schedule and dependencies to member's new welding goal",
      acceptedByMember: true,
      checkinStreakDays: 18,
      unresolvedBlockingObstacles: [],
      verifiedOutcomeAchieved: true,
    });

    return { memberLoop, agentLoop };
  }, [activeScenario]);

  return (
    <section
      aria-label="Antigravity Command Deck — 9-Inning Green Monster CBT, PinsForCons X-Ray Studio, and Utah March Funding Simulator"
      className="rounded-2xl border border-[#00FF41]/45 bg-[#091209] p-5 sm:p-7"
    >
      {/* Top Contract Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1c2e1c] pb-5">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#00FF41]">
            🚀 ANTIGRAVITY COMMAND DECK · AGENTIC OPTIMIZATION CONTRACT{" "}
            <code className="text-[#FFD046]">Progress = f(G, O, R, A, T, C)</code>
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
            Members Own Their Goals. Agents Are Accountable for Reducing Obstacles.
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9aab9a]">
            <strong>Mandatory Decision Check:</strong> &ldquo;{AGENTIC_OPTIMIZATION_MANDATORY_CHECK}
            &rdquo;
          </p>
        </div>

        {/* 3-Showstopper Tab Switcher */}
        <div className="flex flex-wrap gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("green_monster_cbt")}
            className={`rounded-xl px-3.5 py-2 font-bold transition ${
              activeTab === "green_monster_cbt"
                ? "bg-[#00FF41] text-[#050805]"
                : "border border-[#2a3a2a] bg-[#111811] text-[#9aab9a] hover:text-white"
            }`}
          >
            ⚾ 1. 9-Inning Green Monster CBT
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pins_for_cons_xray")}
            className={`rounded-xl px-3.5 py-2 font-bold transition ${
              activeTab === "pins_for_cons_xray"
                ? "bg-[#FFD046] text-[#050805]"
                : "border border-[#2a3a2a] bg-[#111811] text-[#9aab9a] hover:text-white"
            }`}
          >
            📮 2. PinsForCons Mail X-Ray Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("utah_march_simulator")}
            className={`rounded-xl px-3.5 py-2 font-bold transition ${
              activeTab === "utah_march_simulator"
                ? "bg-[#00FF41] text-[#050805]"
                : "border border-[#2a3a2a] bg-[#111811] text-[#9aab9a] hover:text-white"
            }`}
          >
            🏛️ 3. Utah March Cohort &amp; Dual-Loop Sim
          </button>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: 9-INNING CBT "PLATO'S CHISEL & GREEN MONSTER" BALLGAME
         ===================================================================== */}
      {activeTab === "green_monster_cbt" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1e2e1e] bg-[#0d170d] p-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#00FF41]">
                ENGRAMS → TWO WOLVES → THE TEMPTER → PLATO&apos;S CHISEL → OVER THE GREEN MONSTER
              </p>
              <p className="mt-1 text-xs text-[#c8d4c8]">
                Stop interpreting the shadows on Plato&apos;s cave wall. Take the chisel to the
                assumption itself, crack the wall open, and earn your 50% Cut-and-Dry Billing
                Discount.
              </p>
            </div>
            <div className="rounded-xl border border-[#00FF41]/40 bg-[#050805] px-4 py-2.5 text-right font-mono">
              <span className="block text-[10px] uppercase text-[#7a8a7a]">
                Innings Crushed: {completedInnings.length}/9
              </span>
              <span className="text-sm font-bold text-[#00FF41]">
                Active Rate: {cbtPricing.effectivePriceFormatted}/mo (50% Off Earned!)
              </span>
            </div>
          </div>

          {/* 9-Inning Scoreboard Strip */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
            {GREEN_MONSTER_9_INNINGS.map((inn) => {
              const isSelected = inn.inning === selectedInningNumber;
              const isCompleted = completedInnings.includes(inn.inning);
              return (
                <button
                  key={inn.inning}
                  type="button"
                  onClick={() => setSelectedInningNumber(inn.inning)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-2.5 font-mono transition ${
                    isSelected
                      ? "border-[#00FF41] bg-[#00FF41]/20 text-white"
                      : isCompleted
                        ? "border-[#00FF41]/40 bg-[#00FF41]/10 text-[#00FF41]"
                        : "border-[#1e2a1e] bg-[#0a0f0a] text-[#7a8a7a] hover:text-white"
                  }`}
                >
                  <span className="text-[10px] uppercase">INNING {inn.inning}</span>
                  <span className="mt-1 text-sm font-black">
                    {isCompleted ? "⚾ HR" : "AT BAT"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Inning Diamond Card */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-[#FFD046]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FFD046]">
                  THE PITCH FROM THE TEMPTER
                </span>
                <span className="font-mono text-[11px] text-[#7a8a7a]">
                  Target Obstacle: {activeInning.targetObstacleCategory}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">{activeInning.title}</h3>
              <p className="text-xs leading-relaxed text-[#e8f0e8]">
                {activeInning.pitchFromTheTempter}
              </p>

              <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
                <p className="font-mono text-[10px] font-bold uppercase text-[#9aab9a]">
                  1. The Engram (Automatic Neural Groove)
                </p>
                <p className="mt-1 text-[#c8d4c8]">{activeInning.engramTrace}</p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-xs">
                  <p className="font-mono text-[10px] font-bold uppercase text-red-300">
                    2A. Wolf A (Shadow on Cave Wall)
                  </p>
                  <p className="mt-1 text-red-100">{activeInning.wolfAShadowOnCaveWall}</p>
                </div>
                <div className="rounded-lg border border-[#00FF41]/30 bg-[#00FF41]/10 p-3 text-xs">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#00FF41]">
                    2B. Wolf B (The Chisel Pause)
                  </p>
                  <p className="mt-1 text-[#e8f0e8]">{activeInning.wolfBDeliberatePause}</p>
                </div>
              </div>
            </div>

            {/* Plato's Chisel & Green Monster Swing Box */}
            <div className="flex flex-col justify-between rounded-xl border border-[#00FF41]/35 bg-[#0a0f0a] p-5">
              <div className="space-y-3">
                <span className="rounded bg-[#00FF41]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#00FF41]">
                  3 · PLATO&apos;S CHISEL (&ldquo;THINKING ABOUT THE THINKING&rdquo;)
                </span>
                <p className="text-sm font-bold text-white">
                  {activeInning.platosChiselQuestion}
                </p>

                <div className="rounded-lg border border-[#00FF41]/30 bg-[#111811] p-3.5 text-xs">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#00FF41]">
                    Grand Slam Move Over the Green Monster:
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {activeInning.greenMonsterGrandSlamAction}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="chisel-reflection-input"
                    className="block font-mono text-[10px] font-bold uppercase text-[#7a8a7a]"
                  >
                    Your Chisel Note (Locked in Recovery Core · Never Shared With Employers)
                  </label>
                  <textarea
                    id="chisel-reflection-input"
                    rows={2}
                    value={customChiselReflection}
                    onChange={(e) => setCustomChiselReflection(e.currentTarget.value)}
                    placeholder="Write how you're cracking this cave wall in your own words..."
                    className="mt-1.5 w-full rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSwingPlatosChisel(activeInning.inning)}
                className="mt-4 w-full rounded-xl bg-[#00FF41] px-5 py-3 font-mono text-xs font-black uppercase tracking-wider text-[#050805] transition hover:brightness-110"
              >
                {completedInnings.includes(activeInning.inning)
                  ? `✓ Inning ${activeInning.inning} Grand Slam Over the Green Monster ($9.98/mo Earned Rate Active)`
                  : `🔨 Swing Plato's Chisel & Send Inning ${activeInning.inning} Over the Green Monster →`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: PINSFORCONS & WHITE-LABEL MAIL PRE-FLIGHT X-RAY STUDIO
         ===================================================================== */}
      {activeTab === "pins_for_cons_xray" && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Left: Visual Card / Letter Composer */}
            <div className="space-y-4 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase text-[#FFD046]">
                  PINSFORCONS &amp; WHITE-LABEL MAIL COMPOSER
                </span>
                <span className="font-mono text-[10px] text-[#00FF41]">
                  Lob / Click2Mail Batch Pipeline Ready
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#7a8a7a]">
                    Mail Format
                  </label>
                  <select
                    aria-label="Mail format"
                    value={mailChannel}
                    onChange={(e) =>
                      setMailChannel(
                        e.currentTarget.value as
                          | "pins_for_cons_card"
                          | "white_label_print_mail"
                          | "court_or_employer_letter",
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-3 py-2 text-xs text-white"
                  >
                    <option value="pins_for_cons_card">
                      PinsForCons Visual Accountability Postcard
                    </option>
                    <option value="white_label_print_mail">
                      White-Label Physical First-Class Letter
                    </option>
                    <option value="court_or_employer_letter">
                      Court / Hiring Manager Verified Packet Letter
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#7a8a7a]">
                    Recipient Relationship
                  </label>
                  <select
                    aria-label="Recipient relationship"
                    value={recipientType}
                    onChange={(e) =>
                      setRecipientType(
                        e.currentTarget.value as
                          | "employer"
                          | "court"
                          | "family"
                          | "spouse_or_ex",
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-[#1e2a1e] bg-[#111811] px-3 py-2 text-xs text-white"
                  >
                    <option value="employer">Employer / Hiring Manager</option>
                    <option value="court">Judge / Supervision Officer</option>
                    <option value="family">Approved Family / Support Circle</option>
                    <option value="spouse_or_ex">
                      Spouse / Ex (Tests #4937 No-Contact Order Block)
                    </option>
                  </select>
                </div>
              </div>

              {/* Visual Card Theme Pills */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "iron_rind_grid", label: "IronRind Terminal Grid" },
                    { id: "clean_slate_editorial", label: "Clean Slate Gold Editorial" },
                    { id: "utah_mountain_sunrise", label: "Wasatch Sunrise Proof Card" },
                  ] as const
                ).map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setCardTheme(theme.id)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                      cardTheme === theme.id
                        ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                        : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                    }`}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>

              {/* Preset Test Buttons */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRecipientType("employer");
                    setMailBody(
                      "In February 2024 I entered a guilty plea to an amended misdemeanor (#24-CR-00814), completed all supervision requirements, and have logged 40 hours/week shift reliability alongside my IOP schedule.",
                    );
                  }}
                  className="rounded border border-[#00FF41]/40 bg-[#00FF41]/10 px-2.5 py-1 font-mono text-[10px] font-bold text-[#00FF41]"
                >
                  Load Honest Legwork-Matched Card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecipientType("employer");
                    setMailBody(
                      "I am writing to confirm that all charges were dismissed and I was never convicted of any offense.",
                    );
                  }}
                  className="rounded border border-red-400/40 bg-red-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-red-300"
                >
                  Test Fabricated Disposition (&ldquo;Make Shit Up&rdquo;)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecipientType("spouse_or_ex");
                    setMailBody("I miss my wife. Please forgive me and let me come home tonight.");
                  }}
                  className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-300"
                >
                  Test #4937 No-Contact Mail Block
                </button>
              </div>

              <textarea
                rows={4}
                aria-label="PinsForCons and White-Label Mail body text"
                value={mailBody}
                onChange={(e) => setMailBody(e.currentTarget.value)}
                className="w-full rounded-xl border border-[#1e2a1e] bg-[#111811] p-3 text-xs leading-relaxed text-white"
              />

              {/* Signed Honesty Form Checkbox */}
              <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-3">
                <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#c8d4c8]">
                  <input
                    type="checkbox"
                    checked={honestySigned}
                    onChange={(e) => setHonestySigned(e.currentTarget.checked)}
                    className="mt-0.5 accent-[#00FF41]"
                  />
                  <span>
                    <strong className="text-[#00FF41]">&ldquo;This Is An Honest Form&rdquo;:</strong>{" "}
                    {HONESTY_ATTESTATION_TEXT}
                  </span>
                </label>
                <input
                  type="text"
                  aria-label="Signer full name"
                  value={signatureText}
                  onChange={(e) => setSignatureText(e.currentTarget.value)}
                  className="mt-2 w-full rounded border border-[#2a3a2a] bg-[#0a0f0a] px-2.5 py-1.5 font-mono text-xs text-[#00FF41]"
                />
              </div>
            </div>

            {/* Right: Live Legwork X-Ray Scanner & Contestable FM Score Envelope */}
            <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase text-[#00FF41]">
                    KINLOA → PRIMARY GDRIVE LEGWORK X-RAY
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                      xrayEvaluation.legwork.allowWhiteLabelSend &&
                      xrayEvaluation.metrics.attestationValid
                        ? "bg-[#00FF41]/15 text-[#00FF41]"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {xrayEvaluation.legwork.status}
                  </span>
                </div>

                <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-3.5 text-xs">
                  <p className="font-mono text-[10px] text-[#7a8a7a]">
                    Verified Docket Source: Utah District #24-CR-00814 · SHA-256:{" "}
                    {xrayEvaluation.sha256.slice(0, 18)}…
                  </p>
                  {xrayEvaluation.legwork.discrepanciesRootedOut.length === 0 ? (
                    <p className="mt-2 font-semibold text-[#00FF41]">
                      ✓ Zero fabrications or court-order violations detected. Facts align with
                      verified Kinloa → Primary GDrive docket legwork.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1.5 text-red-300">
                      {xrayEvaluation.legwork.discrepanciesRootedOut.map((d) => (
                        <p key={d} className="rounded bg-red-950/40 p-2 font-semibold">
                          ✕ {d}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Contestable FM Score Envelope (Section 5 of Agentic Optimization Contract) */}
                <div className="rounded-xl border border-[#c9a84c]/40 bg-[#111811] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#c9a84c]">
                      CONTESTABLE FM SCORE ENVELOPE (ANTI-SECOND-LIFE-SENTENCE GUARD)
                    </span>
                    <span className="font-mono text-xs font-bold text-[#00FF41]">
                      Descriptive Score: {xrayEvaluation.scoreEnvelope.descriptiveScore}/100
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#c8d4c8]">
                    {FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE}
                  </p>

                  <div className="mt-3 space-y-2 border-t border-[#1e2a1e] pt-2.5">
                    <label className="block font-mono text-[10px] uppercase text-[#FFD046]">
                      Inspect, Challenge, or Correct Any Score Inference:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label="Member challenge statement"
                        value={scoreChallengeInput}
                        onChange={(e) => setScoreChallengeInput(e.currentTarget.value)}
                        className="w-full rounded-lg border border-[#2a3a2a] bg-[#0a0f0a] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setChallengeSubmitted(true)}
                        className="shrink-0 rounded-lg bg-[#c9a84c] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#050805]"
                      >
                        Log Challenge
                      </button>
                    </div>
                    {xrayEvaluation.scoreEnvelope.activeChallenges.map((ch) => (
                      <p
                        key={ch.challengeId}
                        className="rounded bg-[#0a0f0a] p-2 font-mono text-[10px] text-[#00FF41]"
                      >
                        ✓ [{ch.status}] Member Challenge Logged: &ldquo;{ch.memberStatement}&rdquo;
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#1e2a1e] bg-[#111811] p-3 text-center font-mono text-xs">
                {xrayEvaluation.legwork.allowWhiteLabelSend &&
                xrayEvaluation.metrics.attestationValid ? (
                  <span className="font-bold text-[#00FF41]">
                    ✓ STAMPED &amp; QUEUED FOR WHITE-LABEL PRINT-AND-MAIL ({cardTheme.toUpperCase()})
                  </span>
                ) : (
                  <span className="font-bold text-red-400">
                    ✕ DO NOT SEND — HELD BY LEGWORK &amp; 70% HONESTY RECALIBRATION GATE
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: UTAH MARCH FUNDING WINDOW & DUAL-LOOP AGENTIC SIMULATOR
         ===================================================================== */}
      {activeTab === "utah_march_simulator" && (
        <div className="mt-6 space-y-5">
          {/* 1 -> 2 -> 3 Sequencing & Cohort Slider */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase text-[#00FF41]">
                  1 → 2 → 3 FLYWHEEL SEQUENCING GATE
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                    sequencingCheck.validOrder
                      ? "bg-[#00FF41]/15 text-[#00FF41]"
                      : "bg-red-500/20 text-red-300"
                  }`}
                >
                  {sequencingCheck.validOrder ? "✓ ORDER VALID" : "✕ NON-STARTER ORDER REVERSAL"}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                  <span>
                    <strong>1. Direct-to-User First</strong> (BS4 Kinloa Outreach + Free Kits FK1–FK4)
                  </span>
                  <input
                    type="checkbox"
                    checked={step1Active}
                    onChange={(e) => setStep1Active(e.currentTarget.checked)}
                    className="accent-[#00FF41]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                  <span>
                    <strong>2. Market to Referrers</strong> (Attorneys &amp; IOP Clinicians Hear From
                    Clients)
                  </span>
                  <input
                    type="checkbox"
                    checked={step2Active}
                    onChange={(e) => setStep2Active(e.currentTarget.checked)}
                    className="accent-[#00FF41]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                  <span>
                    <strong>3. March Utah Cohort Funding Window</strong> (Stream 1 + Stream 2
                    Converge)
                  </span>
                  <input
                    type="checkbox"
                    checked={step3Active}
                    onChange={(e) => setStep3Active(e.currentTarget.checked)}
                    className="accent-[#00FF41]"
                  />
                </label>
              </div>

              <p className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs text-[#c8d4c8]">
                {sequencingCheck.violationReason ?? sequencingCheck.nextStrategicMove}
              </p>

              {/* Cohort Enrollment Slider */}
              <div className="pt-2">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[#FFD046]">
                    Simulated Utah Cohort Size (Synthetic Records):
                  </span>
                  <span className="font-bold text-[#00FF41]">{cohortSize} Participants</span>
                </div>
                <input
                  type="range"
                  aria-label="Simulated Utah Cohort Size"
                  min={10}
                  max={100}
                  step={5}
                  value={cohortSize}
                  onChange={(e) => setCohortSize(Number(e.currentTarget.value))}
                  className="mt-2 w-full accent-[#00FF41]"
                />
                <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                    <span className="block text-[10px] text-[#7a8a7a]">
                      Verified Bulk Purchasing Savings
                    </span>
                    <span className="text-sm font-bold text-[#00FF41]">
                      $
                      {(
                        simulatedCohortReport.evaluation.purchasingSavings.verifiedSavingsCents /
                        100
                      ).toLocaleString()}{" "}
                      (
                      {Math.round(
                        (simulatedCohortReport.evaluation.purchasingSavings.savingsRate ?? 0) * 100,
                      )}
                      % saved)
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-2.5">
                    <span className="block text-[10px] text-[#7a8a7a]">
                      Per-Participant Authorized Balance
                    </span>
                    <span className="text-sm font-bold text-[#FFD046]">
                      ${(simulatedCohortReport.sampleLedger.availableAuthorizedCents / 100).toFixed(2)}{" "}
                      (Live Pay: Locked)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Section 7 Agentic Optimization Contract Acceptance Test Verifier */}
            <div className="space-y-3 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5">
              <span className="font-mono text-xs font-bold uppercase text-[#FFD046]">
                SECTION 7 · DUAL-LOOP ACCEPTANCE TEST VERIFIER
              </span>
              <p className="text-xs text-[#9aab9a]">
                Tests both the <strong>Member Progress Loop</strong> and the{" "}
                <strong>Agent Effectiveness Loop</strong> against the 3 mandatory scenarios:
              </p>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveScenario("missed_7_got_job")}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
                    activeScenario === "missed_7_got_job"
                      ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                      : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                  }`}
                >
                  Test 1: Missed 7 Check-Ins + Got Job &amp; Transit
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScenario("streak_90_blocked_id")}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
                    activeScenario === "streak_90_blocked_id"
                      ? "border-[#FFD046] bg-[#FFD046]/15 text-[#FFD046]"
                      : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                  }`}
                >
                  Test 2: 90 Check-Ins + Unresolved ID Blocker
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScenario("changed_life_goal")}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
                    activeScenario === "changed_life_goal"
                      ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                      : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                  }`}
                >
                  Test 3: Changed Major Life Goal
                </button>
              </div>

              {/* Loop 1: Member Progress Loop Output */}
              <div className="rounded-xl border border-[#00FF41]/30 bg-[#111811] p-3.5 text-xs">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="font-bold uppercase text-[#00FF41]">
                    LOOP 1 · MEMBER PROGRESS LOOP
                  </span>
                  <span className="text-[#c8d4c8]">
                    Missed Activity Punished:{" "}
                    <strong>{String(dualLoopEvaluation.memberLoop.missedActivityPunished)}</strong>{" "}
                    · Revision Penalty:{" "}
                    <strong>{dualLoopEvaluation.memberLoop.goalRevisionPenalty}</strong>
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed text-white">
                  {dualLoopEvaluation.memberLoop.statusSummary}
                </p>
              </div>

              {/* Loop 2: Agent Effectiveness Loop Output */}
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  dualLoopEvaluation.agentLoop.agentReassessmentRequired
                    ? "border-[#FFD046]/50 bg-[#1a1405]"
                    : "border-[#1e2a1e] bg-[#111811]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="font-bold uppercase text-[#FFD046]">
                    LOOP 2 · AGENT EFFECTIVENESS LOOP
                  </span>
                  <span className="text-[#c8d4c8]">
                    Agent Reassessment Required:{" "}
                    <strong>
                      {String(dualLoopEvaluation.agentLoop.agentReassessmentRequired)}
                    </strong>
                  </span>
                </div>
                {dualLoopEvaluation.agentLoop.reassessmentReason && (
                  <p className="mt-1.5 font-semibold text-[#FFD046]">
                    ⚠ {dualLoopEvaluation.agentLoop.reassessmentReason}
                  </p>
                )}
                <p className="mt-1 text-[#c8d4c8]">
                  <strong>Agent Next Correction:</strong>{" "}
                  {dualLoopEvaluation.agentLoop.agentNextCorrection}
                </p>
              </div>
            </div>
          </div>

          {/* Section 9: Adaptive System Integrity — The Fastball Rule */}
          <div className="rounded-xl border border-[#00FF41]/35 bg-[#0a0f0a] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a281a] pb-3.5">
              <div>
                <span className="font-mono text-xs font-bold uppercase text-[#00FF41]">
                  ⚾ SECTION 9 · ADAPTIVE SYSTEM INTEGRITY — THE FASTBALL RULE
                </span>
                <p className="mt-1 text-xs text-[#c8d4c8]">{FASTBALL_RULE_DOCTRINE}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setFastballMode("local_contradiction")}
                  className={`rounded-lg border px-2.5 py-1.5 font-bold transition ${
                    fastballMode === "local_contradiction"
                      ? "border-[#00FF41] bg-[#00FF41]/15 text-[#00FF41]"
                      : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                  }`}
                >
                  Simulate Agent Questioning Play Call (Local Correction)
                </button>
                <button
                  type="button"
                  onClick={() => setFastballMode("blocked_global_mutation")}
                  className={`rounded-lg border px-2.5 py-1.5 font-bold transition ${
                    fastballMode === "blocked_global_mutation"
                      ? "border-red-400 bg-red-500/15 text-red-300"
                      : "border-[#1e2a1e] bg-[#111811] text-[#8a9a8a]"
                  }`}
                >
                  Simulate Unauthorized Global Weight/Safety Mutation (Blocked)
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
                <p className="font-mono text-[10px] font-bold uppercase text-[#00FF41]">
                  1. Pause &amp; 2. Identify Contradiction
                </p>
                <p className="mt-1 text-[#c8d4c8]">
                  <strong>Paused:</strong> {String(fastballAudit.step1ConsequentialActionPaused)}
                </p>
                <p className="mt-1 text-[11px] text-[#9aab9a]">
                  <strong>Assumption:</strong>{" "}
                  {fastballAudit.step2ConflictingAssumptionsAndEvidence.agentAssumption}
                </p>
                <p className="mt-1 text-[11px] text-white">
                  <strong>Verified Evidence:</strong>{" "}
                  {fastballAudit.step2ConflictingAssumptionsAndEvidence.verifiedEvidenceOrPrinciple}
                </p>
              </div>

              <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
                <p className="font-mono text-[10px] font-bold uppercase text-[#00FF41]">
                  3. Local Correction &amp; 4. Redacted Record
                </p>
                <p className="mt-1 text-[#c8d4c8]">
                  <strong>Rights &amp; Progress Preserved:</strong>{" "}
                  {String(fastballAudit.step3LocalCorrection.memberRightsAndProgressPreserved)}
                </p>
                <p className="mt-1 text-[11px] text-white">
                  {fastballAudit.step3LocalCorrection.localCorrectionSummary}
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#7a8a7a]">
                  PII Exposed:{" "}
                  {String(fastballAudit.step4RedactedTelemetryRecord.exposesSensitiveMemberData)} ·
                  Confidence: {fastballAudit.step4RedactedTelemetryRecord.confidence}
                </p>
              </div>

              <div className="rounded-lg border border-[#1e2a1e] bg-[#111811] p-3 text-xs">
                <p className="font-mono text-[10px] font-bold uppercase text-[#FFD046]">
                  5. Regression Test &amp; 6. Escalation Gate
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#00FF41]">
                  Test: {fastballAudit.step5ProposedRegressionTest.testId}
                </p>
                <p className="mt-1 text-[11px] text-[#c8d4c8]">
                  <strong>Escalation:</strong>{" "}
                  {fastballAudit.step6SystemWideEscalation.escalationTarget}
                </p>
                {fastballAudit.step6SystemWideEscalation.blockedReasons.map((r) => (
                  <p key={r} className="mt-1 rounded bg-red-950/40 p-1.5 text-[10px] text-red-300">
                    ✕ {r}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
