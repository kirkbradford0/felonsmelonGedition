import type { LifeAtom } from "../lib/fmScore";

export type CheckinAtomResponse = {
  note: string;
  score: number;
};

export type CheckinAtomScores = Record<LifeAtom, CheckinAtomResponse>;

export type CheckinSessionRow = {
  user_id: string;
  session_date: string;
  atom_scores: CheckinAtomScores;
  note: string | null;
  corrupted_state: boolean;
  created_at: string;
};

export type CheckinStatusResponse = {
  ok: true;
  cleanSessions: CheckinSessionRow[];
  hasCompletedToday: boolean;
  sessions: CheckinSessionRow[];
  streak: number;
  todaySession: CheckinSessionRow | null;
};

export type CheckinSubmitRequest = {
  atomScores: CheckinAtomScores;
  note?: string;
  sessionDate?: string;
  underInfluence: boolean;
};

export type CheckinSubmitResponse = {
  ok: true;
  session: CheckinSessionRow;
  streak: number;
};

export type CheckinErrorResponse = {
  ok: false;
  error: string;
};
