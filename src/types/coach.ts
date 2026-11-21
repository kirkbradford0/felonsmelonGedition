export type CoachMessageRole = "assistant" | "user";

export type CoachMessage = {
  role: CoachMessageRole;
  content: string;
  created_at: string;
};

export type CoachSessionRow = {
  user_id: string;
  coach_id: "nikola";
  messages: CoachMessage[];
  session_date: string;
  created_at: string;
};

export type CoachSessionResponse = {
  ok: true;
  messages: CoachMessage[];
  remainingMessages: number;
  sessionDate: string;
};

export type CoachSendRequest = {
  message: string;
};

export type CoachSendResponse = {
  ok: true;
  assistantMessage: CoachMessage;
  messages: CoachMessage[];
  remainingMessages: number;
};

export type CoachErrorResponse = {
  ok: false;
  error: string;
};
