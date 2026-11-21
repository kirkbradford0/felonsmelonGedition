import { NextResponse } from "next/server";
import {
  evaluateFMWorkModuleSubmission,
  FM_WORK_MODULES,
  FM_WORK_MOTIVATION_MODES,
  FM_WORK_TRACKS,
  resolveFMWorkLookupPayload,
  type FMWorkLookupPayload,
  type FMWorkModuleId,
  type FMWorkMotivationMode,
  type FMWorkTrackId,
  type FMWorkUrgencyBand,
} from "../../../../lib/modules/fm-work-lifeskills";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const activeModuleId =
    (searchParams.get("moduleId") as FMWorkModuleId | null) ??
    "fm-work-01-relationships";
  const track =
    (searchParams.get("track") as FMWorkTrackId | null) ?? "FM_WORK_STABILITY";
  const urgencyBand =
    (searchParams.get("urgencyBand") as FMWorkUrgencyBand | null) ?? "green";
  const threatDialRaw = Number(searchParams.get("threatDial") ?? "2");
  const threatDial = Number.isFinite(threatDialRaw)
    ? Math.max(0, Math.min(10, threatDialRaw))
    : 2;
  const motivationMode =
    (searchParams.get("motivationMode") as FMWorkMotivationMode | null) ??
    "CONQUER_YESTERDAY";
  const partIndexRaw = Number(searchParams.get("partIndex") ?? "1");
  const partIndex: 1 | 2 | 3 =
    partIndexRaw === 2 ? 2 : partIndexRaw === 3 ? 3 : 1;
  const quarantineFlag = searchParams.get("quarantineFlag") === "true";

  const payload: FMWorkLookupPayload = {
    userId: searchParams.get("userId") ?? "anonymous-operator",
    track,
    urgencyBand,
    threatDial,
    motivationMode,
    activeModuleId,
    partIndex,
    quarantineFlag,
  };

  try {
    const resolution = resolveFMWorkLookupPayload(payload);
    return NextResponse.json({
      ok: true,
      tracks: FM_WORK_TRACKS,
      motivationModes: FM_WORK_MOTIVATION_MODES,
      moduleCount: FM_WORK_MODULES.length,
      resolution,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Invalid FM Work lookup payload",
      },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const evaluation = evaluateFMWorkModuleSubmission({
      userId: String(body.userId ?? "anonymous-operator"),
      moduleId: (body.moduleId ?? "fm-work-01-relationships") as FMWorkModuleId,
      motivationMode: (body.motivationMode ??
        "CONQUER_YESTERDAY") as FMWorkMotivationMode,
      rawReflectionText: String(body.rawReflectionText ?? ""),
      hasExplicitOpenCaseFlag: Boolean(body.hasExplicitOpenCaseFlag),
      shareProofExternally: Boolean(body.shareProofExternally),
      userCopyDeliveredFirst: Boolean(body.userCopyDeliveredFirst),
      artifactConsentId:
        typeof body.artifactConsentId === "string"
          ? body.artifactConsentId
          : null,
      destinationId:
        typeof body.destinationId === "string"
          ? body.destinationId
          : "employer-proof-packet",
    });

    return NextResponse.json({
      ok: true,
      evaluation,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to evaluate FM Work module submission",
      },
      { status: 400 },
    );
  }
}
