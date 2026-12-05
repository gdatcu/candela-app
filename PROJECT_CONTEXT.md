# Candela — Orthodox Companion App (Project Context)

> Read this file before writing any code. It defines the non-negotiable architecture, UX, cost, and quality rules for this project.

## 1. Mission & Non-Negotiable Rules
**Candela** is a 100% free, ad-free, offline-first Romanian Orthodox companion app (Calendar, Prayers, Bible, Pomelnic, Confession Guide).

- **Cost:** $0/month permanently. Zero paid APIs, zero Firebase, zero backend required for MVP.
- **Privacy:** Zero authentication, zero user accounts, zero analytics/tracking. All personal data (Pomelnic, Confession Guide, Bookmarks, Notes, Preferences) stays strictly on-device (`localStorage` / `IndexedDB`).
- **Offline-First:** Must work 100% offline immediately after first load (PWA Service Worker precache + bundled JSON chunks).
- **Language:** All UI labels, calendar dates, prayers, and content MUST be in **Romanian with proper diacritics (`ă, â, î, ș, ț`)**.
- **Accessibility:** Many users are elderly. Large tap targets (min 44x44px), high contrast, adjustable font size (`A- / A+`), and **NEVER** set `user-scalable=no` or `maximum-scale=1.0` in `<meta name="viewport">`.

---

## 2. Tech Stack & Infrastructure
- **Frontend:** React 18 + Vite 6 + TypeScript (strict) + Tailwind CSS 3.4 + `lucide-react`
- **PWA:** `vite-plugin-pwa` (Workbox `generateSW`, precaching static assets and JSON chunks)
- **Native Mobile:** Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`)
  - `appId`: `eu.qualiadept.candela`
  - `appName`: `Candela`
  - `android/` and `ios/` are gitignored and generated in GitHub Actions.
- **Testing:** `vitest` for pure logic (especially Orthodox Easter & fasting calculations).
- **Hosting & CI/CD:**
  - Live Web/PWA: `https://candela.qualiadept.eu` (Hostico cPanel via FTPS GitHub Action + `public/.htaccess` SPA fallback)
  - Android APK: Built automatically via GitHub Actions on push to `main`.

---

## 3. Design System (Dual Theme)
Warm, quiet, reverent aesthetic inspired by traditional liturgical books — no flashy neon gradients or noisy animations.

- **Fonts (Google Fonts):**
  - Headings & Liturgical titles: `Playfair Display` (serif)
  - Body / Reading mode: `Lora` or `Literata` (serif, switchable with `Inter` sans-serif)
  - UI controls & labels: `Inter`
- **Theme 1 — Pergament (Default Light):**
  - Background: `#FAF6EE` (warm parchment)
  - Card surface: `#FFFFFF` / `#F3ECE0`
  - Primary text: `#1F1B16`
  - Accent (Red Cross / Liturgical Bordeaux): `#8B1E24`
  - Secondary accent (Gold): `#B68D40`
- **Theme 2 — Nocturn (Dark Mode, ideal for evening prayers):**
  - Background: `#0B0C10`
  - Card surface: `#141720`
  - Elevated surface: `#1C202E`
  - Primary text: `#F1EFEA`
  - Accent (Soft Bordeaux): `#D1495B`
  - Secondary accent (Warm Gold): `#E5B85C`

---

## 4. Navigation & MVP Scope (4 Bottom Tabs)
1. **Azi (Calendar Ortodox):**
   - Current date, saints of the day, cross type (`red` = Cruce Roșie, `black` = Cruce Neagră, `blue` = Cruce Albastră, `none`), fasting rule (Post, Dezlegare la ulei și vin, Dezlegare la pește, Harți, Zi normală).
   - Expandable Sinaxar (life of the main saint) and daily patristic quote.
   - Toggle to full **Month Grid** view to browse any date/year.
2. **Rugăciuni (Carte de Rugăciuni):**
   - Categorized list (Dimineață, Seară, Împărtășanie, Acatiste, Paraclise, Diverse).
   - Diacritic-insensitive search (`sfantul` matches `Sfântul`).
   - Favorites & reusable `TextReader` component (`A- / A+`, Serif/Sans toggle, line height, theme toggle).
3. **Biblie (Sfânta Scriptură):**
   - Hierarchy: `Testament (VT/NT) -> Book -> Chapter -> Verses`.
   - Lazy-loaded per-book JSON files to keep initial bundle tiny.
   - Save favorite verses + personal notes (stored in `IndexedDB`), plus "Continuă lectura" (resume last read chapter).
4. **Mai multe (Utile & Setări):**
   - **Pomelnic:** Manage "Vii" and "Adormiți" lists strictly offline, with quick copy/share and reorder.
   - **Ghid de Spovedanie:** Categorized private checklist (stored locally), with optional simple PIN lock and a one-tap **"Șterge lista după spovedanie"** button with confirmation.
   - **Setări:** Theme (Pergament / Nocturn), default reading font size, daily local notification time (via `@capacitor/local-notifications` when running natively, graceful fallback on web).

---

## 5. Orthodox Calendar Rules (`src/services/orthodoxCalendar.ts`)
- **Orthodox Easter (Paștele Ortodox):** MUST use the **Julian calendar Meeus algorithm converted to Gregorian** (+13 days for 1900–2099), NEVER the Western/Gregorian Easter formula.
  - Verified test dates: `2024-05-05`, `2025-04-20`, `2026-04-12`, `2027-05-02`, `2028-04-16`, `2029-04-08`, `2030-04-28`.
- **Data Model:**
  - `src/data/calendar-fixed.json`: Keyed by `"MM-DD"` (366 entries) with `saints[]`, `cross`, optional `fastingOverride`, `synaxarion`.
  - `src/data/calendar-movable.json`: Keyed by `easterOffset` (days relative to Orthodox Easter, e.g., `-48` Postul Mare, `-7` Florii, `0` Paști, `39` Înălțarea, `49` Rusalii).
- **Fasting Logic:** Combine fixed major fasts (Postul Crăciunului Nov 15–Dec 24, Postul Sfinților Apostoli, Postul Adormirii Maicii Domnului Aug 1–14), movable fasts (Postul Mare), weekly Wednesdays & Fridays, and **Harți** (fast-free weeks: Crăciun–Bobotează, Săptămâna Luminată, Săptămâna după Rusalii, Săptămâna Vameșului și Fariseului).

---

## 6. Folder Structure
- `src/components/layout/` — `BottomNav.tsx`, `Header.tsx`, `ThemeToggle.tsx`
- `src/components/calendar/` — `TodayCard.tsx`, `MonthGrid.tsx`, `CrossBadge.tsx`
- `src/components/reader/` — `TextReader.tsx`, `SearchBar.tsx`, `BookmarkModal.tsx`
- `src/components/tools/` — `PomelnicManager.tsx`, `ConfessionGuide.tsx`, `SettingsView.tsx`
- `src/components/audio/` — Reserved for Phase 2 (Audio Prayers, Psaltire audio, Radio Trinitas/Doxologia HLS)
- `src/data/` — Static JSON datasets (split via Vite `manualChunks` / dynamic `import()`)
- `src/services/` — `orthodoxCalendar.ts`, `localStore.ts`, `notifications.ts`, `textSearch.ts`
- `src/types/` — `orthodox.ts`

---

## 7. Phase 2 (Out of Scope for MVP — Do Not Build Yet)
- Audio player with Sleep Timer, `MediaSession`, `-15s / +30s`, and offline audio caching in IndexedDB (adapted from `a-fost-odata`).
- Live Orthodox Radio streaming via `hls.js`.
- Churches & Monasteries map.

