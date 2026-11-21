// SPARKY EDITION - Real Anthropic Claude coach provider.
// Replaces the hardcoded stub in openai-provider.ts without touching that file.
// get-provider.ts is updated to prefer Claude when ANTHROPIC_API_KEY is set.
import type { CoachLLMInput, CoachLLMOutput, CoachProvider } from "./provider";

export class AnthropicCoachProvider implements CoachProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model = "claude-haiku-4-5-20251001") {
    this.apiKey = apiKey;
    this.model = model;
    // SPARKY EDITION - Using Haiku for coaches: fast, cheap, good enough for back-and-forth.
    // Upgrade to claude-sonnet-4-5 if response quality needs to be higher.
  }

  async generateReply(input: CoachLLMInput): Promise<CoachLLMOutput> {
    const userMessages = input.conversation.filter((m) => m.role !== "system");

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 512,
        system: input.systemPrompt,
        messages: userMessages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content,
        })),
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Anthropic coach API error ${response.status}: ${err}`);
    }

    const data = await response.json() as {
      content: { type: string; text: string }[];
      usage: { input_tokens: number; output_tokens: number };
    };

    const text = data.content.find((b) => b.type === "text")?.text ?? "I'm here. What's the next controllable step?";

    return {
      text,
      usage: {
        input_tokens: data.usage?.input_tokens,
        output_tokens: data.usage?.output_tokens,
        total_tokens: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
      },
    };
  }
}

export class GenericAICoachProvider implements CoachProvider {
  private readonly apiKey: string;
  private readonly endpoint: string;
  private readonly model: string;

  constructor(apiKey: string, endpoint: string, model = "gpt-4o-mini") {
    this.apiKey = apiKey;
    this.endpoint = endpoint.replace(/\/$/, "");
    this.model = model;
  }

  async generateReply(input: CoachLLMInput): Promise<CoachLLMOutput> {
    const userMessages = input.conversation.filter((m) => m.role !== "system");
    const messages = [
      { role: "system" as const, content: input.systemPrompt },
      ...userMessages.map((m) => ({
        role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      })),
    ];

    const response = await fetch(`${this.endpoint}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: 512,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Generic AI coach API error ${response.status}: ${err}`);
    }

    const data = await response.json() as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    const text = data.choices?.[0]?.message?.content ?? "I'm here. What's the next controllable step?";
    const inputTokens = data.usage?.prompt_tokens ?? 0;
    const outputTokens = data.usage?.completion_tokens ?? 0;

    return {
      text,
      usage: {
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        total_tokens: data.usage?.total_tokens ?? inputTokens + outputTokens,
      },
    };
  }
}
