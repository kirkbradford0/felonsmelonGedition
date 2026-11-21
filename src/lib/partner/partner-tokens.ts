import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PartnerDeckSlide } from "./partner-deck-slides";
import { STATE_PARTNER_DECK_SLIDES } from "./partner-deck-slides";
import { INVESTOR_PARTNER_DECK_SLIDES } from "./investor-deck-slides";
import { EMPLOYER_PARTNER_DECK_SLIDES } from "./employer-deck-slides";

export type PartnerDeckType = "state" | "investor" | "employer";

export type PartnerTokenRow = {
  id: string;
  token_hash: string;
  contact_name: string;
  contact_org: string | null;
  deck_type: PartnerDeckType;
  issued_by: string;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
};

const DECK_BY_TYPE: Record<PartnerDeckType, PartnerDeckSlide[]> = {
  state: STATE_PARTNER_DECK_SLIDES,
  investor: INVESTOR_PARTNER_DECK_SLIDES,
  employer: EMPLOYER_PARTNER_DECK_SLIDES,
};

export function hashPartnerToken(token: string) {
  return createHash("sha256").update(token.trim()).digest("hex");
}

export function generatePartnerToken() {
  return randomBytes(24).toString("base64url");
}

export function getDeckSlides(deckType: PartnerDeckType) {
  return DECK_BY_TYPE[deckType] ?? STATE_PARTNER_DECK_SLIDES;
}

export async function resolvePartnerToken(
  client: SupabaseClient,
  rawToken: string,
): Promise<{ ok: true; row: PartnerTokenRow } | { ok: false; error: string }> {
  const tokenHash = hashPartnerToken(rawToken);

  const { data, error } = await client
    .from("partner_access_tokens")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Invalid or expired access link." };
  }

  const row = data as PartnerTokenRow;

  if (row.revoked_at) {
    return { ok: false, error: "This access link has been revoked." };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This access link has expired." };
  }

  return { ok: true, row };
}

export async function logPartnerAccess(
  client: SupabaseClient,
  tokenId: string,
  event: {
    event_type: "open" | "heartbeat" | "slide_view" | "close";
    slide_index?: number;
    seconds_elapsed?: number;
    metadata?: Record<string, unknown>;
  },
) {
  await client.from("partner_access_log").insert({
    token_id: tokenId,
    event_type: event.event_type,
    slide_index: event.slide_index ?? null,
    seconds_elapsed: event.seconds_elapsed ?? null,
    metadata: event.metadata ?? {},
  });
}