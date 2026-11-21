import type {
  NarrativeProfileAnswerRow,
  NarrativeProfileLayer,
  NarrativeProfileQuestion,
} from "../types/narrative-profile";

export const NARRATIVE_PROFILE_STORAGE_KEY = "fm_narrative_profile_answers_v1";

export const NARRATIVE_PROFILE_LAYER_LABELS: Record<NarrativeProfileLayer, string> = {
  surface: "Layer 1: Surface",
  history: "Layer 2: History",
  pattern: "Layer 3: Pattern",
};

export const NARRATIVE_PROFILE_QUESTIONS: NarrativeProfileQuestion[] = [
  {
    id: "q01_current_housing",
    layer: "surface",
    number: 1,
    prompt: "What is your current housing situation?",
  },
  {
    id: "q02_currently_employed",
    layer: "surface",
    number: 2,
    prompt: "Are you currently employed?",
  },
  {
    id: "q03_main_goal",
    layer: "surface",
    number: 3,
    prompt: "What is your main goal right now?",
  },
  {
    id: "q04_time_out",
    layer: "surface",
    number: 4,
    prompt: "How long have you been out?",
  },
  {
    id: "q05_most_urgent_today",
    layer: "surface",
    number: 5,
    prompt: "What feels most urgent to you today?",
  },
  {
    id: "q06_work_history",
    layer: "history",
    number: 6,
    prompt: "What kind of work have you done before?",
  },
  {
    id: "q07_treatment_program",
    layer: "history",
    number: 7,
    prompt: "Have you been in treatment or a program?",
  },
  {
    id: "q08_support_people",
    layer: "history",
    number: 8,
    prompt: "Do you have people in your life who support you?",
  },
  {
    id: "q09_past_barriers",
    layer: "history",
    number: 9,
    prompt: "What has gotten in your way in the past?",
  },
  {
    id: "q10_stable_housing_last_year",
    layer: "history",
    number: 10,
    prompt: "Have you had stable housing in the last year?",
  },
  {
    id: "q11_hard_day",
    layer: "pattern",
    number: 11,
    prompt: "What does a hard day look like for you?",
  },
  {
    id: "q12_overwhelmed_response",
    layer: "pattern",
    number: 12,
    prompt: "What do you do when you feel overwhelmed?",
  },
  {
    id: "q13_current_worry",
    layer: "pattern",
    number: 13,
    prompt: "What are you most worried about right now?",
  },
  {
    id: "q14_misunderstood",
    layer: "pattern",
    number: 14,
    prompt: "Is there anything you feel like people always get wrong about you?",
  },
  {
    id: "q15_life_going_well",
    layer: "pattern",
    number: 15,
    prompt: "What would your life look like if things were going well?",
  },
];

export const NARRATIVE_PROFILE_QUESTION_IDS = new Set(
  NARRATIVE_PROFILE_QUESTIONS.map((question) => question.id),
);

export function isNarrativeProfileQuestionId(value: string) {
  return NARRATIVE_PROFILE_QUESTION_IDS.has(value);
}

export function rowsToAnswerMap(rows: NarrativeProfileAnswerRow[]) {
  return rows.reduce<Record<string, string>>((answers, row) => {
    answers[row.question_id] = row.answer_text;
    return answers;
  }, {});
}

export function getLayerProgress(answers: Record<string, string>, layer: NarrativeProfileLayer) {
  const questions = NARRATIVE_PROFILE_QUESTIONS.filter((question) => question.layer === layer);
  const completed = questions.filter((question) => answers[question.id]?.trim()).length;

  return {
    completed,
    total: questions.length,
  };
}
