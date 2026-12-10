import { useEffect, useMemo, useState, type FormEvent } from "react";
import { summarizeLegacyPoints } from "./domain/calcPoints";
import { calculateRoutePlan } from "./domain/calcRoute";
import { LEGACY_CHALLENGES } from "./domain/challenges.data";
import {
  CHARACTER_PERK_SPEND_CAP,
  SINGLE_CHARACTER_MAX_POINTS,
} from "./domain/rewards.data";
import type { PerkTreeId, RouteStrategy } from "./domain/types";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import {
  getCurrentUserEmail,
  loadCloudState,
  saveCloudState,
  signInWithEmail,
  signOutUser,
} from "./store/syncSupabase";
import { ALL_CATEGORIES, useLegacyStore } from "./store/useLegacyStore";
import "./App.css";

const PERK_TREES: PerkTreeId[] = [
  "Professions",
  "Adventure",
  "Resourcefulness",
];

const TARGET_PRESETS = [16, 25, 40, 55];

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
    adjustPerkRank,
    resetActiveBuild,
    applyCloudState,
  } = useLegacyStore();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authEmailInput, setAuthEmailInput] = useState("");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    getCurrentUserEmail().then((email) => setUserEmail(email));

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
    [
      completedChallengeIds,
      targetPoints,
      allowAlts,
      allowedCategories,
      routeStrategy,
    ],
  );

  const filteredChallenges = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return LEGACY_CHALLENGES.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesQuery =
        query === "" || item.title.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!authEmailInput.trim()) {
      return;
    }
    setIsSyncing(true);
    setSyncMessage(null);

    const { error } = await signInWithEmail(authEmailInput);
    setIsSyncing(false);

    if (error) {
      setSyncMessage(`Помилка входу: ${error}`);
    } else {
      setSyncMessage("Перевір пошту — надіслано посилання для входу.");
      setAuthEmailInput("");
    }
  };

  const handleLoadFromCloud = async () => {
    setIsSyncing(true);
    setSyncMessage(null);

    const { data, error } = await loadCloudState();
    setIsSyncing(false);

    if (error) {
      setSyncMessage(`Помилка завантаження: ${error}`);
      return;
    }

    if (!data?.progress && (!data?.builds || data.builds.length === 0)) {
      setSyncMessage("У хмарі поки немає збережених даних для цього акаунту.");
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
    setSyncMessage("Дані успішно завантажено із Supabase.");
  };

  const handleSaveToCloud = async () => {
    setIsSyncing(true);
    setSyncMessage(null);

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
      setSyncMessage(`Помилка збереження: ${error}`);
    } else {
      setSyncMessage("Прогрес і білди перків збережено в Supabase.");
    }
  };

  const handleSignOut = async () => {
    setIsSyncing(true);
    await signOutUser();
    setIsSyncing(false);
    setSyncMessage("Ви вийшли з акаунту (локальні дані збережено).");
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "1.5rem" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1>WoW Forever — Legacy Points Tracker & Calculator</h1>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
            marginTop: "1rem",
          }}
        >
          <div
            style={{
              padding: "1rem",
              border: "1px solid #444",
              borderRadius: 8,
            }}
          >
            <strong>Зароблено на акаунт</strong>
            <div style={{ fontSize: "1.5rem", marginTop: 4 }}>
              {summary.totalEarnedPoints} / 65
            </div>
            <small>Макс. на 1 персонажа: {SINGLE_CHARACTER_MAX_POINTS}</small>
          </div>

          <div
            style={{
              padding: "1rem",
              border: "1px solid #444",
              borderRadius: 8,
            }}
          >
            <strong>Доступно на персонажа</strong>
            <div style={{ fontSize: "1.5rem", marginTop: 4 }}>
              {summary.spendableCapPerCharacter} / {CHARACTER_PERK_SPEND_CAP}
            </div>
            <small>
              Витрачено в білді: {summary.spentInBuild} (залишок:{" "}
              {summary.remainingSpendablePoints})
            </small>
          </div>

          <div
            style={{
              padding: "1rem",
              border: "1px solid #444",
              borderRadius: 8,
            }}
          >
            <strong>Наступна нагорода</strong>
            <div style={{ fontSize: "1.1rem", marginTop: 4 }}>
              {summary.nextMilestone
                ? `${summary.nextMilestone.title} (${summary.nextMilestone.pointsRequired} б.)`
                : "Усі пороги відкрито!"}
            </div>
            {summary.nextMilestone && (
              <small>Залишилось: {summary.pointsToNextMilestone} б.</small>
            )}
          </div>
        </div>

        <div
          style={{
            marginTop: "1rem",
            padding: "0.85rem 1rem",
            border: "1px solid #444",
            borderRadius: 8,
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {!isSupabaseConfigured ? (
            <span>
              Хмарна синхронізація вимкнена: заповни{" "}
              <code>VITE_SUPABASE_URL</code> та{" "}
              <code>VITE_SUPABASE_ANON_KEY</code> у <code>.env.local</code>.
            </span>
          ) : userEmail ? (
            <>
              <span>
                Акаунт: <strong>{userEmail}</strong>
              </span>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleSaveToCloud}
                >
                  Зберегти в хмару
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleLoadFromCloud}
                >
                  Завантажити з хмари
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleSignOut}
                >
                  Вийти
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSignIn}
              style={{
                display: "flex",
                gap: "0.5rem",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <span>Хмарна синхронізація (опціонально):</span>
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={authEmailInput}
                onChange={(e) => setAuthEmailInput(e.target.value)}
                style={{ padding: "0.35rem 0.6rem" }}
              />
              <button type="submit" disabled={isSyncing}>
                Надіслати magic link
              </button>
            </form>
          )}
          {syncMessage && (
            <div style={{ width: "100%", fontSize: "0.9rem", color: "#94d2bd" }}>
              {syncMessage}
            </div>
          )}
        </div>
      </header>

      <main
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: "1.5rem",
          alignItems: "start",
        }}
      >
        <section
          style={{ padding: "1rem", border: "1px solid #444", borderRadius: 8 }}
        >
          <h2>1. Чеклист Legacy Challenges</h2>

          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginBottom: "0.75rem",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              style={{
                fontWeight: selectedCategory === "All" ? "bold" : "normal",
              }}
            >
              All
            </button>
            {ALL_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                style={{
                  fontWeight: selectedCategory === category ? "bold" : "normal",
                }}
              >
                {category}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Пошук челенджу..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.5rem",
              marginBottom: "0.75rem",
            }}
          />

          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {filteredChallenges.map((challenge) => {
              const checked = completedChallengeIds.includes(challenge.id);
              return (
                <li
                  key={challenge.id}
                  style={{
                    padding: "0.5rem 0",
                    borderBottom: "1px solid #333",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChallenge(challenge.id)}
                    />
                    <span>
                      [{challenge.category}] {challenge.title}
                      {challenge.requiresAlt ? " (Alt)" : ""}
                    </span>
                  </label>
                  <span>+{challenge.points}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          <section
            style={{
              padding: "1rem",
              border: "1px solid #444",
              borderRadius: 8,
            }}
          >
            <h2>2. Симулятор перків (ліміт {CHARACTER_PERK_SPEND_CAP})</h2>

            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                marginBottom: "0.75rem",
              }}
            >
              {builds.map((build) => (
                <button
                  key={build.id}
                  type="button"
                  onClick={() => setActiveBuildId(build.id)}
                  style={{
                    fontWeight:
                      build.id === activeBuild?.id ? "bold" : "normal",
                  }}
                >
                  {build.name}
                </button>
              ))}
              <button type="button" onClick={resetActiveBuild}>
                Скинути
              </button>
            </div>

            {activeBuild &&
              PERK_TREES.map((tree) => {
                const value = activeBuild.allocations[tree];
                const canIncrement =
                  summary.spentInBuild < CHARACTER_PERK_SPEND_CAP;

                return (
                  <div
                    key={tree}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.4rem 0",
                    }}
                  >
                    <span>{tree}</span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <button
                        type="button"
                        disabled={value <= 0}
                        onClick={() => adjustPerkRank(tree, -1)}
                      >
                        -
                      </button>
                      <strong>{value}</strong>
                      <button
                        type="button"
                        disabled={!canIncrement}
                        onClick={() => adjustPerkRank(tree, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}

            {summary.isOverCharacterSpendCap && (
              <p style={{ color: "#ff6b6b", marginTop: "0.5rem" }}>
                Витрачено більше балів, ніж зараз відкрито на акаунті (
                {summary.spendableCapPerCharacter}).
              </p>
            )}
          </section>

          <section
            style={{
              padding: "1rem",
              border: "1px solid #444",
              borderRadius: 8,
            }}
          >
            <h2>3. Калькулятор маршруту до мети</h2>

            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                flexWrap: "wrap",
                marginBottom: "0.75rem",
              }}
            >
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetPoints(preset)}
                  style={{
                    fontWeight: targetPoints === preset ? "bold" : "normal",
                  }}
                >
                  Ціль: {preset}
                </button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                gap: "1rem",
                flexWrap: "wrap",
                marginBottom: "0.75rem",
              }}
            >
              <label>
                <input
                  type="checkbox"
                  checked={allowAlts}
                  onChange={(e) => setAllowAlts(e.target.checked)}
                />{" "}
                Дозволити альтів
              </label>

              <select
                value={routeStrategy}
                onChange={(e) =>
                  setRouteStrategy(e.target.value as RouteStrategy)
                }
              >
                <option value="fastest">Найшвидший шлях</option>
                <option value="solo-friendly">Соло-орієнтований</option>
                <option value="leveling-first">Через прокачку</option>
              </select>
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                flexWrap: "wrap",
                marginBottom: "0.75rem",
              }}
            >
              {ALL_CATEGORIES.map((category) => (
                <label key={category} style={{ fontSize: "0.85rem" }}>
                  <input
                    type="checkbox"
                    checked={allowedCategories.includes(category)}
                    onChange={() => toggleAllowedCategory(category)}
                  />{" "}
                  {category}
                </label>
              ))}
            </div>

            {routePlan.isGoalAlreadyReached ? (
              <p>Ціль ({routePlan.targetPoints} балів) уже досягнуто!</p>
            ) : (
              <div>
                <p>
                  Потрібно ще: <strong>{routePlan.pointsNeeded}</strong> б.
                  (план покриває:{" "}
                  <strong>{routePlan.pointsCoveredByPlan}</strong> б.)
                </p>
                {!routePlan.isGoalAchievableWithFilters && (
                  <p style={{ color: "#f59f00" }}>
                    За поточних фільтрів не вистачає балів — увімкни альтів або
                    додаткові категорії.
                  </p>
                )}
                <ul>
                  {routePlan.recommendedChallenges.map((item) => (
                    <li key={item.id}>
                      [{item.category}] {item.title} (+{item.points})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;