import type { CSSProperties } from 'react';
import { CHARACTER_PERK_SPEND_CAP } from '../domain/rewards.data';
import { PERK_TREES } from '../domain/perkTrees.data';
import { canAllocate, canDeallocate, getNodeRank, getTreeSpent } from '../domain/perkLogic';
import type { NodeRanks } from '../domain/perkLogic';
import type { PerkTreeId } from '../domain/types';

interface PerkTreesPanelProps {
  nodeRanks: NodeRanks;
  totalSpent: number;
  onAdjustNodeRank: (tree: PerkTreeId, nodeId: string, delta: 1 | -1) => void;
  onResetTree: (tree: PerkTreeId) => void;
}

export function PerkTreesPanel({ nodeRanks, totalSpent, onAdjustNodeRank, onResetTree }: PerkTreesPanelProps) {
  return (
    <div className="trees-grid">
      {PERK_TREES.map((tree) => {
        const treeSpent = getTreeSpent(tree.id, nodeRanks);
        const markerGray = `arrow-gray-${tree.id}`;
        const markerGold = `arrow-gold-${tree.id}`;
        return (
          <section className="perk-tree" key={tree.id}>
            <div className="perk-tree-header">
              <div className="perk-tree-title-row">
                <span className="perk-tree-icon" aria-hidden="true">
                  <img src={tree.iconUrl} alt="" />
                </span>
                <div className="perk-tree-title-main">
                  <div className="perk-tree-name-line">
                    <h3 className="perk-tree-name">{tree.name}</h3>
                    <span className="perk-tree-points-inline">
                      <strong>{treeSpent}</strong> / {CHARACTER_PERK_SPEND_CAP}
                    </span>
                  </div>
                  <div className="perk-tree-sub">
                    <span className="perk-tree-blurb">{tree.blurb}</span>
                    <div className="perk-tree-gates">
                      <span className={`gate ${treeSpent >= 5 ? 'reached' : ''}`}>5 PTS</span>
                      <span className={`gate ${treeSpent >= 10 ? 'reached' : ''}`}>10 PTS</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="perk-tree-body">
              <div className="perk-grid-wrap">
                <svg className="perk-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <marker id={markerGray} markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto">
                      <path d="M0,0 L5,2.5 L0,5 Z" fill="#8a8276" />
                    </marker>
                    <marker id={markerGold} markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto">
                      <path d="M0,0 L5,2.5 L0,5 Z" fill="#e0b34a" />
                    </marker>
                  </defs>
                  {tree.edges.map((edge) => {
                    const from = tree.nodes.find((n) => n.id === edge.from);
                    const to = tree.nodes.find((n) => n.id === edge.to);
                    if (!from || !to) return null;
                    const fromRank = getNodeRank(nodeRanks, from.id);
                    // Wowhead behavior: dependent unlocks once source has >=1 rank.
                    const active = fromRank > 0;
                    // 4x4 grid coordinates in percentages (center of each cell)
                    const x1 = ((from.col - 0.5) / 4) * 100;
                    const y1 = ((from.row - 0.5) / 4) * 100;
                    const x2 = ((to.col - 0.5) / 4) * 100;
                    const y2 = ((to.row - 0.5) / 4) * 100;
                    const dx = x2 - x1;
                    const dy = y2 - y1;
                    const len = Math.sqrt(dx * dx + dy * dy) || 1;
                    // pull endpoints back so arrow sits between icon borders
                    const ox = (dx / len) * 5.8;
                    const oy = (dy / len) * 5.8;
                    return (
                      <line
                        key={`${edge.from}-${edge.to}`}
                        x1={x1 + ox}
                        y1={y1 + oy}
                        x2={x2 - ox}
                        y2={y2 - oy}
                        className={`perk-edge ${active ? 'is-active' : ''}`}
                        markerEnd={`url(#${active ? markerGold : markerGray})`}
                      />
                    );
                  })}
                </svg>

                <div className="perk-nodes-grid four-by-four">
                  {tree.nodes.map((node) => {
                    const rank = getNodeRank(nodeRanks, node.id);
                    const canAdd = canAllocate(tree.id, node.id, nodeRanks).ok;
                    const canRemove = canDeallocate(tree.id, node.id, nodeRanks).ok;
                    const isMaxed = rank >= node.maxRank && node.maxRank > 0;
                    const isActive = rank > 0 && !isMaxed;
                    const lockedByGate = !!node.gate && treeSpent < node.gate;
                    const incoming = tree.edges.filter((e) => e.to === node.id);
                    const missingPrereq = incoming.some((e) => getNodeRank(nodeRanks, e.from) <= 0);

                    let stateClass: string;
                    if (isMaxed) stateClass = 'is-maxed';
                    else if (isActive) stateClass = 'is-active';
                    else if (canAdd) stateClass = 'is-available'; // green border in CSS
                    else stateClass = 'is-locked';

                    const titleParts = [node.name, `Rank ${rank}/${node.maxRank}`];
                    if (node.description) titleParts.push(node.description);
                    if (missingPrereq && rank === 0) titleParts.push('Потрібен ранг у попередньому таланті');
                    if (node.gate && lockedByGate) titleParts.push(`Потрібно ${node.gate} очок у дереві ${tree.name}`);
                    else if (node.gate) titleParts.push(`Вимога: ${node.gate} очок у дереві`);
                    if (!canAdd && rank === 0 && totalSpent >= CHARACTER_PERK_SPEND_CAP && !lockedByGate && !missingPrereq && !node.placeholder) {
                      titleParts.push('Ліміт 16 очок вичерпано');
                    }
                    if (node.placeholder) titleParts.push('Ще не реалізовано');
                    const title = titleParts.join('\n');
                    const style: CSSProperties = { gridRow: node.row, gridColumn: node.col };

                    return (
                      <div className="perk-node-slot" key={node.id} style={style}>
                        <button
                          type="button"
                          className={`perk-node ${stateClass}`}
                          title={title}
                          aria-label={`${node.name}, rank ${rank} of ${node.maxRank}`}
                          onClick={(e) => {
                            if (e.shiftKey) {
                              if (canRemove) onAdjustNodeRank(tree.id, node.id, -1);
                            } else if (canAdd) {
                              onAdjustNodeRank(tree.id, node.id, 1);
                            }
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (canRemove) onAdjustNodeRank(tree.id, node.id, -1);
                          }}
                          disabled={!canAdd && !canRemove}
                        >
                          <span className="perk-node-icon">
                            {node.iconUrl ? <img src={node.iconUrl} alt="" loading="lazy" /> : <span className="perk-node-fallback">?</span>}
                          </span>
                          <span className="perk-node-rank">{rank}/{node.maxRank}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="perk-tree-footer">
              <button
                type="button"
                className="btn-reset-tree"
                onClick={() => onResetTree(tree.id)}
                disabled={treeSpent === 0}
                aria-label={`Скинути дерево ${tree.name}`}
                title="Скинути дерево"
              >
                <span className="reset-x" aria-hidden="true">×</span> Reset
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
