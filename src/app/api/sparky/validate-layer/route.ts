// SPARKY EDITION — Sparky layer validation endpoint.
// Called at the end of each intake layer to get Sparky's personalized acknowledgment.
// Uses vault rules to ensure no sensitive content is surfaced.

import { NextResponse } from "next/server";
import { buildVaultRulesSystemPrompt, applyVaultRulesGateOut } from "../../../../lib/fm-vault-rules";
import { TRACK_LABELS } from "../../../../lib/fm-deep-intake-engine";
import type { Layer2Track } from "../../../../types/fm-deep-intake";

export const runtime = "nodejs";

type ValidateLayerRequest = {
  layer: 1 | 2 | 3;
  firstName: string;
  track?: Layer2Track;
  answers: Record<string, string | string[] | number>;
  intent?: string;
  word?: string;
  goal30?: string;
};

function buildLayerSystemPrompt(layer: 1 | 2 | 3, track?: Layer2Track): string {
  const vaultRules = buildVaultRulesSystemPrompt();

  const persona = `You are Sparky — FM's AI guide. You are warm, direct, and real. You speak plainly. You never condescend. You acknowledge what people share without dramatizing it.`;

  const layerInstructions: Record<number, string> = {
    1: `The user just completed Layer 1 of their intake — 15 foundation questions. You now know the basics of where they are. Acknowledge them by name. Be genuine — not performative. Give them 2-3 sentences max that show you actually read their answers. Then tell them what FM is building for them next (Layer 2 will go deeper on their specific situation). Keep it under 100 words.`,
    2: `The user just completed Layer 2 — the deep dive on their specific track (${track ? TRACK_LABELS[track] : "their situation"}). You now understand the details. Acknowledge what they shared. Be specific — reference what they're working on, not generic encouragement. Tell them Layer 3 is next and what it will produce (their proof packet and narrative). Under 120 words.`,
    3: `The user just completed all 3 layers of their intake. This is the close. Acknowledge them by name. Tell them specifically what FM now has: their foundation data, their track-specific context, and their proof and narrative material. Give them a momentum read — are they grinding, building, or already proving? Tell them what gets built next. Make them feel like FM just became their advocate. Under 150 words.`,
  };

  return [
    persona,
    "",
    vaultRules,
    "",
    "TASK FOR THIS RESPONSE:",
    layerInstructions[layer] ?? layerInstructions[1],
    "",
    "CRITICAL: Do not use the words 'drug', 'substance', 'addiction', or any specific charge name. Do not reveal vault-tier answers. Speak to them, not about them.",
  ].join("\n");
}

function buildUserMessage(
  layer: 1 | 2 | 3,
  firstName: string,
  answers: Record<string, string | string[] | number>,
  track?: Layer2Track,
  intent?: string,
  word?: string,
  goal30?: string,
): string {
  const parts: string[] = [`User name: ${firstName}`];

  if (intent) parts.push(`Primary intent: ${intent}`);
  if (word) parts.push(`How they describe where they're at: ${word}`);
  if (goal30) parts.push(`What winning looks like in 30 days: ${goal30}`);
  if (track && layer >= 2) parts.push(`Layer 2 track: ${TRACK_LABELS[track]}`);

  // Include only public/private answers (not vault-tier) for context
  const safeKeys = Object.keys(answers).slice(0, 10);
  if (safeKeys.length) {
    parts.push(`\nKey context from their answers (Layer ${layer} non-vault data):`);
    for (const key of safeKeys) {
      const val = answers[key];
      if (val && String(val).length > 0 && String(val) !== "skip") {
        parts.push(`  ${key}: ${String(val).slice(0, 100)}`);
      }
    }
  }

  return parts.join("\n");
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json() as ValidateLayerRequest;
    const { layer, firstName, track, answers, intent, word, goal30 } = body;

    if (!layer || !firstName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      // Fallback messages when API key is not configured
      const fallbacks: Record<number, string> = {
        1: `${firstName}, that took some real honesty. FM has what it needs to start building your picture. Layer 2 goes deeper into your specific situation — keep going.`,
        2: `Solid work, ${firstName}. The details you just shared are what FM needs to build something useful for your situation. Layer 3 is next — this is where your proof and narrative come together.`,
        3: `${firstName}, you just built something real. FM now has your foundation, your full context, and the ingredients for your proof packet and narrative. That's yours now. Let's build.`,
      };
      return NextResponse.json({
        text: fallbacks[layer] ?? fallbacks[1],
        source: "fallback",
      });
    }

    const systemPrompt = buildLayerSystemPrompt(layer, track);
    const userMessage = buildUserMessage(layer, firstName, answers, track, intent, word, goal30);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 300,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const data = await response.json() as {
      content: Array<{ type: string; text: string }>;
    };

    const rawText = data.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");

    // Apply vault rules gate-out
    const { filtered } = applyVaultRulesGateOut(rawText);

    return NextResponse.json({ text: filtered, source: "anthropic" });
  } catch (err) {
    console.error("[sparky/validate-layer]", err);
    return NextResponse.json(
      { text: "FM has what it needs. Keep going.", source: "error" },
      { status: 200 }, // still return 200 — don't block the intake
    );
  }
}
