export type ChallengeCategory =
  | 'Classes'
  | 'Tradeskills'
  | 'PvP'
  | 'Dungeons'
  | 'Raids'
  | 'Adventure';

export type PerkTreeId = 'Professions' | 'Adventure' | 'Resourcefulness';

export type RouteStrategy = 'fastest' | 'solo-friendly' | 'leveling-first';

export interface LegacyChallenge {
  id: string;
  title: string;
  category: ChallengeCategory;
  points: number;
  requiresAlt: boolean;
  soloMaxEligible: boolean;
  effortWeight: number;
  notes?: string;
}

export interface RewardMilestone {
  pointsRequired: number;
  title: string;
  rewardType: 'system-unlock' | 'cosmetic' | 'mount' | 'other';
}

export type PerkAllocations = Record<PerkTreeId, number>;

export interface PointsSummary {
  totalEarnedPoints: number;
  singleCharacterEarnedCap: number;
  spendableCapPerCharacter: number;
  spentInBuild: number;
  remainingSpendablePoints: number;
  isOverCharacterSpendCap: boolean;
  nextMilestone: RewardMilestone | null;
  pointsToNextMilestone: number;
}