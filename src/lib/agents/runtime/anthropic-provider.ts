// SPARKY EDITION - Anthropic Claude adapter for the existing AgentProviderAdapter interface.
// Drops in as a concrete implementation of the slot that was already typed but never filled.
import type { AgentProviderAdapter, AgentProviderRequest, AgentProviderRawResponse } from "./types";

export class AnthropicProvider implements AgentProviderAdapter {
  readonly name = "anthropic" as const;

  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model = "claude-sonnet-4-5") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(request: AgentProviderRequest): Promise<AgentProviderRawResponse> {
    const systemMessage = request.messages.find((m) => m.role === "system")?.content ?? "";
    const userMessage = request.messages.find((m) => m.role === "user")?.content ?? "";

    // SPARKY EDITION - Instruct Claude to return the structured JSON the gate-out schema expects.
    const schemaInstruction = `\n\nRespond ONLY with valid JSON matching this schema exactly:\n{"userFacingText":"<your reply here>","structuredPayload":{},"internalSignals":{}}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        system: systemMessage + schemaInstruction,
        messages: [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Anthropic API error ${response.status}: ${errorText}`);
    }

    const data = await response.json() as {
      id: string;
      content: { type: string; text: string }[];
      usage: { input_tokens: number; output_tokens: number };
      model: string;
    };

    const rawText = data.content.find((block) => block.type === "text")?.text ?? "";

    return {
      provider: "anthropic",
      model: data.model ?? this.model,
      rawText,
      tokenUsage: {
        inputTokens: data.usage?.input_tokens,
        outputTokens: data.usage?.output_tokens,
        totalTokens: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
      },
    };
  }
}
