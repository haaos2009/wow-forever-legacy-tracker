import type { RoutePlanResult } from '../domain/calcRoute';
import type { ChallengeCategory, RouteStrategy } from '../domain/types';

interface RoutePlannerPanelProps {
  targetPoints: number;
  allowAlts: boolean;
  allowedCategories: ChallengeCategory[];
  routeStrategy: RouteStrategy;
  categories: ChallengeCategory[];
  routePlan: RoutePlanResult;
  onSetTargetPoints: (n: number) => void;
  onSetAllowAlts: (v: boolean) => void;
  onToggleAllowedCategory: (c: ChallengeCategory) => void;
  onSetRouteStrategy: (s: RouteStrategy) => void;
}

const TARGET_PRESETS = [16, 25, 40, 55];

export function RoutePlannerPanel({
  targetPoints,
  allowAlts,
  allowedCategories,
  routeStrategy,
  categories,
  routePlan,
  onSetTargetPoints,
  onSetAllowAlts,
  onToggleAllowedCategory,
  onSetRouteStrategy,
}: RoutePlannerPanelProps) {
  return (
    <section className="panel section-block">
      <div className="section-header">
        <span className="section-header-icon" aria-hidden="true">➜</span>
        <h2 className="section-header-title">Планувальник маршруту</h2>
        <span className="section-header-meta">Оптимізація до цілі по Legacy Points</span>
      </div>

      <div className="route-layout">
        <div className="route-controls">
          <div className="control-block">
            <span className="control-label">Ціль (Legacy Points)</span>
            <div className="target-presets">
              {TARGET_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={targetPoints === p ? 'is-active' : ''}
                  onClick={() => onSetTargetPoints(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="target-custom-row">
              <input
                type="number"
                min={1}
                max={65}
                value={targetPoints}
                onChange={(e) => onSetTargetPoints(Number(e.target.value || 1))}
                aria-label="Цільова кількість поінтів"
              />
              <span>власне значення (1-65)</span>
            </div>
          </div>

          <div className="control-block">
            <span className="control-label">Стратегія</span>
            <select
              className="route-select"
              value={routeStrategy}
              onChange={(e) => onSetRouteStrategy(e.target.value as RouteStrategy)}
            >
              <option value="fastest">Найшвидший</option>
              <option value="solo-friendly">Solo-friendly</option>
              <option value="leveling-first">Спочатку левелінг</option>
            </select>
          </div>

          <div className="control-block">
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={allowAlts}
                onChange={(e) => onSetAllowAlts(e.target.checked)}
              />
              <span>Дозволяти альтів (Alt)</span>
            </label>
          </div>

          <div className="control-block">
            <span className="control-label">Дозволені категорії</span>
            <div className="route-cat-pills">
              {categories.map((cat) => {
                const active = allowedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-pill ${active ? 'is-active' : ''}`}
                    onClick={() => onToggleAllowedCategory(cat)}
                    aria-pressed={active}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="route-results">
          {routePlan.isGoalAlreadyReached ? (
            <div className="route-success">
              Ціль досягнуто: у вас вже є {routePlan.currentEarnedPoints} / {routePlan.targetPoints} Legacy Points.
            </div>
          ) : (
            <>
              <div className="route-summary">
                <div className="route-summary-main">
                  Потрібно ще <strong>{routePlan.pointsNeeded}</strong> оч. · план покриває{' '}
                  <strong>{routePlan.pointsCoveredByPlan}</strong> оч.
                </div>
                <div className="route-summary-sub">
                  Поточний прогрес: {routePlan.currentEarnedPoints} / {routePlan.targetPoints} ·
                  кроків у плані: {routePlan.recommendedChallenges.length} ·
                  орієнтовна складність: {routePlan.totalEstimatedEffort}
                </div>
                {!routePlan.isGoalAchievableWithFilters && (
                  <div className="route-warning">
                    За поточними фільтрами ціль не досягається повністю. Увімкніть більше категорій або дозвольте альтів.
                  </div>
                )}
              </div>

              <ul className="route-list">
                {routePlan.recommendedChallenges.map((item, index) => (
                  <li key={item.id} className="route-item">
                    <span className="route-item-name">
                      {index + 1}. {item.title}
                    </span>
                    <span className="route-item-cat">{item.category}{item.requiresAlt ? ' · Alt' : ''}</span>
                    <span className="route-item-pts">+{item.points}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
