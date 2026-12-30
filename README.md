# Candela

**Calendar ortodox, carte de rugăciuni și Sfânta Scriptură, gratuit, fără reclame și utilizabil offline.**

Candela is a free, ad-free Romanian Orthodox companion app. It works as a web app (PWA) at **[candela.qualiadept.eu](https://candela.qualiadept.eu)** and as a signed Android APK. All content and the whole interface are in Romanian.

The app is built for everyday prayer and for older users in particular: large text and tap targets, two calm themes for day and evening, and no account, no login and no tracking.

## Screenshots

Taken from the live app (version 2.6.25, 29 December 2026) at phone width (390 px). *Pergament* is the day theme and *Nocturn* the evening theme; the moon / sun button in the header switches between them.

<table>
<tr>
<td align="center" width="33%"><img src="docs/screenshots/azi.png" width="234" alt="Tab-ul Azi: sfinții zilei, rânduiala postului și lecturile zilei"><br><sub><b>Azi</b>: saints, fasting rule and the day's readings</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/calendar-lunar.png" width="234" alt="Calendar lunar pe decembrie 2026, cu tipul de cruce și postul pentru fiecare zi"><br><sub><b>Calendar lunar</b>: cross type and fasting for every day</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/rugaciuni.png" width="234" alt="Tab-ul Rugăciuni: căutare, categorii și rânduieli complete"><br><sub><b>Rugăciuni</b>: search, categories and complete rule sequences</sub></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/screenshots/rugaciune-nocturn.png" width="234" alt="Psalmul 50 în cititor, tema Nocturn, cu Candela Audio"><br><sub><b>Reader</b> (Nocturn): Psalmul 50 with Candela Audio</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/biblie-nocturn.png" width="234" alt="Evanghelia după Ioan, capitolul 1, tema Nocturn"><br><sub><b>Biblie</b> (Nocturn): Ioan 1, 1914 Synodal text</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/mai-multe.png" width="234" alt="Tab-ul Mai multe: modul În Biserică, pravila, pomelnic, spovedanie, jurnal"><br><sub><b>Mai multe</b>: În Biserică mode, prayer rule, pomelnic and more</sub></td>
</tr>
</table>

## Features

| Tab | What it offers |
|---|---|
| **Azi** | Orthodox calendar for every day of the year: saints, cross type (red, black, blue), fasting rule, synaxarion, the day's Apostol and Evanghelie with a link into the Bible, a patristic quote that can be shared as an image, and a month view for any year. |
| **Rugăciuni** | A prayer book of 36 prayers in 6 categories (Dimineață, Seară, Împărtășanie, Acatiste, Paraclise, Liturghie și diverse), complete morning and evening rule sequences, favourites and diacritic-insensitive search. |
| **Biblie** | The Bible in 80 books (Old and New Testament, the 1914 Synodal edition, in the public domain) and the Psalter in 20 kathismata, loaded per book, with bookmarks, notes and "Continuă lectura". |
| **Mai multe** | Pomelnic (living and departed), private confession checklist with optional PIN, spiritual journal, daily prayer rule and reading plans, name days, memorial (parastas) calculator, days without weddings, Orthodox dictionary (40 terms), a map of 25 monasteries and cathedrals, live Orthodox radio, Candela Audio and settings with backup and restore. |

Across the app:
- **Candela Audio:** read recordings (*Citit*) for 35 prayers and sung versions (*Cântat*) for all 35, with speed control, -15 s / +30 s, sleep timer, lock-screen controls and an optional offline cache.
- **Reader:** adjustable font size, serif or sans-serif text, auto-scroll, keep-screen-on, offline text-to-speech and a "În Biserică" mode.
- **Global search** across saints, prayers, Bible books, monasteries and dictionary terms, with exact names first and results grouped by type.
- **Android home-screen widget** with the saint of the day, the cross type and the fasting rule.

## Privacy

- No accounts, no login, no analytics and no advertising.
- Personal data (pomelnic, confession list, journal, bookmarks, preferences) is stored only on the device, in `localStorage` and `IndexedDB`. It can be exported and imported as a JSON backup from Settings.
- Network use is limited to the app's own server (app files, fonts, audio, Bible books on first open) and the radio streams the user chooses to play. The fonts (Inter, Lora, Playfair Display, SIL Open Font License) are served by the app itself, so no request goes to Google or any other third party by default.
- The site is HTTPS only (redirect and HSTS) and sends a strict Content-Security-Policy and related security headers (`public/.htaccess`).

## Install

**On a phone or computer (PWA).** Open [candela.qualiadept.eu](https://candela.qualiadept.eu) in the browser and choose *Add to Home Screen* (Android, Chrome) or *Share → Add to Home Screen* (iPhone, Safari). After the first visit the app works offline; the Bible books and audio are cached the first time they are opened, or all at once with *Descarcă toată Biblia offline* in Settings.

**Android APK.** Download [candela-latest.apk](https://candela.qualiadept.eu/downloads/candela-latest.apk) and allow installs from the browser when Android asks. The current version and the file's SHA-256 checksum are published in [version.json](https://candela.qualiadept.eu/downloads/version.json); the app checks this file and offers updates itself. Audio is not bundled in the APK: it streams from the site and can be saved for offline use.

## Development

Requirements: Node.js 22 and npm.

```bash
npm ci
npm run dev            # local dev server
npm test               # Vitest: unit, data integrity, integration, static security
npm run build          # type check + production build into dist/
npm run test:e2e       # Playwright against the built app (run npm run build first)
bash scripts/check.sh  # the same checks CI runs before a merge (add "full" for mobile too)
```

The Android project is generated in CI with Capacitor (`npx cap add android`) and is not kept in git.

### Quality pipeline

Every pull request runs `.github/workflows/release-pipeline.yml`, a five-layer gate:

1. **Unit and data integrity** (Vitest): Orthodox Easter and fasting rules, search, storage, and schema and diacritics checks across all calendar days, prayers, quotes and Bible files.
2. **Component integration** (Vitest + Testing Library).
3. **End-to-end, offline and accessibility** (Playwright + axe): desktop and mobile viewports, a real offline reload, WCAG checks and a 44 x 44 px tap-target check.
4. **Security and privacy:** zero-tracking network assertions, XSS resilience, `npm audit` and the security headers.
5. **Android** (Appium + WebdriverIO on an emulator) against the built APK.

Only `main` is deployed, and only after all five layers pass: the web app goes to Hostico over FTPS, and the signed APK and `version.json` go to `downloads/`.

To keep the gate fast, the Android layer caches the Gradle downloads and build outputs and a booted emulator snapshot between runs (`actions/cache`). The checks are the same; a run after the first one only skips the downloads and the emulator cold boot. The prayer recordings (102 MP3s, about 340 MB) are not in the repository: they are served from Hostico (`https://candela.qualiadept.eu/audio/`) and `src/data/audio-manifest.json` records each file's name, size and SHA-256. The unit job fails if an audio file is committed, the FTP sync excludes `audio/` so it never deletes them, and the deploy checks every MP3 on the live site (audio/mpeg, exact size, the CORS header the Android app needs) before and after the sync. How to add or replace a recording: [`src/components/audio/README.md`](src/components/audio/README.md).

The Android layer starts at once (it builds the web app itself and checks that its build matches the unit job's, file for file), every job has a time limit, the Appium spec gets one retry in a fresh app session, and each FTP upload one retry after a connection error.

**Test once, ship what was tested.** After a merge, `scripts/tested-build.mjs` looks for the green pull-request run that tested exactly the merge commit's tree (GitHub tests a PR as its merge into `main`) with a signed APK and a build number newer than anything that can be live (the latest successful run on `main`, or `version.json` when the site answers with JSON). If there is one, the run on `main` skips the five layers and deploys that run's web app and APK, then checks the live site as always (about 1.5 min from merge to live instead of about 6). If `main` moved in between, or anything is in doubt, the full pipeline runs. The lookup and the deploy have read-only access to the repository's runs and artifacts.

### How changes are made

`main` is protected: every change goes through a `feat/*` branch and a pull request, with one commit per change and CI green before merge. A user-visible change bumps `version` in `package.json`, which drives the in-app update prompt, and adds a short Romanian note to `src/data/release-notes.json` (shown in that prompt, and once in a *Ce este nou* card after the web app updates itself) and a section to `CHANGELOG.md`. After a successful deploy, CI tags `v<version>` and publishes a [GitHub Release](https://github.com/gdatcu/candela-app/releases). Automated reviewers follow [`AGENTS.md`](AGENTS.md).

## Project structure

```
src/
  components/   calendar, reader, tools, audio, layout
  data/         calendar, prayers, quotes, dictionary, monasteries, radio, audio index
  services/     Orthodox calendar, lectionary, storage, audio, radio, search, updater
  types/
public/
  data/bible/   one JSON file per Bible book
  audio/        not in git: the MP3s are served from Hostico (src/data/audio-manifest.json)
android-extras/ native widget sources copied into the generated Android project
docs/           screenshots/ for this README (PNG, 468 x 914 px)
tests/          e2e (Playwright), security, appium
scripts/        icon generation, Android extras, agent and CI check scripts
```

## Documentation

- [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md): product rules, design system and calendar rules
- [`ROADMAP.md`](ROADMAP.md): what has shipped and what is planned
- [`CHANGELOG.md`](CHANGELOG.md): changes by version
- [`AGENTS.md`](AGENTS.md): rules for automated test and review agents

## License

The source code is licensed under the **GNU General Public License v3.0** ([`LICENSE`](LICENSE)). You may use, study, change and share it; versions you distribute must stay under the same license and include their source.

The content is **not** covered by this license: the Bible text, prayer texts, synaxaria, patristic quotes, audio recordings, radio streams and monastery information keep their own terms. Their sources and owners are listed in [`CREDITS.md`](CREDITS.md).

## Author

Built and maintained by [George Datcu](https://georgedatcu.com) as part of [QualiAdept](https://qualiadept.eu).
