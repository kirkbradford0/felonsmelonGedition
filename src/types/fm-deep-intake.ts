// SPARKY EDITION — Deep Intake System types.
// 45 questions across 3 layers. Layer 2 branches by track.
// Every question has a vault tier, info-release tier, and analytics weight.

export type VaultTier = "public" | "private" | "vault";
export type InfoReleaseTier = "lifetime" | "session" | "piecemeal";
export type QuestionType = "text" | "textarea" | "select" | "multiselect" | "scale";
export type Layer2Track = "employment" | "housing" | "legal" | "recovery" | "family";
export type IntakeLayer = 1 | 2 | 3;

export type QuestionOption = {
  label: string;
  value: string;
  trackSignal?: Layer2Track; // if this option signals a Layer 2 track
  trackBoost?: number;       // how much it boosts that track score (default 1)
};

export type DeepIntakeQuestion = {
  id: string;
  layer: IntakeLayer;
  layer2Track?: Layer2Track; // undefined = universal (Layer 1 or Layer 3)
  text: string;
  subtext?: string;
  type: QuestionType;
  options?: QuestionOption[];
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  vault: VaultTier;
  infoRelease: InfoReleaseTier;
  sparkySensitive?: boolean; // true = Sparky is more careful with this answer
  analyticsWeight: 1 | 2 | 3; // how much hesitation/pause matters here
  placeholder?: string;
  required?: boolean;
};

export type TrackScores = Record<Layer2Track, number>;

export type DeepIntakeAnswers = Record<string, string | string[] | number>;

export type LayerValidationState = {
  layer: IntakeLayer;
  track?: Layer2Track;
  sparkySaid: string | null;
  completedAt: string | null;
};

export type QuestionTelemetryEvent = {
  questionId: string;
  layer: IntakeLayer;
  shownAt: number;
  firstInputAt: number | null;
  submittedAt: number | null;
  answerLength: number;
  revisionCount: number;
  skipped: boolean;
  analyticsWeight: 1 | 2 | 3;
};

export type IntakeTelemetrySession = {
  sessionId: string;
  startedAt: number;
  events: QuestionTelemetryEvent[];
  track: Layer2Track | null;
  layersCompleted: IntakeLayer[];
};

export type DeepIntakeState = {
  answers: DeepIntakeAnswers;
  currentLayer: IntakeLayer;
  currentQuestionIndex: number;
  selectedTrack: Layer2Track | null;
  trackScores: TrackScores;
  layerValidations: Partial<Record<IntakeLayer, LayerValidationState>>;
  telemetry: IntakeTelemetrySession;
  startedAt: string;
  completedAt: string | null;
};
