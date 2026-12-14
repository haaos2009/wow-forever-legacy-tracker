import { useEffect, useMemo, useState, type FormEvent } from 'react';
import './App.css';
import { ChallengesPanel } from './components/ChallengesPanel';
import { PerkTreesPanel } from './components/PerkTreesPanel';
import { ProgressTrack } from './components/ProgressTrack';
import { RoutePlannerPanel } from './components/RoutePlannerPanel';
import { summarizeLegacyPoints } from './domain/calcPoints';
import { calculateRoutePlan } from './domain/calcRoute';
import { LEGACY_CHALLENGES } from './domain/challenges.data';
import { CHARACTER_PERK_SPEND_CAP } from './domain/rewards.data';
import type { RouteStrategy } from './domain/types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  getCurrentUserEmail,
  loadCloudState,
  saveCloudState,
  signInWithEmail,
  signOutUser,
} from './store/syncSupabase';
import { ALL_CATEGORIES, useLegacyStore } from './store/useLegacyStore';

export function App() {
  const {
    completedChallengeIds,
    selectedCategory,
    searchQuery,
    targetPoints,
    allowAlts,
    allowedCategories,
    routeStrategy,
    activeBuildId,
    builds,
    toggleChallenge,
    setSelectedCategory,
    setSearchQuery,
    setTargetPoints,
    setAllowAlts,
    toggleAllowedCategory,
    setRouteStrategy,
    setActiveBuildId,
    adjustNodeRank,
    resetActiveBuild,
    resetTree,
    applyCloudState,
  } = useLegacyStore();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authEmailInput, setAuthEmailInput] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    void getCurrentUserEmail().then((email) => setUserEmail(email));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const activeBuild = builds.find((b) => b.id === activeBuildId) ?? builds[0];

  const summary = useMemo(
    () =>
      summarizeLegacyPoints(
        LEGACY_CHALLENGES,
        completedChallengeIds,
        activeBuild?.allocations,
      ),
    [completedChallengeIds, activeBuild],
  );

  const routePlan = useMemo(
    () =>
      calculateRoutePlan(LEGACY_CHALLENGES, completedChallengeIds, {
        targetPoints,
        allowAlts,
        allowedCategories,
        strategy: routeStrategy,
      }),
    [completedChallengeIds, targetPoints, allowAlts, allowedCategories, routeStrategy],
  );

  const setSyncStatus = (message: string | null, isError = false) => {
    setSyncMessage(message);
    setSyncError(isError);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!authEmailInput.trim()) return;
    setIsSyncing(true);
    setSyncStatus(null);
    const { error } = await signInWithEmail(authEmailInput);
    setIsSyncing(false);
    if (error) {
      setSyncStatus(`Помилка входу: ${error}`, true);
    } else {
      setSyncStatus('Magic link надіслано. Перевірте пошту для входу.');
      setAuthEmailInput('');
    }
  };

  const handleLoadFromCloud = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    const { data, error } = await loadCloudState();
    setIsSyncing(false);
    if (error) {
      setSyncStatus(`Помилка завантаження: ${error}`, true);
      return;
    }
    if (!data?.progress && (!data?.builds || data.builds.length === 0)) {
      setSyncStatus('У хмарі поки немає збережених даних.', true);
      return;
    }
    applyCloudState({
      completedChallengeIds: data.progress?.completedChallengeIds,
      targetPoints: data.progress?.targetPoints,
      allowAlts: data.progress?.allowAlts,
      allowedCategories: data.progress?.allowedCategories,
      routeStrategy: data.progress?.routeStrategy,
      builds: data.builds,
    });
    setSyncStatus('Дані завантажено з Supabase.');
  };

  const handleSaveToCloud = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    const { error } = await saveCloudState(
      {
        completedChallengeIds,
        targetPoints,
        allowAlts,
        allowedCategories,
        routeStrategy,
      },
      builds,
    );
    setIsSyncing(false);
    if (error) {
      setSyncStatus(`Помилка збереження: ${error}`, true);
    } else {
      setSyncStatus('Прогрес збережено в Supabase.');
    }
  };

  const handleSignOut = async () => {
    setIsSyncing(true);
    await signOutUser();
    setIsSyncing(false);
    setSyncStatus('Ви вийшли з акаунта. Локальні дані залишилися на пристрої.');
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setSyncStatus('Посилання на трекер скопійовано.');
    } catch {
      setSyncStatus('Не вдалося скопіювати посилання.', true);
    }
  };

  return (
    <div className="app">
      <header className="page-header">
        <div className="page-breadcrumb">Tools <span>/</span> <span>Legacy Points Tracker</span></div>
        <h1 className="page-title">Legacy Calculator</h1>
        <p className="page-subtitle">
          Трекер Legacy Points для WoW Forever: відмічай челенджі, плануй білд (ліміт {CHARACTER_PERK_SPEND_CAP} очок на персонажа) і рахуй маршрут до нагород.
        </p>
      </header>

      <div className="lgc-toolbar">
        <div className="lgc-toolbar-left">
          <div className="lgc-points-badge" title="Витрачено в активному білді / ліміт на персонажа">
            <strong>{summary.spentInBuild}</strong>
            <span className="sep">/</span>
            <span className="cap">{CHARACTER_PERK_SPEND_CAP}</span>
            <span className="lgc-points-label">Legacy Points (build)</span>
          </div>
          <div className="lgc-points-badge" title="Зароблено з челенджів">
            <strong style={{ color: '#fff' }}>{summary.totalEarnedPoints}</strong>
            <span className="sep">/</span>
            <span className="cap">{LEGACY_CHALLENGES.length}</span>
            <span className="lgc-points-label">earned</span>
          </div>
        </div>

        <div className="lgc-toolbar-right">
          <select
            aria-label="Активний білд"
            value={activeBuild?.id ?? ''}
            onChange={(e) => setActiveBuildId(e.target.value)}
          >
            {builds.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button type="button" onClick={resetActiveBuild}>Скинути білд</button>
          <button type="button" className="btn-primary" onClick={handleShare}>Share</button>
        </div>
      </div>

      {activeBuild && (
        <PerkTreesPanel
          nodeRanks={activeBuild.nodeRanks ?? {}}
          totalSpent={summary.spentInBuild}
          onAdjustNodeRank={adjustNodeRank}
          onResetTree={resetTree}
        />
      )}

      <ProgressTrack
        totalEarnedPoints={summary.totalEarnedPoints}
        nextMilestone={summary.nextMilestone}
        pointsToNextMilestone={summary.pointsToNextMilestone}
      />

      <ChallengesPanel
        completedChallengeIds={completedChallengeIds}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
        onToggle={toggleChallenge}
        onSelectCategory={setSelectedCategory}
        onSearch={setSearchQuery}
        categories={ALL_CATEGORIES}
      />

      <RoutePlannerPanel
        targetPoints={targetPoints}
        allowAlts={allowAlts}
        allowedCategories={allowedCategories}
        routeStrategy={routeStrategy}
        categories={ALL_CATEGORIES}
        routePlan={routePlan}
        onSetTargetPoints={setTargetPoints}
        onSetAllowAlts={setAllowAlts}
        onToggleAllowedCategory={toggleAllowedCategory}
        onSetRouteStrategy={(s: RouteStrategy) => setRouteStrategy(s)}
      />

      <section className="panel sync-panel">
        <div className="section-header">
          <span className="section-header-icon" aria-hidden="true">☁</span>
          <h2 className="section-header-title">Синхронізація</h2>
          <span className="section-header-meta">
            {isSupabaseConfigured ? 'Supabase підключено' : 'Потрібна конфігурація .env.local'}
          </span>
        </div>
        <div className="sync-row">
          {!isSupabaseConfigured ? (
            <div className="sync-left">
              <span className="sync-muted">
                Додай <code>VITE_SUPABASE_URL</code> і <code>VITE_SUPABASE_ANON_KEY</code> у <code>.env.local</code>, щоб увімкнути хмарну синхронізацію.
              </span>
            </div>
          ) : userEmail ? (
            <>
              <div className="sync-left">
                <span className="sync-label">Акаунт: <strong>{userEmail}</strong></span>
              </div>
              <div className="sync-actions">
                <button type="button" disabled={isSyncing} onClick={handleSaveToCloud}>Зберегти в хмару</button>
                <button type="button" disabled={isSyncing} onClick={handleLoadFromCloud}>Завантажити з хмари</button>
                <button type="button" className="btn-ghost" disabled={isSyncing} onClick={handleSignOut}>Вийти</button>
              </div>
            </>
          ) : (
            <form className="sync-form" onSubmit={handleSignIn}>
              <span className="sync-muted">Вхід через magic link:</span>
              <input
                type="email"
                required
                placeholder="you@email.com"
                value={authEmailInput}
                onChange={(e) => setAuthEmailInput(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={isSyncing}>Надіслати link</button>
            </form>
          )}
        </div>
        {syncMessage && (
          <div className={`sync-message ${syncError ? 'is-error' : ''}`}>{syncMessage}</div>
        )}
      </section>

      <footer className="app-footer">
        <span>WoW Forever Legacy Tracker · неофіційний фан-інструмент</span>
        <span>Дані зберігаються локально (localStorage){isSupabaseConfigured ? ' + Supabase sync' : ''}.</span>
      </footer>
    </div>
  );
}

export default App;
