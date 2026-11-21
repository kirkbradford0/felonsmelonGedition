import { NextResponse } from "next/server";
import {
  calculatePretrialEconomicPressureIndex,
  runMythosInferencePipeline,
  type MythosPipelineInput,
  type PretrialEconomicPressureInput,
} from "../../../lib/inference/pipeline";

export const runtime = "nodejs";

type InferenceRequestBody = MythosPipelineInput & {
  pretrialPressureInput?: PretrialEconomicPressureInput;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as InferenceRequestBody | null;

  if (!body || typeof body.message !== "string" || !body.message.trim()) {
    return NextResponse.json(
      { ok: false, error: "A non-empty check-in or message is required." },
      { status: 400 },
    );
  }

  const pipelineResult = runMythosInferencePipeline(body);
  const pretrialPressure = body.pretrialPressureInput
    ? calculatePretrialEconomicPressureIndex(body.pretrialPressureInput)
    : null;

  return NextResponse.json({
    ok: true,
    result: pipelineResult,
    pretrialPressure,
  });
}
