import type { LegacyChallenge } from './types';

const CLASSES = [
  'Warrior',
  'Paladin',
  'Hunter',
  'Rogue',
  'Priest',
  'Shaman',
  'Mage',
  'Warlock',
  'Druid',
] as const;

const LEVEL_TIERS = [
  { level: 25, effort: 2 },
  { level: 45, effort: 4 },
  { level: 60, effort: 7 },
] as const;

const TRADESKILLS = [
  'Alchemy',
  'Blacksmithing',
  'Engineering',
  'Leatherworking',
  'Tailoring',
  'Enchanting',
] as const;

const SKILL_TIERS = [
  { skill: 150, effort: 2 },
  { skill: 225, effort: 4 },
  { skill: 300, effort: 6 },
] as const;

function buildClassChallenges(): LegacyChallenge[] {
  return CLASSES.flatMap((className, classIndex) => {
    const isAltClass = classIndex > 0;
    return LEVEL_TIERS.map((tier) => ({
      id: `class-${className.toLowerCase()}-${tier.level}`,
      title: `${className} — Reach Level ${tier.level}`,
      category: 'Classes',
      points: 1,
      requiresAlt: isAltClass,
      soloMaxEligible: !isAltClass,
      effortWeight: tier.effort + (isAltClass ? 1 : 0),
    }));
  });
}

function buildTradeskillChallenges(): LegacyChallenge[] {
  return TRADESKILLS.flatMap((profName, profIndex) => {
    const requiresAlt = profIndex >= 2;
    return SKILL_TIERS.map((tier) => ({
      id: `tradeskill-${profName.toLowerCase()}-${tier.skill}`,
      title: `${profName} — Reach ${tier.skill} Skill`,
      category: 'Tradeskills',
      points: 1,
      requiresAlt,
      soloMaxEligible: !requiresAlt,
      effortWeight: tier.effort + (requiresAlt ? 2 : 0),
    }));
  });
}

function buildPvpChallenges(): LegacyChallenge[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const step = idx + 1;
    return {
      id: `pvp-milestone-${step}`,
      title: `PvP Milestone ${step}`,
      category: 'PvP',
      points: 1,
      requiresAlt: false,
      soloMaxEligible: true,
      effortWeight: 3 + Math.floor(idx / 3) * 2,
    };
  });
}

function buildDungeonChallenges(): LegacyChallenge[] {
  return Array.from({ length: 3 }, (_, idx) => {
    const step = idx + 1;
    return {
      id: `dungeon-milestone-${step}`,
      title: `Dungeon Milestone ${step}`,
      category: 'Dungeons',
      points: 1,
      requiresAlt: false,
      soloMaxEligible: true,
      effortWeight: 4 + idx * 2,
    };
  });
}

function buildRaidChallenges(): LegacyChallenge[] {
  return Array.from({ length: 3 }, (_, idx) => {
    const step = idx + 1;
    return {
      id: `raid-milestone-${step}`,
      title: `Raid Milestone ${step}`,
      category: 'Raids',
      points: 1,
      requiresAlt: false,
      soloMaxEligible: true,
      effortWeight: 6 + idx * 2,
    };
  });
}

function buildAdventureChallenges(): LegacyChallenge[] {
  return Array.from({ length: 2 }, (_, idx) => {
    const step = idx + 1;
    return {
      id: `adventure-milestone-${step}`,
      title: `Adventure Milestone ${step}`,
      category: 'Adventure',
      points: 1,
      requiresAlt: false,
      soloMaxEligible: true,
      effortWeight: 2 + idx * 2,
    };
  });
}

export const LEGACY_CHALLENGES: LegacyChallenge[] = [
  ...buildClassChallenges(),
  ...buildTradeskillChallenges(),
  ...buildPvpChallenges(),
  ...buildDungeonChallenges(),
  ...buildRaidChallenges(),
  ...buildAdventureChallenges(),
];