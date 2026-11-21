// SPARKY EDITION - Prefer Anthropic when ANTHROPIC_API_KEY is set.
// If Anthropic is not configured, use any OpenAI-compatible generic AI endpoint.
// Stub is preserved untouched per prime directive.
import { AnthropicCoachProvider, GenericAICoachProvider } from "./anthropic-coach-provider";
import { OpenAICoachProvider } from "./openai-provider";

export function getCoachProvider() {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (anthropicKey) {
    const model = process.env.COACH_MODEL || "claude-haiku-4-5-20251001";
    return new AnthropicCoachProvider(anthropicKey, model);
  }

  const genericApiKey = process.env.GENERIC_AI_API_KEY || process.env.OPENAI_API_KEY;
  const genericEndpoint = process.env.GENERIC_AI_ENDPOINT;

  if (genericApiKey && genericEndpoint) {
    const model = process.env.GENERIC_AI_MODEL || process.env.COACH_MODEL || "gpt-4o-mini";
    return new GenericAICoachProvider(genericApiKey, genericEndpoint, model);
  }

  return new OpenAICoachProvider();
}
