import type { CoachLLMInput, CoachLLMOutput, CoachProvider } from "./provider";
import {
  buildSparkyFallbackReply,
  buildSparkyResponseBlueprint,
} from "./sparky-response-engine";

type OpenAITextResponse = {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
};

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const COACH_MODEL =
  process.env.OPENAI_COACH_MODEL?.trim() ||
  process.env.OPENAI_MODEL?.trim() ||
  "gpt-5-mini";
const MAX_CONVERSATION_MESSAGES = 16;

function getResponseText(data: OpenAITextResponse) {
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  for (const item of data.output ?? []) {
    if (item.type !== "message") {
      continue;
    }

    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string" && content.text.trim()) {
        return content.text.trim();
      }
    }
  }

  return "";
}

function buildFallbackOutput(args: {
  text: string;
  provider: string;
  model?: string;
}): CoachLLMOutput {
  return {
    text: args.text,
    provider: args.provider,
    model: args.model,
    usedFallback: true,
    usage: {
      input_tokens: 0,
      output_tokens: 0,
      total_tokens: 0,
    },
  };
}

function buildGenericFallback(input: CoachLLMInput) {
  const focus =
    input.conversation.filter((message) => message.role === "user").at(-1)?.content ||
    "the current problem";

  return `Let's make this smaller. What is the next controllable move inside "${focus}"?`;
}

function buildOpenAIInput(input: CoachLLMInput) {
  return [
    {
      role: "system" as const,
      content: input.systemPrompt,
    },
    ...input.conversation
      .filter((message) => message.role !== "system" && message.content.trim())
      .slice(-MAX_CONVERSATION_MESSAGES)
      .map((message) => ({
        role: message.role,
        content: message.content,
      })),
  ];
}

async function generateOpenAIReply(input: CoachLLMInput) {
  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: COACH_MODEL,
      input: buildOpenAIInput(input),
      max_output_tokens: input.coachSlug === "sparky" ? 220 : 260,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI coach request failed with ${response.status}.`);
  }

  const data = (await response.json()) as OpenAITextResponse;
  const text = getResponseText(data);

  if (!text) {
    throw new Error("OpenAI coach request returned no output.");
  }

  return {
    text,
    provider: "openai",
    model: COACH_MODEL,
    usedFallback: false,
    usage: data.usage,
  } satisfies CoachLLMOutput;
}

export class OpenAICoachProvider implements CoachProvider {
  async generateReply(input: CoachLLMInput): Promise<CoachLLMOutput> {
    const lastUserMessage =
      input.conversation.filter((message) => message.role === "user").at(-1)?.content ?? "";
    const fallbackText =
      input.coachSlug === "sparky"
        ? buildSparkyFallbackReply(
            input.sparkyBlueprint ??
              buildSparkyResponseBlueprint({
                userMessage: lastUserMessage,
                conversation: input.conversation,
              }),
          )
        : buildGenericFallback(input);

    if (!process.env.OPENAI_API_KEY) {
      return buildFallbackOutput({
        text: fallbackText,
        provider: input.coachSlug === "sparky" ? "sparky-response-engine" : "local-coach-fallback",
      });
    }

    try {
      return await generateOpenAIReply(input);
    } catch {
      return buildFallbackOutput({
        text: fallbackText,
        provider: "openai-fallback",
        model: COACH_MODEL,
      });
    }
  }
}
