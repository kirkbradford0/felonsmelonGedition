import { NextResponse } from "next/server";
import { buildFacilitatorResponse } from "../../../../lib/recovery-vault/facilitator";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import type { FacilitatorStage } from "../../../../lib/recovery-vault/types";

export const runtime = "nodejs";

type FacilitatorRequest = {
  roomId?: string;
  stage?: FacilitatorStage;
  challenge?: string;
  win?: string;
  stress?: number;
};

const STAGES: FacilitatorStage[] = [
  "opening_checkin",
  "guided_discussion",
  "worksheet_integration",
  "weekly_challenge",
  "closing_reflection",
];

function isStage(value: unknown): value is FacilitatorStage {
  return typeof value === "string" && STAGES.includes(value as FacilitatorStage);
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as FacilitatorRequest | null;
  if (!body?.roomId || !isStage(body.stage)) {
    return NextResponse.json({ ok: false, error: "roomId and stage are required." }, { status: 400 });
  }

  const output = buildFacilitatorResponse({
    roomId: body.roomId,
    stage: body.stage,
    challenge: body.challenge,
    win: body.win,
    stress: body.stress,
  });

  await auth.client.from("recovery_vault_reflections").insert({
    user_id: auth.userId,
    source_type: "group",
    source_id: `${body.roomId}:${body.stage}`,
    prompt: `AI facilitator stage - ${body.stage}`,
    response: output.guidance,
    visibility: "private",
  });

  if (output.stage === "worksheet_integration" && output.worksheetRecommendations.length) {
    await Promise.all(
      output.worksheetRecommendations.map((worksheetId) =>
        auth.client.from("recovery_vault_worksheet_events").insert({
          user_id: auth.userId,
          worksheet_id: worksheetId,
          event_type: "assign_from_group",
          payload: { roomId: body.roomId, stage: body.stage },
        }),
      ),
    );
  }

  return NextResponse.json({
    ok: true,
    facilitator: output,
  });
}
