import type { ModuleBadgeRow, ModuleProgressRow } from "../../types/modules";
import type { BadgeDefinition, BadgeUnlockResult } from "../../types/progression";
import type { ModuleDefinition } from "../../types/modules";
import { buildModuleCompletionState } from "./CompletionEngine";

function makeMilestoneBadge(milestone: number): BadgeDefinition {
  return {
    badgeKey: `milestone-${String(milestone).padStart(2, "0")}`,
    label: `${milestone} Module Milestone`,
    description: `You have completed ${milestone} modules and kept the system moving.`,
    milestone,
  };
}

function makeModuleBadge(moduleDefinition: ModuleDefinition): BadgeDefinition {
  return {
    badgeKey: moduleDefinition.badgeKey,
    label: moduleDefinition.badgeLabel,
    description: moduleDefinition.badgeDescription,
    moduleNumber: moduleDefinition.moduleNumber,
  };
}

export const MILESTONE_BADGES: BadgeDefinition[] = [5, 10, 15, 20].map(makeMilestoneBadge);

export function buildBadgeUnlockResult({
  moduleDefinitions,
  progressRows,
  badgeRows,
}: {
  moduleDefinitions: ModuleDefinition[];
  progressRows: ModuleProgressRow[];
  badgeRows: ModuleBadgeRow[];
}): BadgeUnlockResult {
  const earnedBadges = new Map<string, BadgeDefinition>();
  const completedModuleNumbers: number[] = [];

  for (const moduleDefinition of moduleDefinitions) {
    const completion = buildModuleCompletionState(moduleDefinition, progressRows, true);

    if (completion.complete) {
      completedModuleNumbers.push(moduleDefinition.moduleNumber);
      earnedBadges.set(moduleDefinition.badgeKey, makeModuleBadge(moduleDefinition));
    }
  }

  for (const milestoneBadge of MILESTONE_BADGES) {
    if (completedModuleNumbers.length >= (milestoneBadge.milestone ?? 0)) {
      earnedBadges.set(milestoneBadge.badgeKey, milestoneBadge);
    }
  }

  const existingBadgeKeys = new Set(badgeRows.map((row) => row.badge_key));
  const allEarned = [...earnedBadges.values()];
  const newlyEarnedBadges = allEarned.filter((badge) => !existingBadgeKeys.has(badge.badgeKey));

  return {
    earnedBadges: allEarned,
    newlyEarnedBadges,
  };
}

export function shouldAwardModuleBadge(
  moduleDefinition: ModuleDefinition,
  progressRows: ModuleProgressRow[],
  badgeRows: ModuleBadgeRow[],
) {
  const completion = buildModuleCompletionState(moduleDefinition, progressRows, true);

  return completion.complete && !badgeRows.some((badge) => badge.badge_key === moduleDefinition.badgeKey);
}

export function getBadgeDefinitionForModule(moduleDefinition: ModuleDefinition) {
  return makeModuleBadge(moduleDefinition);
}

