export type ModuleAccessPhase = "locked" | "available" | "active" | "complete";

export type SequentialUnlockState = {
  moduleNumber: number;
  phase: ModuleAccessPhase;
  reason: string;
  softRecoveryGateActive: boolean;
  nextUnlockModuleNumber: number | null;
};

export type ModulePartCompletionState = {
  partNumber: number;
  completed: boolean;
  completedAt: string | null;
  proofEventLogged: boolean;
};

export type ModuleCompletionState = {
  moduleNumber: number;
  unlocked: boolean;
  complete: boolean;
  completedPartCount: number;
  totalPartCount: number;
  nextPartNumber: number | null;
  partStates: ModulePartCompletionState[];
};

export type BadgeDefinition = {
  badgeKey: string;
  label: string;
  description: string;
  moduleNumber?: number;
  milestone?: number;
};

export type BadgeUnlockResult = {
  earnedBadges: BadgeDefinition[];
  newlyEarnedBadges: BadgeDefinition[];
};

export type ProgressionSummary = {
  completedModules: number;
  unlockedModules: number;
  badgesEarned: number;
  softGateActive: boolean;
  nextLockedModuleNumber: number | null;
};
