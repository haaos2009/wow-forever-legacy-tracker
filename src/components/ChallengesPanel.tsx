import { useMemo } from 'react';
import { LEGACY_CHALLENGES } from '../domain/challenges.data';
import type { ChallengeCategory, LegacyChallenge } from '../domain/types';

const CATEGORY_ICONS: Record<ChallengeCategory, string> = {
  Classes: 'C',
  Tradeskills: 'T',
  PvP: 'P',
  Dungeons: 'D',
  Raids: 'R',
  Adventure: 'A',
};

interface ChallengesPanelProps {
  completedChallengeIds: string[];
  selectedCategory: ChallengeCategory | 'All';
  searchQuery: string;
  onToggle: (id: string) => void;
  onSelectCategory: (cat: ChallengeCategory | 'All') => void;
  onSearch: (q: string) => void;
  categories: ChallengeCategory[];
}

function matchesQuery(ch: LegacyChallenge, q: string) {
  if (!q) return true;
  const hay = `${ch.title} ${ch.category}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

export function ChallengesPanel({
  completedChallengeIds,
  selectedCategory,
  searchQuery,
  onToggle,
  onSelectCategory,
  onSearch,
  categories,
}: ChallengesPanelProps) {
  const completedSet = useMemo(() => new Set(completedChallengeIds), [completedChallengeIds]);

  const counts = useMemo(() => {
    const map: Record<string, { done: number; total: number }> = {
      All: { done: 0, total: LEGACY_CHALLENGES.length },
    };
    for (const c of categories) map[c] = { done: 0, total: 0 };
    for (const ch of LEGACY_CHALLENGES) {
      map[ch.category].total += 1;
      if (completedSet.has(ch.id)) {
        map[ch.category].done += 1;
        map.All.done += 1;
      }
    }
    return map;
  }, [categories, completedSet]);

  const filtered = useMemo(() => {
    return LEGACY_CHALLENGES.filter((ch) => {
      const catOk = selectedCategory === 'All' || ch.category === selectedCategory;
      return catOk && matchesQuery(ch, searchQuery.trim());
    });
  }, [selectedCategory, searchQuery]);

  return (
    <section className="panel section-block">
      <div className="section-header">
        <span className="section-header-icon" aria-hidden="true">☰</span>
        <h2 className="section-header-title">Legacy Challenges</h2>
        <span className="section-header-meta">
          {counts.All.done} / {counts.All.total} виконано
        </span>
      </div>

      <div className="challenges-layout">
        <aside className="challenges-sidebar">
          <div className="challenges-search">
            <input
              type="search"
              placeholder="Пошук челенджу..."
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              aria-label="Пошук челенджу"
            />
          </div>

          <div className="filter-group-title">Категорії</div>
          <div className="cat-list">
            <button
              type="button"
              className={`cat-btn ${selectedCategory === 'All' ? 'is-active' : ''}`}
              onClick={() => onSelectCategory('All')}
            >
              <span>Усі</span>
              <span className="cat-count">{counts.All.done}/{counts.All.total}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-btn ${selectedCategory === cat ? 'is-active' : ''}`}
                onClick={() => onSelectCategory(cat)}
              >
                <span>{cat}</span>
                <span className="cat-count">
                  {counts[cat]?.done ?? 0}/{counts[cat]?.total ?? 0}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="challenges-main">
          <div className="challenges-main-header">
            <h3>{selectedCategory === 'All' ? 'Усі челенджі' : selectedCategory}</h3>
            <span className="challenges-main-meta">Показано: {filtered.length}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="challenges-empty">Нічого не знайдено за поточними фільтрами.</div>
          ) : (
            <ul className="challenge-list">
              {filtered.map((ch) => {
                const done = completedSet.has(ch.id);
                return (
                  <li
                    key={ch.id}
                    className={`challenge-card ${done ? 'is-done' : ''}`}
                    onClick={() => onToggle(ch.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggle(ch.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={done}
                  >
                    <div className="challenge-icon" aria-hidden="true">
                      {CATEGORY_ICONS[ch.category]}
                    </div>
                    <div className="challenge-body">
                      <div className="challenge-name-row">
                        <span className="challenge-name">{ch.title}</span>
                        {ch.requiresAlt && <span className="challenge-tag alt">Alt</span>}
                      </div>
                      <div className="challenge-desc">
                        {ch.category} · +{ch.points} Legacy Point{ch.points > 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="challenge-right">
                      <span className="challenge-points">+{ch.points}</span>
                      <span className={`challenge-check ${done ? 'checked' : ''}`} aria-hidden="true">
                        {done ? '✓' : ''}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
