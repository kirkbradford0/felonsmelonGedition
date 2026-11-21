export type CoachLLMInput = {
  systemPrompt: string;
  conversation: { role: "system" | "user" | "assistant"; content: string }[];
  userId: string;
  sessionId: string;
  coachSlug?: string;
  sparkyBlueprint?: import("../../types/fm-sparky").FMSparkyResponseBlueprint;
};

export type CoachLLMOutput = {
  text: string;
  provider?: string;
  model?: string;
  usedFallback?: boolean;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
};

export interface CoachProvider {
  generateReply(input: CoachLLMInput): Promise<CoachLLMOutput>;
}
