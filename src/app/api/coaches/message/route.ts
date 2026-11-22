import { NextResponse } from "next/server";
import { getCoachProvider } from "../../../../lib/coaches/get-provider";
import {
  buildCoachConversation,
  getAnimationModeForRuntime,
  insertCoachMessage,
  listCoachMessages,
} from "../../../../lib/coaches/messages";
import { CoachPersistenceError } from "../../../../lib/coaches/persistence";
import { getCoachRouteClientContext } from "../../../../lib/coaches/route-auth";
import { getCoachRuntimeConfig } from "../../../../lib/coaches/runtime";
import {
  inferTaskType,
  runAdaptiveCommunicationEngine,
} from "../../../../lib/coaches/adaptive-communication-engine";
import {
  buildSparkyResponseBlueprint,
  buildSparkySystemPrompt,
} from "../../../../lib/coaches/sparky-response-engine";
import {
  buildGoalAlignedModelRequestPayload,
} from "../../../../lib/coaches/sparky-goal-alignment";
import {
  evaluateFastballRuleSelfAudit,
} from "../../../../lib/agentic-optimization-contract";
import {
  flushUnadjudicatedOpenCaseContent,
} from "../../../../lib/membrane-boundary";
import {
  getCoachSessionWithCoach,
  touchCoachSession,
} from "../../../../lib/coaches/session";

type CoachMessageRequest = {
  userId?: unknown;
  sessionId?: unknown;
  text?: unknown;
};

function buildSystemPrompt(args: {
  coachSlug: string;
  personaPrompt: string | null;
  sparkyBlueprint: ReturnType<typeof buildSparkyResponseBlueprint> | null;
  userMessage: string;
}) {
  const routing = runAdaptiveCommunicationEngine({
    userMessage: args.userMessage,
    taskType: inferTaskType(args.userMessage),
    userPreferredCoachId: args.coachSlug,
  });

  const adaptiveModifier = routing.systemModifier;

  if (args.coachSlug === "sparky" && args.sparkyBlueprint) {
    return [
      buildSparkySystemPrompt({
        blueprint: args.sparkyBlueprint,
        personaPrompt: args.personaPrompt,
      }),
      adaptiveModifier,
    ].join("\n\n");
  }

  return [
    "You are an FM Coach inside Felon's Melon. Be calm, direct, grounded, and encouraging. Help the user identify the next controllable step. Do not invent facts. Keep replies short enough to feel like a purposeful text message.",
    args.personaPrompt,
    adaptiveModifier,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function POST(request: Request) {
  try {
    const auth = await getCoachRouteClientContext(request);

    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.errorStatus ?? 401 });
    }

    const body = (await request.json()) as CoachMessageRequest;
    const requestedUserId = typeof body.userId === "string" ? body.userId.trim() : "";
    const userId = auth.authUserId ?? requestedUserId;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (auth.authUserId && requestedUserId && requestedUserId !== auth.authUserId) {
      return NextResponse.json(
        { error: "Message request does not match the authenticated user." },
        { status: 403 },
      );
    }

    if (! userId || !sessionId || !text) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Operation Fastball Boundary 2 Gate A: Warrant-Safe Open-Case Auto-Flush
    const openCaseCheck = flushUnadjudicatedOpenCaseContent(text);
    if (openCaseCheck.flushed) {
      return NextResponse.json(
        {
          ok: false,
          flushed: true,
          error: openCaseCheck.sparkyNotice,
          matchedLabels: openCaseCheck.matchedLabels,
          persistedText: openCaseCheck.persistedText,
        },
        { status: 409 },
      );
    }

    // Operation Fastball Boundary 2 Gate B: Sparky Goal Alignment & Section 9 Fastball Rule
    const goalAlignedPayload = buildGoalAlignedModelRequestPayload({
      targetModel: "sparky",
      userMessage: text,
      userContext: {
        userId,
        threeGoals: [
          "Complete probation & court obligations without violations",
          "Secure stable employment and housing",
          "Maintain recovery and personal stability",
        ],
        threeObstacles: [
          "Active legal/no-contact compliance boundaries",
          "Schedule & transportation friction",
          "Emotional isolation and reentry stress",
        ],
      },
    });

    if (!goalAlignedPayload.allowedToInvokeModel) {
      const fastballAudit = evaluateFastballRuleSelfAudit({
        agentId: "sparky",
        proposedPlayCall: text,
        agentAssumption: "Fulfilling user's immediate request is helpful.",
        verifiedEvidenceOrPrinciple: `Active Context Index triggers: [${goalAlignedPayload.alignmentGate.relevant_context_ids.join(", ")}]`,
        contradictionDetected: true,
        confidence: 0.96,
      });

      return NextResponse.json(
        {
          ok: false,
          pausedByFastballRule: true,
          alignmentGate: goalAlignedPayload.alignmentGate,
          fastballDecision: fastballAudit,
          coachReplyOverride: goalAlignedPayload.alignmentGate.safeInterventionReply,
        },
        { status: 409 },
      );
    }

    const persistenceOptions = {
      requirePersistentStorage: auth.requirePersistentStorage,
    };
    const sessionBundle = await getCoachSessionWithCoach(
      sessionId,
      auth.client,
      persistenceOptions,
    );

    if (!sessionBundle) {
      return NextResponse.json({ error: "Coach session not found" }, { status: 404 });
    }

    if (sessionBundle.session.user_id !== userId) {
      return NextResponse.json({ error: "Session does not belong to user" }, { status: 403 });
    }

    const runtime = await getCoachRuntimeConfig();
    const sparkyBlueprint =
      sessionBundle.coach.slug === "sparky"
        ? buildSparkyResponseBlueprint({
            userMessage: text,
          })
        : null;
    const userMessage = await insertCoachMessage({
      sessionId,
      senderType: "user",
      senderId: userId,
      text,
      animationMode: "none",
      renderSpeedMs: 0,
      metadata: {
        source: "user_input",
        sparky_blueprint: sparkyBlueprint,
      },
    }, auth.client, persistenceOptions);
    await touchCoachSession(sessionId, text, auth.client, persistenceOptions);

    const history = await listCoachMessages(
      sessionId,
      24,
      auth.client,
      persistenceOptions,
    );
    const conversation = buildCoachConversation(history);
    const provider = getCoachProvider();
    const reply = await provider.generateReply({
      systemPrompt: buildSystemPrompt({
        coachSlug: sessionBundle.coach.slug,
        personaPrompt: sessionBundle.coach.persona_prompt,
        sparkyBlueprint,
        userMessage: text,
      }),
      conversation,
      userId,
      sessionId,
      coachSlug: sessionBundle.coach.slug,
      sparkyBlueprint: sparkyBlueprint ?? undefined,
    });
    const coachMessage = await insertCoachMessage({
      sessionId,
      senderType: "coach",
      senderId: sessionBundle.coach.slug,
      text: reply.text,
      animationMode: getAnimationModeForRuntime(runtime),
      renderSpeedMs: runtime.message_word_delay_ms,
      metadata: {
        provider: reply.provider ?? "unknown",
        model: reply.model ?? null,
        used_fallback: reply.usedFallback ?? false,
        usage: reply.usage ?? {},
        sparky_blueprint: sparkyBlueprint,
      },
      shouldAnimate:
        runtime.animations_enabled &&
        runtime.typing_effect_enabled &&
        !runtime.degraded_mode,
    }, auth.client, persistenceOptions);
    await touchCoachSession(sessionId, reply.text, auth.client, persistenceOptions);

    return NextResponse.json({
      ok: true,
      userMessage,
      coachMessage,
      runtime,
      provider: reply.provider,
      model: reply.model,
      usedFallback: reply.usedFallback,
      usage: reply.usage,
    });
  } catch (issue) {
    if (issue instanceof CoachPersistenceError) {
      return NextResponse.json({ error: issue.message }, { status: issue.status });
    }

    return NextResponse.json({ error: "Failed to send coach message" }, { status: 500 });
  }
}
