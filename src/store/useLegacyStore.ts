import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EMPTY_PERK_ALLOCATIONS } from '../domain/calcPoints';
import { applyNodeRankDelta, getAllocationsFromNodeRanks, getTreeDef } from '../domain/perkLogic';
import type { NodeRanks } from '../domain/perkLogic';
import { PERK_TREES } from '../domain/perkTrees.data';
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
  nodeRanks?: NodeRanks;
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
  adjustNodeRank: (tree: PerkTreeId, nodeId: string, delta: 1 | -1) => void;
  resetActiveBuild: () => void;
  resetTree: (tree: PerkTreeId) => void;
  applyCloudState: (payload: CloudStatePayload) => void;
}

const DEFAULT_BUILDS: CharacterBuildPreset[] = [
  {
    id: 'default-main',
    name: 'Main Build',
    allocations: { ...EMPTY_PERK_ALLOCATIONS },
    nodeRanks: {},
  },
  {
    id: 'alt-leveling',
    name: 'Alt / Leveling',
    allocations: { ...EMPTY_PERK_ALLOCATIONS },
    nodeRanks: {},
  },
];

function normalizeNodeRanks(nodeRanks: NodeRanks | undefined): NodeRanks {
  if (!nodeRanks) return {};
  const out: NodeRanks = {};
  for (const tree of PERK_TREES) {
    for (const node of tree.nodes) {
      const v = nodeRanks[node.id];
      if (typeof v === 'number' && v > 0) out[node.id] = Math.min(node.maxRank, Math.round(v));
    }
  }
  return out;
}

function migrateBuild(build: CharacterBuildPreset): CharacterBuildPreset {
  const hasNodeRanks = !!build.nodeRanks && Object.keys(build.nodeRanks).length > 0;
  if (hasNodeRanks) {
    const nodeRanks = normalizeNodeRanks(build.nodeRanks);
    return { ...build, nodeRanks, allocations: getAllocationsFromNodeRanks(nodeRanks) };
  }
  // Legacy migration: distribute per-tree totals across nodes in tree order (best-effort).
  const nodeRanks: NodeRanks = {};
  for (const tree of PERK_TREES) {
    let remaining = Math.max(0, Math.round(build.allocations?.[tree.id] ?? 0));
    for (const node of tree.nodes) {
      if (remaining <= 0) break;
      const take = Math.min(node.maxRank, remaining);
      if (take > 0) nodeRanks[node.id] = take;
      remaining -= take;
    }
  }
  return { ...build, nodeRanks, allocations: getAllocationsFromNodeRanks(nodeRanks) };
}

function migrateBuilds(builds: CharacterBuildPreset[] | undefined): CharacterBuildPreset[] {
  const source = builds && builds.length > 0 ? builds : DEFAULT_BUILDS;
  return source.map(migrateBuild);
}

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
          const nextBuilds = migrateBuilds(payload.builds && payload.builds.length > 0 ? payload.builds : state.builds);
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

      adjustNodeRank: (tree, nodeId, delta) => {
        const state = get();
        const currentBuild =
          state.builds.find((b) => b.id === state.activeBuildId) ?? state.builds[0];
        if (!currentBuild) return;
        const nodeRanks = normalizeNodeRanks(currentBuild.nodeRanks);
        const nextRanks = applyNodeRankDelta(tree, nodeId, delta, nodeRanks);
        if (!nextRanks) return;
        set({
          builds: state.builds.map((build) =>
            build.id === currentBuild.id
              ? {
                  ...build,
                  nodeRanks: nextRanks,
                  allocations: getAllocationsFromNodeRanks(nextRanks),
                }
              : build,
          ),
        });
      },

      // Backward-compat: old UI adjusted per-tree total. Kept as a no-op fallback that adds/removes on the last/first allocatable node.
      adjustPerkRank: (tree, delta) => {
        const state = get();
        const currentBuild =
          state.builds.find((b) => b.id === state.activeBuildId) ?? state.builds[0];
        if (!currentBuild) return;
        const nodeRanks = normalizeNodeRanks(currentBuild.nodeRanks);
        const treeDef = getTreeDef(tree);
        if (delta === 1) {
          const target = treeDef.nodes.find((n) => applyNodeRankDelta(tree, n.id, 1, nodeRanks));
          if (!target) return;
          get().adjustNodeRank(tree, target.id, 1);
        } else {
          const reversed = [...treeDef.nodes].reverse();
          const target = reversed.find((n) => applyNodeRankDelta(tree, n.id, -1, nodeRanks));
          if (!target) return;
          get().adjustNodeRank(tree, target.id, -1);
        }
      },

      resetActiveBuild: () => {
        const state = get();
        set({
          builds: state.builds.map((build) =>
            build.id === state.activeBuildId
              ? { ...build, allocations: { ...EMPTY_PERK_ALLOCATIONS }, nodeRanks: {} }
              : build,
          ),
        });
      },

      resetTree: (tree) => {
        const state = get();
        const treeDef = getTreeDef(tree);
        set({
          builds: state.builds.map((build) => {
            if (build.id !== state.activeBuildId) return build;
            const nodeRanks = { ...normalizeNodeRanks(build.nodeRanks) };
            for (const node of treeDef.nodes) delete nodeRanks[node.id];
            return {
              ...build,
              nodeRanks,
              allocations: getAllocationsFromNodeRanks(nodeRanks),
            };
          }),
        });
      },
    }),
    {
      name: 'wow-forever-legacy-tracker-v1',
      version: 2,
      migrate: (persisted) => {
        const p = persisted as Partial<LegacyStoreState> | undefined;
        if (!p) return p as unknown as LegacyStoreState;
        return {
          ...(p as unknown as LegacyStoreState),
          builds: migrateBuilds(p.builds as CharacterBuildPreset[] | undefined),
        };
      },
      merge: (persisted, current) => {
        const p = persisted as Partial<LegacyStoreState> | undefined;
        if (!p) return current;
        return {
          ...current,
          ...p,
          builds: migrateBuilds((p.builds as CharacterBuildPreset[] | undefined) ?? current.builds),
        };
      },
    },
  ),
);
