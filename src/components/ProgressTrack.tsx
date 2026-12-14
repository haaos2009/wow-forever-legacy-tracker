import { REWARD_MILESTONES, SINGLE_CHARACTER_MAX_POINTS } from '../domain/rewards.data';
import type { RewardMilestone } from '../domain/types';

interface ProgressTrackProps {
  totalEarnedPoints: number;
  nextMilestone: RewardMilestone | null;
  pointsToNextMilestone: number;
}

export function ProgressTrack({
  totalEarnedPoints,
  nextMilestone,
  pointsToNextMilestone,
}: ProgressTrackProps) {
  const maxMilestone = REWARD_MILESTONES[REWARD_MILESTONES.length - 1].pointsRequired;
  const percent = Math.min(100, (totalEarnedPoints / maxMilestone) * 100);

  return (
    <section className="panel section-block progress-panel">
      <div className="section-header">
        <span className="section-header-icon" aria-hidden="true">★</span>
        <h2 className="section-header-title">Legacy Progress Track</h2>
        <span className="section-header-meta">
          Макс. на персонажа: {SINGLE_CHARACTER_MAX_POINTS} / цілі до {maxMilestone}
        </span>
      </div>
      <div className="section-body">
        <div className="progress-top">
          <div className="progress-earned">
            <span className="progress-earned-label">Legacy Points earned</span>
            <span className="progress-earned-value">{totalEarnedPoints}</span>
          </div>
          <div className="progress-next">
            {nextMilestone ? (
              <>
                <span className="dot">●</span>
                Ще {pointsToNextMilestone} до: <strong>{nextMilestone.title}</strong>
              </>
            ) : (
              <span>Усі milestone-нагороди відкрито</span>
            )}
          </div>
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-milestones-labels">
            <span className={totalEarnedPoints >= 0 ? 'reached' : ''}>0</span>
            {REWARD_MILESTONES.filter((m) => m.pointsRequired > 1).map((m) => (
              <span
                key={m.pointsRequired}
                className={totalEarnedPoints >= m.pointsRequired ? 'reached' : ''}
              >
                {m.pointsRequired}
              </span>
            ))}
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={totalEarnedPoints}
            aria-valuemin={0}
            aria-valuemax={maxMilestone}
          >
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="rewards-grid">
          {REWARD_MILESTONES.filter((m) => m.pointsRequired > 1).map((m) => {
            const earned = totalEarnedPoints >= m.pointsRequired;
            return (
              <div className={`reward-card ${earned ? 'is-earned' : ''}`} key={m.pointsRequired}>
                <div className="reward-icon" aria-hidden="true">
                  {m.rewardType === 'mount' ? '🐻' : m.rewardType === 'cosmetic' ? '◆' : '✦'}
                </div>
                <div className="reward-info">
                  <div className="reward-name">{m.title}</div>
                  <div className="reward-points">{m.pointsRequired} Legacy Points</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
