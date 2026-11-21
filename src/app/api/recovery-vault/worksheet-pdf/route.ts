import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import { getWorksheetById } from "../../../../lib/recovery-vault/catalog";
import {
  buildWorksheetPdfBuffer,
  getWorksheetPdfFilename,
} from "../../../../lib/recovery-vault/worksheet-pdf";

export const runtime = "nodejs";

type WorksheetPdfRequest = {
  worksheetId?: string;
  responses?: Record<string, string>;
  userName?: string;
};

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as WorksheetPdfRequest | null;
  const worksheetId = body?.worksheetId?.trim();
  if (!worksheetId) {
    return NextResponse.json({ ok: false, error: "worksheetId is required." }, { status: 400 });
  }

  const worksheet = getWorksheetById(worksheetId);
  if (!worksheet) {
    return NextResponse.json({ ok: false, error: "Worksheet not found." }, { status: 404 });
  }

  const profileResult = await auth.client
    .from("recovery_vault_profiles")
    .select("display_name")
    .eq("user_id", auth.userId)
    .maybeSingle();

  const pdfBuffer = await buildWorksheetPdfBuffer({
    worksheet,
    responses: body?.responses ?? {},
    userName:
      body?.userName?.trim() ||
      profileResult.data?.display_name ||
      undefined,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${getWorksheetPdfFilename(worksheet)}"`,
      "Content-Length": pdfBuffer.byteLength.toString(),
      "Content-Type": "application/pdf",
    },
  });
}
