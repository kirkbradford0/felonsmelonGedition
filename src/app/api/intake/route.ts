import { NextResponse } from "next/server";
import { getFmCoach } from "../../../lib/fm-coach";
import { getIntakeGenerationMetadata } from "../../../lib/fm-generation-metadata";
import {
  buildIntakePlan,
  canUseLLMIntake,
  getLLMIntakeModel,
} from "../../../lib/fm-intake-llm";
import { buildSparkyInboundSignal } from "../../../lib/fm-sparky";
import { buildUserLoopPlan } from "../../../lib/fm-user-loop";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    answer?: string;
    coachId?: string | null;
    obstacles?: string[];
    focusIndex?: number | null;
  };

  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  const createdAt = new Date().toISOString();
  const coach = getFmCoach(body.coachId);

  if (answer) {
    const llmConfigured = canUseLLMIntake();
    const sparkySignal = buildSparkyInboundSignal(answer);

    try {
      const loopPlan = await buildIntakePlan(answer);
      const source = llmConfigured ? "llm" : "fallback";

      return NextResponse.json({
        success: true,
        coachId: coach.id,
        source,
        sparkySignal,
        generation: getIntakeGenerationMetadata({
          source,
          llmStatus: llmConfigured ? "success" : "unavailable",
          model: llmConfigured ? getLLMIntakeModel() : null,
          generatedAt: createdAt,
        }),
        intake: loopPlan,
        ...loopPlan,
        createdAt,
      });
    } catch (issue) {
      const loopPlan = buildUserLoopPlan(answer);
      const fallbackReason =
        issue instanceof Error && issue.message
          ? issue.message
          : "AI intake request failed, so the deterministic fallback built the plan.";

      return NextResponse.json({
        success: true,
        coachId: coach.id,
        source: "fallback",
        sparkySignal,
        generation: getIntakeGenerationMetadata({
          source: "fallback",
          llmStatus: llmConfigured ? "failed" : "unavailable",
          model: llmConfigured ? getLLMIntakeModel() : null,
          fallbackReason,
          generatedAt: createdAt,
        }),
        intake: loopPlan,
        ...loopPlan,
        createdAt,
      });
    }
  }

  const obstacles = Array.isArray(body.obstacles) ? body.obstacles : [];
  const focusIndex =
    typeof body.focusIndex === "number" && body.focusIndex >= 0
      ? body.focusIndex
      : 0;
  const fallbackFocus = obstacles[focusIndex] ?? "";
  const loopPlan = buildUserLoopPlan(fallbackFocus);
  const sparkySignal = buildSparkyInboundSignal(fallbackFocus);

  return NextResponse.json({
    success: true,
    coachId: coach.id,
    source: "fallback",
    sparkySignal,
    generation: getIntakeGenerationMetadata({
      source: "fallback",
      llmStatus: "unavailable",
      fallbackReason:
        "No direct intake answer was available, so the deterministic intake fallback was used.",
      generatedAt: createdAt,
    }),
    intake: loopPlan,
    ...loopPlan,
    createdAt,
  });
}
