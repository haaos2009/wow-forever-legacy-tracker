import type {
  ChallengeCategory,
  LegacyChallenge,
  RouteStrategy,
} from './types';

export interface RoutePlannerOptions {
  targetPoints: number;
  allowAlts: boolean;
  allowedCategories: ChallengeCategory[];
  strategy: RouteStrategy;
}

export interface RoutePlanResult {
  targetPoints: number;
  currentEarnedPoints: number;
  pointsNeeded: number;
  pointsCoveredByPlan: number;
  isGoalAlreadyReached: boolean;
  isGoalAchievableWithFilters: boolean;
  recommendedChallenges: LegacyChallenge[];
  groupedByCategory: Partial<Record<ChallengeCategory, LegacyChallenge[]>>;
  totalEstimatedEffort: number;
}

function getEffectiveWeight(
  challenge: LegacyChallenge,
  strategy: RouteStrategy
): number {
  let weight = challenge.effortWeight;

  if (strategy === 'solo-friendly') {
    if (challenge.requiresAlt) {
      weight += 6;
    }
    if (challenge.category === 'Raids' || challenge.category === 'Dungeons') {
      weight += 4;
    }
    if (challenge.category === 'PvP') {
      weight += 3;
    }
  }

  if (strategy === 'leveling-first') {
    if (challenge.category === 'Classes') {
      weight -= 2;
    }
    if (challenge.category === 'Tradeskills') {
      weight -= 1;
    }
  }

  return Math.max(1, weight);
}

export function calculateRoutePlan(
  challenges: LegacyChallenge[],
  completedIds: string[],
  options: RoutePlannerOptions
): RoutePlanResult {
  const completedSet = new Set(completedIds);
  const allowedCategorySet = new Set(options.allowedCategories);

  const currentEarnedPoints = challenges.reduce((sum, item) => {
    return completedSet.has(item.id) ? sum + item.points : sum;
  }, 0);

  const pointsNeeded = Math.max(0, options.targetPoints - currentEarnedPoints);

  const eligiblePool = challenges.filter((item) => {
    if (completedSet.has(item.id)) {
      return false;
    }
    if (!allowedCategorySet.has(item.category)) {
      return false;
    }
    if (!options.allowAlts && item.requiresAlt) {
      return false;
    }
    return true;
  });

  const sortedCandidates = [...eligiblePool].sort((a, b) => {
    const scoreA = getEffectiveWeight(a, options.strategy);
    const scoreB = getEffectiveWeight(b, options.strategy);

    if (scoreA !== scoreB) {
      return scoreA - scoreB;
    }
    return b.points - a.points;
  });

  const recommendedChallenges: LegacyChallenge[] = [];
  let pointsCoveredByPlan = 0;

  for (const candidate of sortedCandidates) {
    if (pointsCoveredByPlan >= pointsNeeded) {
      break;
    }
    recommendedChallenges.push(candidate);
    pointsCoveredByPlan += candidate.points;
  }

  const groupedByCategory = recommendedChallenges.reduce<
    Partial<Record<ChallengeCategory, LegacyChallenge[]>>
  >((acc, item) => {
    const currentGroup = acc[item.category] ?? [];
    acc[item.category] = [...currentGroup, item];
    return acc;
  }, {});

  const totalEstimatedEffort = recommendedChallenges.reduce(
    (sum, item) => sum + item.effortWeight,
    0
  );

  return {
    targetPoints: options.targetPoints,
    currentEarnedPoints,
    pointsNeeded,
    pointsCoveredByPlan,
    isGoalAlreadyReached: pointsNeeded === 0,
    isGoalAchievableWithFilters: pointsCoveredByPlan >= pointsNeeded,
    recommendedChallenges,
    groupedByCategory,
    totalEstimatedEffort,
  };
}