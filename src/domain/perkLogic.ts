import { CHARACTER_PERK_SPEND_CAP } from './rewards.data';
import { PERK_TREES } from './perkTrees.data';
import type { PerkNodeDef, PerkTreeDef } from './perkTrees.data';
import type { PerkAllocations, PerkTreeId } from './types';

export type NodeRanks = Record<string, number>;

export function getTreeDef(treeId: PerkTreeId): PerkTreeDef {
  const tree = PERK_TREES.find((t) => t.id === treeId);
  if (!tree) throw new Error(`Unknown tree: ${treeId}`);
  return tree;
}

export function getNodeDef(treeId: PerkTreeId, nodeId: string): PerkNodeDef {
  const tree = getTreeDef(treeId);
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) throw new Error(`Unknown node: ${nodeId}`);
  return node;
}

export function getNodeRank(nodeRanks: NodeRanks, nodeId: string): number {
  return nodeRanks[nodeId] ?? 0;
}

export function getTreeSpent(treeId: PerkTreeId, nodeRanks: NodeRanks): number {
  const tree = getTreeDef(treeId);
  return tree.nodes.reduce((sum, n) => sum + getNodeRank(nodeRanks, n.id), 0);
}

export function getTotalSpent(nodeRanks: NodeRanks): number {
  return (['Professions', 'Adventure', 'Resourcefulness'] as PerkTreeId[]).reduce(
    (sum, treeId) => sum + getTreeSpent(treeId, nodeRanks),
    0,
  );
}

export function getAllocationsFromNodeRanks(nodeRanks: NodeRanks): PerkAllocations {
  return {
    Professions: getTreeSpent('Professions', nodeRanks),
    Adventure: getTreeSpent('Adventure', nodeRanks),
    Resourcefulness: getTreeSpent('Resourcefulness', nodeRanks),
  };
}

export function prereqMet(tree: PerkTreeDef, node: PerkNodeDef, nodeRanks: NodeRanks): boolean {
  // Edge dependency: any incoming edge means the source node must have at least 1 rank.
  const incoming = tree.edges.filter((e) => e.to === node.id);
  if (incoming.length === 0) return true;
  return incoming.every((e) => getNodeRank(nodeRanks, e.from) > 0);
}

export function gateMet(node: PerkNodeDef, treeSpent: number): boolean {
  if (!node.gate) return true;
  return treeSpent >= node.gate;
}

export function canAllocate(
  treeId: PerkTreeId,
  nodeId: string,
  nodeRanks: NodeRanks,
): { ok: boolean; reason?: string } {
  const tree = getTreeDef(treeId);
  const node = getNodeDef(treeId, nodeId);
  const rank = getNodeRank(nodeRanks, nodeId);
  const treeSpent = getTreeSpent(treeId, nodeRanks);
  const totalSpent = getTotalSpent(nodeRanks);

  if (node.placeholder) return { ok: false, reason: 'placeholder' };
  if (rank >= node.maxRank) return { ok: false, reason: 'max' };
  if (totalSpent >= CHARACTER_PERK_SPEND_CAP) return { ok: false, reason: 'cap' };
  if (!gateMet(node, treeSpent)) {
    return { ok: false, reason: `gate:${node.gate}` };
  }
  if (!prereqMet(tree, node, nodeRanks)) {
    return { ok: false, reason: 'prereq' };
  }
  return { ok: true };
}

export function canDeallocate(
  treeId: PerkTreeId,
  nodeId: string,
  nodeRanks: NodeRanks,
): { ok: boolean; reason?: string } {
  const tree = getTreeDef(treeId);
  const rank = getNodeRank(nodeRanks, nodeId);
  if (rank <= 0) return { ok: false, reason: 'empty' };

  const nextRanks: NodeRanks = { ...nodeRanks, [nodeId]: rank - 1 };
  const nextTreeSpent = getTreeSpent(treeId, nextRanks);

  // 1) Edge dependency: cannot remove a point from source if any dependent has ranks
  // and this would make source rank 0.
  if (rank - 1 === 0) {
    const dependents = tree.edges.filter((e) => e.from === nodeId).map((e) => e.to);
    for (const depId of dependents) {
      if (getNodeRank(nodeRanks, depId) > 0) {
        return { ok: false, reason: 'dep' };
      }
    }
  }

  // 2) Gate dependency: after removal, every node with ranks must still meet its gate.
  for (const n of tree.nodes) {
    const nRank = getNodeRank(nextRanks, n.id);
    if (nRank > 0 && !gateMet(n, nextTreeSpent)) {
      return { ok: false, reason: `gate:${n.gate}` };
    }
  }

  return { ok: true };
}

export function applyNodeRankDelta(
  treeId: PerkTreeId,
  nodeId: string,
  delta: 1 | -1,
  nodeRanks: NodeRanks,
): NodeRanks | null {
  if (delta === 1) {
    if (!canAllocate(treeId, nodeId, nodeRanks).ok) return null;
    return { ...nodeRanks, [nodeId]: getNodeRank(nodeRanks, nodeId) + 1 };
  }
  if (!canDeallocate(treeId, nodeId, nodeRanks).ok) return null;
  const next = getNodeRank(nodeRanks, nodeId) - 1;
  const copy = { ...nodeRanks };
  if (next <= 0) delete copy[nodeId];
  else copy[nodeId] = next;
  return copy;
}
