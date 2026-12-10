import type { RewardMilestone } from './types';

export const SINGLE_CHARACTER_MAX_POINTS = 29;
export const CHARACTER_PERK_SPEND_CAP = 16;

export const REWARD_MILESTONES: RewardMilestone[] = [
  {
    pointsRequired: 1,
    title: 'Unlock Legacy Points System',
    rewardType: 'system-unlock',
  },
  {
    pointsRequired: 15,
    title: 'Account Cosmetic Tier 1',
    rewardType: 'cosmetic',
  },
  {
    pointsRequired: 25,
    title: 'Account Cosmetic Tier 2',
    rewardType: 'cosmetic',
  },
  {
    pointsRequired: 40,
    title: 'Account Cosmetic Tier 3',
    rewardType: 'cosmetic',
  },
  {
    pointsRequired: 55,
    title: 'Legacy Mount Reward',
    rewardType: 'mount',
  },
];