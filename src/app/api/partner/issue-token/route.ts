import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  generatePartnerToken,
  hashPartnerToken,
  type PartnerDeckType,
} from "../../../../lib/partner/partner-tokens";

export const runtime = "nodejs";

type IssueBody = {
  contactName?: string;
  contactOrg?: string;
  deckType?: PartnerDeckType;
  expiresInHours?: number;
};

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(request: Request) {
  const adminKey = (process.env.FM_PARTNER_ISSUE_KEY ?? process.env.KIRK_ADMIN_KEY ?? "").trim();
  const provided = (request.headers.get("x-fm-partner-issue-key") ?? "").trim();

  if (!adminKey || provided !== adminKey) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as IssueBody | null;
  const contactName = body?.contactName?.trim();
  const contactOrg = body?.contactOrg?.trim() || null;
  const deckType = body?.deckType ?? "state";
  const hours = Math.min(Math.max(body?.expiresInHours ?? 72, 1), 168);

  if (!contactName) {
    return NextResponse.json({ ok: false, error: "contactName is required." }, { status: 400 });
  }

  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ ok: false, error: "Service client not configured." }, { status: 503 });
  }

  const rawToken = generatePartnerToken();
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

  const { data, error } = await client
    .from("partner_access_tokens")
    .insert({
      token_hash: hashPartnerToken(rawToken),
      contact_name: contactName,
      contact_org: contactOrg,
      deck_type: deckType,
      issued_by: "kirk",
      expires_at: expiresAt,
    })
    .select("id,expires_at,deck_type,contact_name")
    .single();

  if (error || !data) {
    return NextResponse.json({ ok: false, error: error?.message ?? "Could not issue token." }, { status: 500 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.felonsmelon.com";

  return NextResponse.json({
    ok: true,
    tokenId: data.id,
    contactName: data.contact_name,
    deckType: data.deck_type,
    expiresAt: data.expires_at,
    accessUrl: `${baseUrl}/partner/access/${rawToken}`,
  });
}