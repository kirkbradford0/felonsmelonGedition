export type MVPErrorResponse = {
  ok: false;
  error: string;
};

export type GoalStatus = "active" | "paused" | "completed" | "archived";

export type GoalRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string | null;
  priority: number | null;
  target_date: string | null;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
};

export type GoalsResponse = {
  ok: true;
  goals: GoalRow[];
};

export type GoalCreateRequest = {
  title: string;
  category?: string | null;
  targetDate?: string | null;
};

export type GoalUpdateRequest = {
  status?: GoalStatus;
  title?: string;
};

export type GoalResponse = {
  ok: true;
  goal: GoalRow;
};

export type BudgetEntryType = "income" | "bill" | "expense" | "savings";

export type BudgetEntryRow = {
  id: string;
  user_id: string;
  entry_date: string;
  entry_type: BudgetEntryType;
  category: string;
  amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type BudgetEntryRequest = {
  entryDate?: string;
  entryType: BudgetEntryType;
  category: string;
  amount: number;
  notes?: string;
};

export type BudgetEntriesResponse = {
  ok: true;
  entries: BudgetEntryRow[];
};

export type BudgetEntryResponse = {
  ok: true;
  entry: BudgetEntryRow;
};

export type CBIExerciseRow = {
  id: string;
  user_id: string;
  exercise_date: string;
  trigger_text: string;
  thought_pattern: string;
  reframe_text: string;
  pause_plan: string | null;
  impulse_intensity: number | null;
  created_at: string;
  updated_at: string;
};

export type CBIExerciseRequest = {
  exerciseDate?: string;
  triggerText: string;
  thoughtPattern: string;
  reframeText: string;
  pausePlan?: string;
  impulseIntensity?: number | null;
};

export type CBIExercisesResponse = {
  ok: true;
  exercises: CBIExerciseRow[];
};

export type CBIExerciseResponse = {
  ok: true;
  exercise: CBIExerciseRow;
};

export type MVPSupportPacketPreview = {
  generatedAt: string;
  laneMode: string | null;
  fmScore: number;
  streakDays: number;
  cleanCheckinDays: number;
  completedGoals: number;
  totalGoals: number;
  budget: {
    income: number;
    bills: number;
    expenses: number;
    savings: number;
    net: number;
  };
  cbiExercisesLogged: number;
  latestCbiReframe: string | null;
};

export type MVPSupportPacketResponse = {
  ok: true;
  preview: MVPSupportPacketPreview;
};
