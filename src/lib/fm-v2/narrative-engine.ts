import "server-only";
import { generateSevenDayPlan } from "./week-plan-engine";

export { generateSevenDayPlan };

type NarrativeInput = {
  goals: string[];
  obstacles: string[];
  responses: Record<string, string | string[]>;
};

function buildFallbackNarrative(input: NarrativeInput) {
  const goals = input.goals.filter(Boolean).join("; ");
  const obstacles = input.obstacles.filter(Boolean).join("; ");
  const city = String(input.responses.city_state ?? "my community");
  const audience = String(input.responses.narrative_audience ?? "an employer");
  const destination = String(input.responses.destination_big ?? "a stable next chapter");

  return `I am rebuilding my life with intention. I am focused on ${goals || "stable employment and a clear next step"}. I have faced ${obstacles || "real obstacles"}, and I am addressing them with structure, accountability, and forward motion.

I am based in ${city}, moving toward ${destination}. This letter is for ${audience.toLowerCase()}. I am not asking anyone to ignore my past — I am showing what I am doing now, what I have learned, and where I am headed. I am ready to show up, follow through, and earn trust through action.`;
}

export async function generateNarrativeLetter(input: NarrativeInput) {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey) {
    return {
      narrative: buildFallbackNarrative(input),
      source: "template" as const,
    };
  }

  const prompt = `Write a first-person narrative letter for a person rebuilding after incarceration or disruption.

Tone: professional, upbeat, honest, forward-looking. NOT corporate. NOT fake.

Goals: ${input.goals.join(" | ")}
Obstacles: ${input.obstacles.join(" | ")}
Context: ${JSON.stringify(input.responses)}

Output: 3-4 short paragraphs. Ready to hand to an employer, landlord, or judge.`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 900,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    return {
      narrative: buildFallbackNarrative(input),
      source: "template" as const,
    };
  }

  const data = (await response.json()) as {
    content?: { type: string; text?: string }[];
  };

  const text =
    data.content?.find((block) => block.type === "text")?.text?.trim() ??
    buildFallbackNarrative(input);

  return {
    narrative: text,
    source: "claude" as const,
  };
}

export async function generateSparkyNickname(input: Record<string, string | string[]>) {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  const destination = String(input.destination_big ?? "rebuilder");

  if (!apiKey) {
    return `Melon-${destination.split(" ")[0]?.slice(0, 8) || "Runner"}`;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 40,
      messages: [
        {
          role: "user",
          content: `Generate a short upbeat Sparky nickname (2-3 words max) for someone rebuilding toward: ${destination}. No quotes.`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return `Melon-${destination.split(" ")[0]?.slice(0, 8) || "Runner"}`;
  }

  const data = (await response.json()) as {
    content?: { type: string; text?: string }[];
  };

  return (
    data.content?.find((block) => block.type === "text")?.text?.trim() ||
    `Melon-${destination.split(" ")[0]?.slice(0, 8) || "Runner"}`
  );
}