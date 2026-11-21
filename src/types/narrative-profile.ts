export type NarrativeProfileLayer = "surface" | "history" | "pattern";

export type NarrativeProfileQuestion = {
  id: string;
  layer: NarrativeProfileLayer;
  number: number;
  prompt: string;
};

export type NarrativeProfileAnswerRow = {
  user_id: string;
  question_id: string;
  answer_text: string;
  created_at: string;
};

export type NarrativeProfileAnswerDraft = {
  questionId: string;
  answerText: string;
};

export type NarrativeProfileAnswersResponse = {
  ok: true;
  answers: NarrativeProfileAnswerRow[];
};

export type NarrativeProfileAnswerSaveRequest = {
  answerText: string;
  questionId: string;
};

export type NarrativeProfileAnswerSaveResponse = {
  ok: true;
  answer: NarrativeProfileAnswerRow;
  profileQuestionsCompleted: number;
};

export type NarrativeProfileErrorResponse = {
  ok: false;
  error: string;
};
