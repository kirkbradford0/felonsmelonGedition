// SPARKY EDITION — Deep Intake Branching Engine.
// Reads Layer 1 answers, scores each Layer 2 track, and selects the primary track.
// Also determines whether a secondary track is strong enough to note.

import { LAYER_1_QUESTIONS } from "./fm-deep-intake-questions";
import type {
  DeepIntakeAnswers,
  Layer2Track,
  TrackScores,
} from "../types/fm-deep-intake";

const TRACK_NAMES: Layer2Track[] = [
  "employment",
  "housing",
  "legal",
  "recovery",
  "family",
];

export function scoreTracksFromLayer1(answers: DeepIntakeAnswers): TrackScores {
  const scores: TrackScores = {
    employment: 0,
    housing: 0,
    legal: 0,
    recovery: 0,
    family: 0,
  };

  for (const question of LAYER_1_QUESTIONS) {
    const answer = answers[question.id];
    if (!answer || !question.options) continue;

    // Handle select answers
    if (typeof answer === "string" && question.options) {
      const match = question.options.find((opt) => opt.value === answer);
      if (match?.trackSignal) {
        scores[match.trackSignal] += match.trackBoost ?? 1;
      }
    }
  }

  return scores;
}

export function selectPrimaryTrack(scores: TrackScores): Layer2Track {
  let best: Layer2Track = "employment";
  let bestScore = -1;

  for (const track of TRACK_NAMES) {
    if (scores[track] > bestScore) {
      bestScore = scores[track];
      best = track;
    }
  }

  return best;
}

export function selectSecondaryTrack(
  scores: TrackScores,
  primary: Layer2Track,
): Layer2Track | null {
  let second: Layer2Track | null = null;
  let secondScore = -1;

  for (const track of TRACK_NAMES) {
    if (track === primary) continue;
    if (scores[track] > secondScore && scores[track] >= 2) {
      secondScore = scores[track];
      second = track;
    }
  }

  return second;
}

export function computeTrackFromAnswers(answers: DeepIntakeAnswers): {
  scores: TrackScores;
  primary: Layer2Track;
  secondary: Layer2Track | null;
} {
  const scores = scoreTracksFromLayer1(answers);
  const primary = selectPrimaryTrack(scores);
  const secondary = selectSecondaryTrack(scores, primary);
  return { scores, primary, secondary };
}

// ─── Track display labels ─────────────────────────────────────────────────

export const TRACK_LABELS: Record<Layer2Track, string> = {
  employment: "Employment",
  housing: "Housing",
  legal: "Legal",
  recovery: "Recovery",
  family: "Family",
};

export const TRACK_DESCRIPTIONS: Record<Layer2Track, string> = {
  employment: "Finding work, navigating your record with employers, and building proof of your skills.",
  housing: "Stable housing, navigating your record with landlords, and documenting what you bring.",
  legal: "Meeting your obligations, documenting compliance, and building context for court or supervision.",
  recovery: "Staying on track, building your support structure, and documenting your progress.",
  family: "Your kids, custody goals, and building proof of your presence as a parent.",
};

// ─── Validate that enough Layer 1 questions are answered ─────────────────

export function layer1IsComplete(answers: DeepIntakeAnswers): boolean {
  const requiredIds = LAYER_1_QUESTIONS
    .filter((q) => q.required)
    .map((q) => q.id);

  return requiredIds.every(
    (id) => answers[id] !== undefined && answers[id] !== "" && answers[id] !== null,
  );
}

// ─── Get a first name from Layer 1 answers ───────────────────────────────

export function getFirstName(answers: DeepIntakeAnswers): string {
  const raw = answers["l1_name"];
  if (!raw || typeof raw !== "string") return "there";
  const trimmed = raw.trim();
  return trimmed || "there";
}
