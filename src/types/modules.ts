export type ModuleTheme = "green" | "amber" | "steel" | "violet" | "red" | "gold" | "ice";

export type ModuleInteractionType =
  | "textarea"
  | "card-selection"
  | "multi-select"
  | "ranking"
  | "comparison"
  | "slider"
  | "branching"
  | "structured-block";

export type ModuleJsonValue =
  | string
  | number
  | boolean
  | null
  | ModuleJsonValue[]
  | { [key: string]: ModuleJsonValue };

export type ModuleCardOption = {
  id: string;
  label: string;
  description: string;
  sparkyNote?: string;
};

export type ModuleRankingItem = {
  id: string;
  label: string;
  description?: string;
};

export type ModuleComparisonChoice = {
  id: string;
  label: string;
  description: string;
};

export type ModuleBranchOption = {
  id: string;
  label: string;
  description: string;
  followUp: string;
};

export type ModuleStructuredFieldKind = "text" | "textarea" | "number" | "date";

export type ModuleStructuredField = {
  key: string;
  label: string;
  placeholder: string;
  kind: ModuleStructuredFieldKind;
  required?: boolean;
  helper?: string;
};

export type ModuleInteraction =
  | {
      type: "textarea";
      label: string;
      placeholder: string;
      helper: string;
      minLength?: number;
      maxLength?: number;
    }
  | {
      type: "card-selection";
      label: string;
      helper: string;
      options: ModuleCardOption[];
      allowOther?: boolean;
    }
  | {
      type: "multi-select";
      label: string;
      helper: string;
      options: ModuleCardOption[];
      minSelected?: number;
      maxSelected?: number;
    }
  | {
      type: "ranking";
      label: string;
      helper: string;
      options: ModuleRankingItem[];
      limit: number;
    }
  | {
      type: "comparison";
      label: string;
      helper: string;
      left: ModuleComparisonChoice;
      right: ModuleComparisonChoice;
    }
  | {
      type: "slider";
      label: string;
      helper: string;
      min: number;
      max: number;
      step?: number;
      minLabel: string;
      maxLabel: string;
    }
  | {
      type: "branching";
      label: string;
      helper: string;
      branches: ModuleBranchOption[];
    }
  | {
      type: "structured-block";
      label: string;
      helper: string;
      fields: ModuleStructuredField[];
    };

export type ModulePartDefinition = {
  id: string;
  moduleNumber: number;
  partNumber: number;
  heading: string;
  narrative: string;
  sparkyReflection: string;
  transitionBridge: string;
  aiToolMoment: string;
  interaction: ModuleInteraction;
  completionHint: string;
  unlockHint: string;
};

export type ModuleDefinition = {
  id: string;
  slug: string;
  moduleNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  theme: ModuleTheme;
  badgeKey: string;
  badgeLabel: string;
  badgeDescription: string;
  aiToolMoment: string;
  estimatedMinutes: number;
  prerequisites: number[];
  exportTags: string[];
  parts: ModulePartDefinition[];
};

export type ModuleProgressRow = {
  id: string;
  user_id: string;
  module_number: number;
  part_number: number;
  completed: boolean;
  completed_at: string | null;
  proof_event_logged: boolean;
  created_at: string;
  updated_at: string;
};

export type ModuleResponseRow = {
  id: string;
  user_id: string;
  module_number: number;
  part_number: number;
  question_key: string;
  response: ModuleJsonValue;
  created_at: string;
  updated_at: string;
};

export type ModuleProofEventRow = {
  id: string;
  user_id: string;
  event_type: string;
  module_number: number;
  event_payload: ModuleJsonValue | null;
  exportable: boolean;
  created_at: string;
};

export type ModuleUnlockRow = {
  id: string;
  user_id: string;
  module_number: number;
  unlocked: boolean;
  unlocked_at: string | null;
};

export type ModuleBadgeRow = {
  id: string;
  user_id: string;
  badge_key: string;
  earned_at: string;
};

export type ModuleCheckInRow = {
  id: string;
  user_id: string;
  substance_flag: boolean;
  notes: string | null;
  checked_at: string;
  created_at: string;
  updated_at: string;
};

export type ModuleProgressSnapshot = {
  moduleNumber: number;
  totalParts: number;
  completedParts: number;
  isComplete: boolean;
  isUnlocked: boolean;
  nextPartNumber: number | null;
  proofEventLogged: boolean;
  partStates: Array<{
    partNumber: number;
    completed: boolean;
    completedAt: string | null;
    proofEventLogged: boolean;
  }>;
};

export type ModuleProgressSummary = {
  moduleCount: number;
  completedModuleCount: number;
  unlockedModuleCount: number;
  badgeCount: number;
  proofEventCount: number;
  responseCount: number;
};

export type ModuleStoreSnapshot = {
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  softRecoveryGateActive: boolean;
  userId: string | null;
  progressRows: ModuleProgressRow[];
  responseRows: ModuleResponseRow[];
  unlockRows: ModuleUnlockRow[];
  badgeRows: ModuleBadgeRow[];
  proofEvents: ModuleProofEventRow[];
  checkIns: ModuleCheckInRow[];
  lastUpdatedAt: string | null;
};

export type ModuleStoreUpdate =
  | { type: "hydrate"; snapshot: Partial<ModuleStoreSnapshot> }
  | { type: "set-loading"; loading: boolean }
  | { type: "set-error"; error: string | null }
  | { type: "set-soft-gate"; active: boolean }
  | { type: "set-user"; userId: string | null }
  | { type: "set-progress"; row: ModuleProgressRow }
  | { type: "set-response"; row: ModuleResponseRow }
  | { type: "set-unlock"; row: ModuleUnlockRow }
  | { type: "set-badge"; row: ModuleBadgeRow }
  | { type: "set-proof-event"; row: ModuleProofEventRow }
  | { type: "set-check-in"; row: ModuleCheckInRow }
  | { type: "clear-response"; moduleNumber: number; partNumber: number };
