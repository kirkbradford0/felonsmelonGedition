import type {
  ModuleCompletionState,
  ModulePartCompletionState,
} from "../../types/progression";
import type {
  ModuleDefinition,
  ModuleProgressRow,
  ModuleProgressSummary,
} from "../../types/modules";

function getLatestProgressRow(
  progressRows: ModuleProgressRow[],
  moduleNumber: number,
  partNumber: number,
) {
  return [...progressRows]
    .filter((row) => row.module_number === moduleNumber && row.part_number === partNumber)
    .sort((left, right) => {
      const leftAt = new Date(left.updated_at || left.created_at).getTime();
      const rightAt = new Date(right.updated_at || right.created_at).getTime();
      return rightAt - leftAt;
    })[0] ?? null;
}

export function getModulePartCompletionStates(
  moduleDefinition: ModuleDefinition,
  progressRows: ModuleProgressRow[],
) {
  return moduleDefinition.parts.map<ModulePartCompletionState>((part) => {
    const progress = getLatestProgressRow(progressRows, moduleDefinition.moduleNumber, part.partNumber);

    return {
      partNumber: part.partNumber,
      completed: Boolean(progress?.completed),
      completedAt: progress?.completed_at ?? null,
      proofEventLogged: Boolean(progress?.proof_event_logged),
    };
  });
}

export function buildModuleCompletionState(
  moduleDefinition: ModuleDefinition,
  progressRows: ModuleProgressRow[],
  isUnlocked: boolean,
): ModuleCompletionState {
  const partStates = getModulePartCompletionStates(moduleDefinition, progressRows);
  const completedPartCount = partStates.filter((part) => part.completed).length;
  const totalPartCount = moduleDefinition.parts.length;
  const complete = completedPartCount === totalPartCount && totalPartCount > 0;
  const nextPartNumber = partStates.find((part) => !part.completed)?.partNumber ?? null;

  return {
    moduleNumber: moduleDefinition.moduleNumber,
    unlocked: isUnlocked,
    complete,
    completedPartCount,
    totalPartCount,
    nextPartNumber,
    partStates,
  };
}

export function buildModuleProgressSummary(
  moduleDefinitions: ModuleDefinition[],
  progressRows: ModuleProgressRow[],
  unlockedModuleNumbers: number[],
  earnedBadgeCount: number,
  proofEventCount: number,
  responseCount: number,
): ModuleProgressSummary {
  const completedModuleCount = moduleDefinitions.filter((module) => {
    const completion = buildModuleCompletionState(
      module,
      progressRows,
      unlockedModuleNumbers.includes(module.moduleNumber),
    );
    return completion.complete;
  }).length;

  return {
    moduleCount: moduleDefinitions.length,
    completedModuleCount,
    unlockedModuleCount: unlockedModuleNumbers.length,
    badgeCount: earnedBadgeCount,
    proofEventCount,
    responseCount,
  };
}

export function hasModulePartCompletion(
  progressRows: ModuleProgressRow[],
  moduleNumber: number,
  partNumber: number,
) {
  return Boolean(getLatestProgressRow(progressRows, moduleNumber, partNumber)?.completed);
}

export function getModuleCompletionRatio(
  moduleDefinition: ModuleDefinition,
  progressRows: ModuleProgressRow[],
) {
  const partStates = getModulePartCompletionStates(moduleDefinition, progressRows);
  return partStates.length ? partStates.filter((part) => part.completed).length / partStates.length : 0;
}
