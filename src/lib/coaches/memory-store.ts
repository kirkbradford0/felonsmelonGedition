import { DEFAULT_COACH_RUNTIME_CONFIG, type CoachRuntimeConfig } from "./config";

export type MemoryCoach = {
  id: string;
  slug: string;
  display_name: string;
  intro_text: string | null;
  avatar_url: string | null;
  persona_prompt: string | null;
  is_active: boolean;
  created_at: string;
};

export type MemoryCoachSession = {
  id: string;
  user_id: string;
  coach_id: string;
  status: string;
  started_at: string;
  updated_at: string;
  last_message_preview: string | null;
  metadata: Record<string, unknown>;
};

export type MemoryCoachMessage = {
  id: string;
  session_id: string;
  sender_type: "user" | "coach" | "system";
  sender_id: string | null;
  message_text: string;
  message_type: string;
  animation_mode: string;
  render_speed_ms: number;
  sequence_order: number;
  metadata: Record<string, unknown>;
  created_at: string;
};

type MemoryCoachStore = {
  coaches: Map<string, MemoryCoach>;
  sessions: Map<string, MemoryCoachSession>;
  messages: Map<string, MemoryCoachMessage[]>;
  runtimeConfig: CoachRuntimeConfig;
};

type GlobalWithCoachStore = typeof globalThis & {
  __fmCoachMemoryStore?: MemoryCoachStore;
};

export function getCoachMemoryStore() {
  const globalStore = globalThis as GlobalWithCoachStore;

  if (!globalStore.__fmCoachMemoryStore) {
    globalStore.__fmCoachMemoryStore = {
      coaches: new Map(),
      sessions: new Map(),
      messages: new Map(),
      runtimeConfig: DEFAULT_COACH_RUNTIME_CONFIG,
    };
  }

  return globalStore.__fmCoachMemoryStore;
}
