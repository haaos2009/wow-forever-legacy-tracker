import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EMPTY_PERK_ALLOCATIONS } from '../domain/calcPoints';
import { CHARACTER_PERK_SPEND_CAP } from '../domain/rewards.data';
import type {
  ChallengeCategory,
  PerkAllocations,
  PerkTreeId,
  RouteStrategy,
} from '../domain/types';

export const ALL_CATEGORIES: ChallengeCategory[] = [
  'Classes',
  'Tradeskills',
  'PvP',
  'Dungeons',
  'Raids',
  'Adventure',
];

export interface CharacterBuildPreset {
  id: string;
  name: string;
  allocations: PerkAllocations;
}

export interface CloudStatePayload {
  completedChallengeIds?: string[];
  targetPoints?: number;
  allowAlts?: boolean;
  allowedCategories?: ChallengeCategory[];
  routeStrategy?: RouteStrategy;
  builds?: CharacterBuildPreset[];
}

interface LegacyStoreState {
  completedChallengeIds: string[];
  selectedCategory: ChallengeCategory | 'All';
  searchQuery: string;

  targetPoints: number;
  allowAlts: boolean;
  allowedCategories: ChallengeCategory[];
  routeStrategy: RouteStrategy;

  activeBuildId: string;
  builds: CharacterBuildPreset[];

  toggleChallenge: (challengeId: string) => void;
  setSelectedCategory: (category: ChallengeCategory | 'All') => void;
  setSearchQuery: (query: string) => void;

  setTargetPoints: (points: number) => void;
  setAllowAlts: (allow: boolean) => void;
  toggleAllowedCategory: (category: ChallengeCategory) => void;
  setRouteStrategy: (strategy: RouteStrategy) => void;

  setActiveBuildId: (buildId: string) => void;
  adjustPerkRank: (tree: PerkTreeId, delta: 1 | -1) => void;
  resetActiveBuild: () => void;
  applyCloudState: (payload: CloudStatePayload) => void;
}

const DEFAULT_BUILDS: CharacterBuildPreset[] = [
  {
    id: 'default-main',
    name: 'Main Build',
    allocations: { ...EMPTY_PERK_ALLOCATIONS },
  },
  {
    id: 'alt-leveling',
    name: 'Alt / Leveling',
    allocations: { ...EMPTY_PERK_ALLOCATIONS },
  },
];

export const useLegacyStore = create<LegacyStoreState>()(
  persist(
    (set, get) => ({
      completedChallengeIds: [],
      selectedCategory: 'All',
      searchQuery: '',

      targetPoints: 16,
      allowAlts: false,
      allowedCategories: [...ALL_CATEGORIES],
      routeStrategy: 'fastest',

      activeBuildId: DEFAULT_BUILDS[0].id,
      builds: DEFAULT_BUILDS,

      applyCloudState: (payload) =>
        set((state) => {
          const nextBuilds =
            payload.builds && payload.builds.length > 0
              ? payload.builds
              : state.builds;

          return {
            completedChallengeIds:
              payload.completedChallengeIds ?? state.completedChallengeIds,
            targetPoints: payload.targetPoints ?? state.targetPoints,
            allowAlts: payload.allowAlts ?? state.allowAlts,
            allowedCategories:
              payload.allowedCategories && payload.allowedCategories.length > 0
                ? payload.allowedCategories
                : state.allowedCategories,
            routeStrategy: payload.routeStrategy ?? state.routeStrategy,
            builds: nextBuilds,
            activeBuildId: nextBuilds[0]?.id ?? state.activeBuildId,
          };
        }),

      toggleChallenge: (challengeId) =>
        set((state) => {
          const exists = state.completedChallengeIds.includes(challengeId);
          return {
            completedChallengeIds: exists
              ? state.completedChallengeIds.filter((id) => id !== challengeId)
              : [...state.completedChallengeIds, challengeId],
          };
        }),

      setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      setTargetPoints: (targetPoints) =>
        set({
          targetPoints: Math.max(1, Math.min(65, Math.round(targetPoints))),
        }),

      setAllowAlts: (allowAlts) => set({ allowAlts }),

      toggleAllowedCategory: (category) =>
        set((state) => {
          const exists = state.allowedCategories.includes(category);
          const next = exists
            ? state.allowedCategories.filter((item) => item !== category)
            : [...state.allowedCategories, category];

          return {
            allowedCategories: next.length > 0 ? next : state.allowedCategories,
          };
        }),

      setRouteStrategy: (routeStrategy) => set({ routeStrategy }),

      setActiveBuildId: (activeBuildId) => set({ activeBuildId }),

      adjustPerkRank: (tree, delta) => {
        const state = get();
        const currentBuild =
          state.builds.find((b) => b.id === state.activeBuildId) ??
          state.builds[0];

        if (!currentBuild) {
          return;
        }

        const currentRank = currentBuild.allocations[tree];
        const nextRank = Math.max(0, currentRank + delta);
        const totalSpent =
          currentBuild.allocations.Professions +
          currentBuild.allocations.Adventure +
          currentBuild.allocations.Resourcefulness;

        const nextTotalSpent = totalSpent + (nextRank - currentRank);
        if (nextTotalSpent > CHARACTER_PERK_SPEND_CAP) {
          return;
        }

        set({
          builds: state.builds.map((build) =>
            build.id === currentBuild.id
              ? {
                  ...build,
                  allocations: {
                    ...build.allocations,
                    [tree]: nextRank,
                  },
                }
              : build
          ),
        });
      },

      resetActiveBuild: () => {
        const state = get();
        set({
          builds: state.builds.map((build) =>
            build.id === state.activeBuildId
              ? { ...build, allocations: { ...EMPTY_PERK_ALLOCATIONS } }
              : build
          ),
        });
      },
    }),
    {
      name: 'wow-forever-legacy-tracker-v1',
    }
  )
);