import {
  CHARACTER_PERK_SPEND_CAP,
  REWARD_MILESTONES,
  SINGLE_CHARACTER_MAX_POINTS,
} from "./rewards.data";
import type { LegacyChallenge, PerkAllocations, PointsSummary } from "./types";

export const EMPTY_PERK_ALLOCATIONS: PerkAllocations = {
  Professions: 0,
  Adventure: 0,
  Resourcefulness: 0,
};

export function calculateEarnedPoints(
  challenges: LegacyChallenge[],
  completedIds: string[],
): number {
  const completedSet = new Set(completedIds);

  return challenges.reduce((sum, challenge) => {
    return completedSet.has(challenge.id) ? sum + challenge.points : sum;
  }, 0);
}

export function calculateSpentPerks(allocations: PerkAllocations): number {
  return (
    allocations.Professions +
    allocations.Adventure +
    allocations.Resourcefulness
  );
}

export function summarizeLegacyPoints(
  challenges: LegacyChallenge[],
  completedIds: string[],
  allocations: PerkAllocations = EMPTY_PERK_ALLOCATIONS,
): PointsSummary {
  const totalEarnedPoints = calculateEarnedPoints(challenges, completedIds);
  const spendableCapPerCharacter = Math.min(
    totalEarnedPoints,
    CHARACTER_PERK_SPEND_CAP,
  );
  const spentInBuild = calculateSpentPerks(allocations);
  const remainingSpendablePoints = spendableCapPerCharacter - spentInBuild;
  const isOverCharacterSpendCap =
    spentInBuild > spendableCapPerCharacter ||
    spentInBuild > CHARACTER_PERK_SPEND_CAP;

  const nextMilestone =
    REWARD_MILESTONES.find((m) => m.pointsRequired > totalEarnedPoints) ?? null;

  const pointsToNextMilestone = nextMilestone
    ? Math.max(0, nextMilestone.pointsRequired - totalEarnedPoints)
    : 0;

  return {
    totalEarnedPoints,
    singleCharacterEarnedCap: SINGLE_CHARACTER_MAX_POINTS,
    spendableCapPerCharacter,
    spentInBuild,
    remainingSpendablePoints,
    isOverCharacterSpendCap,
    nextMilestone,
    pointsToNextMilestone,
  };
}
