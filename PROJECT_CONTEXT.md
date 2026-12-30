# Candela — Orthodox Companion App (Project Context)

> Read this file before writing any code. It defines the non-negotiable architecture, UX, cost, and quality rules for this project.

## 1. Mission & Non-Negotiable Rules
**Candela** is a 100% free, ad-free, offline-first Romanian Orthodox companion app (Calendar, Prayers, Bible, Candela Audio, Radio, Pomelnic, Confession Guide and other tools). What has shipped is listed in `ROADMAP.md` and `CHANGELOG.md`.

- **Cost:** $0/month permanently. Zero paid APIs, zero Firebase, no backend: the app is static files on shared hosting.
- **Privacy:** Zero authentication, zero user accounts, zero analytics/tracking. All personal data (Pomelnic, Confession Guide, Bookmarks, Notes, Preferences) stays strictly on-device (`localStorage` / `IndexedDB`).
- **Offline-First:** Must work 100% offline immediately after first load (PWA Service Worker precache + bundled JSON chunks).
- **Language:** All UI labels, calendar dates, prayers, and content MUST be in **Romanian with proper diacritics (`ă, â, î, ș, ț`)**. Plain words, no English or technical jargon in labels (*Oprire automată*, not *Sleep Timer*; *copie de siguranță*, not *Backup*); *offline* is accepted. Search boxes keep a short placeholder and put examples in the hint below the box.
- **Accessibility:** Many users are elderly. Large tap targets (min 44x44px, enforced by `tests/e2e/accessibility.spec.ts`), minimum UI text 14px (`text-xs`; never hard-code smaller sizes), high contrast in both themes, adjustable text size (`A- / A+` in the reader, and *Text în toată aplicația* in *Setări*, 100% to 150%, which scales the root font size; so use rem-based Tailwind sizes, never `px` for text, and check new screens at 150% too), and **NEVER** set `user-scalable=no` or `maximum-scale=1.0` in `<meta name="viewport">`.

---

## 2. Tech Stack & Infrastructure
- **Frontend:** React 18 + Vite 6 + TypeScript (strict) + Tailwind CSS 3.4 + `lucide-react`
- **PWA:** `vite-plugin-pwa` (Workbox `generateSW`, precaching static assets and JSON chunks)
- **Native Mobile:** Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`)
  - `appId`: `eu.qualiadept.candela`
  - `appName`: `Candela`
  - `android/` and `ios/` are gitignored and generated in GitHub Actions.
- **Audio & Radio:** MP3s served from the site (`https://candela.qualiadept.eu/audio/`, uploaded to Hostico by hand, not in git since 29 Dec 2026), indexed by `src/data/audio-prayers.json` and recorded (name, bytes, SHA-256) in `src/data/audio-manifest.json`; cached on demand; they are excluded from the APK and from the Workbox precache. The deploy checks every MP3 live before and after the FTP sync, which excludes `audio/`. Live radio via `hls.js` / HTML audio.
- **Testing:** five layers (Vitest unit + integration, Playwright e2e/offline/axe, security, Appium on Android); see `ROADMAP.md`. Run `bash scripts/check.sh` locally.
- **Hosting & CI/CD:**
  - Live Web/PWA: `https://candela.qualiadept.eu` (Hostico cPanel via FTPS GitHub Action + `public/.htaccess` SPA fallback)
  - Android APK: built and signed by GitHub Actions on every push to `main`, published with `downloads/version.json` (version, SHA-256, Romanian release note) for the in-app updater.
  - Releases: a user-visible change bumps `version` in `package.json` and adds a short Romanian note (1–3 plain sentences, warm tone) to `src/data/release-notes.json` and a section to `CHANGELOG.md`; the build fails without them. After the deploy, CI tags `v<version>` and publishes a GitHub Release with the CHANGELOG section. The web app shows the note once, in a *Ce este nou* card, on the first start after it updated itself (never on a new install; the last version seen stays in `localStorage`).
  - Deploys happen only from `main` and only after all five test layers pass.

---

## 3. Design System (Dual Theme)
Warm, quiet, reverent aesthetic inspired by traditional liturgical books — no flashy neon gradients or noisy animations.

The source of truth for colours and type sizes is `tailwind.config.js`; the values below mirror it.

- **Fonts (self-hosted in `public/fonts/`, declared in `src/fonts.css`; latin + latin-ext subsets from Fontsource, SIL OFL 1.1, licence files next to them; never load fonts from a CDN):**
  - Headings & Liturgical titles: `Playfair Display` (serif)
  - Body / Reading mode: `Lora` (serif, switchable with `Inter` sans-serif)
  - UI controls & labels: `Inter`
- **Type scale:** `text-xs` = 14px (smallest allowed), `text-sm` = 15px; Tailwind defaults above that. All of these are rem, so they grow with *Text în toată aplicația* (`appTextScale`, applied to `<html>` in `App.tsx`); only the reader text uses its own px size.
- **Theme 1 — Pergament (Default Light):**
  - Background: `#F7F3EA` (warm parchment, also `theme_color` in the manifest). The browser `theme-color` follows the theme chosen in the app (`src/services/themeColors.ts`; a test keeps it equal to both backgrounds).
  - Card / surface: `#FFFFFF` / `#EFE9DC`, border `#DFD6C3`
  - Primary text: `#241D18`, muted `#61564A`
  - Accent (Red Cross / Liturgical Bordeaux): `#8F1D21`
  - Secondary accent (Gold): `#9C7A3C`
- **Theme 2 — Nocturn (Dark Mode, ideal for evening prayers):**
  - Background: `#111214`
  - Card surface: `#181A1F`
  - Elevated surface: `#22252C`, border `#2F333D`
  - Primary text: `#ECE6DA`, muted `#A1A6B0`
  - Accent (Soft Bordeaux): `#F06A7B`
  - Secondary accent (Warm Gold): `#DFB664`

---

## 4. Navigation (4 Bottom Tabs)
1. **Azi (Calendar Ortodox):**
   - Current date, saints of the day, cross type (`red` = Cruce Roșie, `black` = Cruce Neagră, `blue` = Cruce Albastră, `none`), fasting rule (Post, Dezlegare la ulei și vin, Dezlegare la pește, Harți, Zi normală).
   - Expandable Sinaxar (life of the main saint) and daily patristic quote.
   - Toggle to full **Month Grid** view to browse any date/year.
2. **Rugăciuni (Carte de Rugăciuni):**
   - Categorized list (Dimineață, Seară, Împărtășanie, Acatiste, Paraclise, Diverse).
   - Diacritic-insensitive search (`sfantul` matches `Sfântul`).
   - Favorites & reusable `TextReader` component: one-row sticky toolbar (*Înapoi*, `A− / A+`, *Opțiuni*); the *Opțiuni* panel holds Serif/Sans, auto-scroll, keep screen on, offline voice and favourite (the theme switch is the one in the header, one per screen), each with a plain Romanian label and its state. Auto-scroll and voice show a visible stop button while they run.
3. **Biblie (Sfânta Scriptură):**
   - Hierarchy: `Testament (VT/NT) -> Book -> Chapter -> Verses`.
   - Text: the 1914 Synodal edition (public domain; Wikisource transcription via only.bible, CC BY-SA 4.0), light spelling update only. A chapter may have a heading `h` (verse 0 of the source: psalm titles, Estera 1, Plângerile 1), shown above verse 1 and never counted, numbered or bookmarked as a verse. Sources in `CREDITS.md`.
   - Lazy-loaded per-book JSON files to keep initial bundle tiny. Opening a book switches screens at once and shows *Se încarcă …* until the file arrives (*Încearcă din nou* if it fails); the 4 Gospels and the Psalms are cached in the background a few seconds after start (web only, skipped offline or with Save-Data; the APK bundles the whole Bible).
   - Save favorite verses + personal notes (stored in `IndexedDB`), plus "Continuă lectura" (resume last read chapter).
   - Bookmarks saved before 2.6.24 were saved on the 1988 text: `src/data/bible-verse-map-1988.json` (numbers only) says where their verse is in the 1914 text. A one-time card on *Biblie* and a line under each such bookmark say so; nothing is moved automatically.
4. **Mai multe (Utile & Setări):** Modul „În Biserică” on top, then four sections with compact rows: *Rugăciune personală* (Pravila, Pomelnic, Spovedanie, Jurnal), *Ascultă* (Radio, Candela Audio), *Calendar și tradiție* (Onomastici, Parastas, Nunți, Pelerinaje, Dicționar) and *Setări*. *Setări* also opens from the gear button in the header.
   - **Pomelnic:** Manage "Vii" and "Adormiți" lists strictly offline, with quick copy/share and reorder.
   - **Ghid de Spovedanie:** Categorized private checklist (stored locally), with optional simple PIN lock and a one-tap **"Șterge lista după spovedanie"** button with confirmation.
   - **Setări:** Theme (Pergament / Nocturn), default reading font size, daily local notification time (via `@capacitor/local-notifications` when running natively, graceful fallback on web), offline Bible download, JSON backup & restore, APK updates.
   - Also: Modul „În Biserică”, Radio Ortodox Live, Candela Audio, monasteries map, spiritual journal, Pravila & reading plans, Onomastici, Parastas calculator, days without weddings, Orthodox dictionary.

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
- `src/components/layout/` also holds `GlobalSearchModal.tsx`
- `src/components/reader/` — `TextReader.tsx`, `PrayersView.tsx`, `BibleView.tsx`, `InlinePrayerAudioBar.tsx`, `SearchBar.tsx`, `BookmarkModal.tsx`
- `src/components/tools/` — one view per tool in *Mai multe* (Pomelnic, Spovedanie, Setări, Radio, Candela Audio, Pelerinaje, Jurnal, Pravila, Onomastici, Parastas, Nunți, Dicționar)
- `src/components/audio/` — shared `AudioPlayerControls.tsx`
- `src/data/` — Static JSON datasets (split via Vite `manualChunks` / dynamic `import()`); Bible books live in `public/data/bible/` and load per book
- `src/services/` — calendar & lectionary, storage, audio (`audioCoordinator.ts`, `offlineAudioStore.ts`), radio, search, Bible loader, app updater, Android widget bridge
- `src/types/` — `orthodox.ts`
- `android-extras/` — native widget sources applied to the generated Android project by `scripts/apply-android-extras.mjs`

---

## 7. How Changes Are Made
- `main` is protected. Every change goes through a `feat/*` branch and a pull request, one commit per change, CI green before merge.
- A user-visible change bumps `version` in `package.json` (the in-app updater compares it with `downloads/version.json`).
- Automated test and review agents follow `AGENTS.md`; they do not change the repo.
- New external origins (scripts, fonts, APIs) need a deliberate CSP change in `public/.htaccess` and an update to the allow-list in `tests/e2e/security.spec.ts`.

