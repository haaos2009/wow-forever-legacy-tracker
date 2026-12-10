# WoW Forever — Legacy Points Tracker & Calculator

Вебзастосунок для відстеження прогресу **Legacy Points** у *WoW Forever*, планування маршруту до цільових порогів нагород та симуляції розподілу перків між персонажами з офлайн-режимом (`localStorage`) і хмарною синхронізацією на **Supabase**.

## Правила системи Legacy Points (базова модель)

- **65 випробувань** по **1 балу** кожне (65 балів максимум на акаунт).
- **Ліміт витрат перків на одного персонажа:** до **16 балів** у білді (`Professions`, `Adventure`, `Resourcefulness`).
- **Максимум з одного персонажа:** до **29 балів** (решта вимагає альтів/додаткових активностей).
- **Ключові пороги нагород:** **15**, **25**, **40** та **55** балів.

## Стек та архітектура

- **Frontend:** React, TypeScript, Vite
- **Стан та персистентність:** Zustand (`persist` у `localStorage`) + хмарна синхронізація (`src/store/syncSupabase.ts`)
- **База даних та авторизація:** Supabase PostgreSQL + Row Level Security (`user_progress`, `character_builds`)
- **Доменна логіка (`src/domain/`):**
  - `calcPoints.ts` — підрахунок балів, ліміту витрат на персонажа та наступної нагороди
  - `calcRoute.ts` — побудова рекомендованого списку випробувань під обрану ціль, стратегію (`fastest`, `solo-friendly`, `leveling-first`) та фільтри

## Локальний запуск

1. Встановити залежності:
   ```bash
   npm install
  
2. Створити файл .env.local (опціонально для хмарної синхронізації):

VITE_SUPABASE_URL=[https://your-project.supabase.co](https://your-project.supabase.co)
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key

3. Запустити сервер розробки:

Bash
npm run dev
Перевірити продакшн-збірку:

Bash
npm run build

---

###  Перевірка збірки, коміт та деплой на Vercel

1. У терміналі VS Code перевір збірку:
   ```bash
   npm run build