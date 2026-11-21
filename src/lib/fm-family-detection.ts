import type { FMFamilyMember } from "../types/fm-family";
import { FM_FAMILY_MEMBERS } from "./fm-family-members";

export type FMFamilyDetectionResult = {
  matches: FMFamilyMember[];
  easterEggs: string[];
};

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsNormalizedTerm(normalizedInput: string, term: string): boolean {
  const normalizedTerm = normalize(term);

  if (!normalizedInput || !normalizedTerm) {
    return false;
  }

  return ` ${normalizedInput} `.includes(` ${normalizedTerm} `);
}

function getSpecificDetectionTerms(member: FMFamilyMember): string[] {
  return [
    member.firstName,
    member.fullName,
    ...(member.aliases ?? []),
  ].filter((term): term is string => Boolean(term));
}

function getLastNameGroups(): Map<string, FMFamilyMember[]> {
  const groups = new Map<string, FMFamilyMember[]>();

  for (const member of FM_FAMILY_MEMBERS) {
    if (!member.lastName) {
      continue;
    }

    const normalizedLastName = normalize(member.lastName);
    const existing = groups.get(normalizedLastName) ?? [];
    groups.set(normalizedLastName, [...existing, member]);
  }

  return groups;
}

export function detectFamilyMembersInText(input: string): FMFamilyDetectionResult {
  const normalizedInput = normalize(input);
  const matchesById = new Map<string, FMFamilyMember>();
  const specificallyMatchedLastNames = new Set<string>();

  for (const member of FM_FAMILY_MEMBERS) {
    const terms = getSpecificDetectionTerms(member);
    const matched = terms.some((term) => containsNormalizedTerm(normalizedInput, term));

    if (matched) {
      matchesById.set(member.id, member);

      if (member.lastName) {
        specificallyMatchedLastNames.add(normalize(member.lastName));
      }
    }
  }

  for (const [lastName, members] of getLastNameGroups()) {
    if (
      specificallyMatchedLastNames.has(lastName) ||
      !containsNormalizedTerm(normalizedInput, lastName)
    ) {
      continue;
    }

    for (const member of members) {
      matchesById.set(member.id, member);
    }
  }

  const matches = Array.from(matchesById.values());

  return {
    matches,
    easterEggs: matches.map((member) => member.easterEggLine),
  };
}
