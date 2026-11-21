import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  EXPORT_UNLOCK_COOKIE_NAME,
  normalizePlanCookie,
  PLAN_COOKIE_NAME,
  resolveExportUnlockFromBillingRecord,
  resolvePlanFromBillingRecord,
} from "../../../../lib/fmkb-subscription-server";
import { getAuthenticatedBillingContext } from "../../../../lib/fm-billing-server";
import {
  buildSupportPacketPdfBuffer,
  getSupportPacketPdfFilename,
} from "../../../../lib/support-packet-pdf";
import type { SupportPacketPdfRequest } from "../../../../types/support-packet";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const plan = normalizePlanCookie(cookieStore.get(PLAN_COOKIE_NAME)?.value);
  const exportUnlocked = cookieStore.get(EXPORT_UNLOCK_COOKIE_NAME)?.value === "true";
  let billingPlan = "free";
  let billingExportUnlocked = false;

  try {
    const billingContext = await getAuthenticatedBillingContext(request, {
      includeBillingProfile: true,
    });

    billingPlan = resolvePlanFromBillingRecord(billingContext.billingProfile);
    billingExportUnlocked = resolveExportUnlockFromBillingRecord(
      billingContext.billingProfile,
    );
  } catch {
    billingPlan = "free";
    billingExportUnlocked = false;
  }

  if (plan !== "pro" && billingPlan !== "pro" && !exportUnlocked && !billingExportUnlocked) {
    return NextResponse.json(
      { error: "Full packet PDF export is locked." },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as SupportPacketPdfRequest | null;

  if (!body?.data) {
    return NextResponse.json(
      { error: "Missing support packet data." },
      { status: 400 },
    );
  }

  const pdfBuffer = await buildSupportPacketPdfBuffer(body);
  const filename = getSupportPacketPdfFilename(body.data);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": pdfBuffer.byteLength.toString(),
      "Content-Type": "application/pdf",
    },
  });
}
