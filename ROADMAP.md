# Candela — Product Roadmap & Quality Architecture

> 100% free ($0/month permanently), ad-free, privacy-first (no accounts/tracking), offline-first Romanian Orthodox companion app.

---

## 5-Layer Test & Security Architecture (Foundation)
Every milestone is gated by an automated 5-layer quality pyramid:
1. **Unit & Data Integrity (`Vitest` + Coverage):** Orthodox Easter & fasting rules, diacritic-insensitive search, `localStore` persistence, and strict schema/diacritics validation across all 366 calendar days, prayers, quotes, and Bible files.
2. **Component Integration (`Vitest` + `@testing-library/react`):** Multi-component flows (navigation, theme toggle, Pomelnic CRUD, Confession Guide PIN/wipe, Prayer reader, Bible bookmarks).
3. **Web/PWA E2E, Offline & Accessibility (`Playwright` + `@axe-core/playwright`):** Production build tests across desktop & mobile viewports, real Service Worker offline reload tests, WCAG contrast/ARIA checks, viewport zoom checks, and `>= 44x44px` touch target verification.
4. **Security & Privacy (`Playwright` + Static `Vitest` + `npm audit`):** Zero-tracking network assertions, XSS/injection resilience, corrupted storage recovery, zero `dangerouslySetInnerHTML`/`eval`, and strict `.htaccess` security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
5. **Mobile Native E2E (`Appium 2` + `WebdriverIO` + `UiAutomator2`):** Capacitor Android WebView tests against `app-debug.apk` verifying launch, 4-tab navigation, and local persistence across app restarts.

---

## v1.0 — Complete Offline Core & Branding
- [x] **Step 0:** 5-Layer Test Suite & CI Quality Gates
- [x] **Step 1:** Full 366-day Orthodox Calendar (`src/data/calendar-fixed.json`) + 60+ Patristic Quotes + automated data-integrity tests
- [x] **Step 2:** Complete Prayer Book (all 6 categories incl. `diverse`, full *Acatiste*, *Paraclise*, *Rânduiala Sfintei Împărtășanii*, and *Sfânta Liturghie*)
- [x] **Step 3:** Full Romanian Orthodox Bible (compact lazy-loaded per-book JSON + **Psaltirea pe 20 Catisme** + 1-tap Offline Pack Manager in Settings)
- [x] **Step 4:** Refined Candela Icons (`icon.svg`, `192x192`, `512x512` maskable, `apple-touch-icon.png`)

## v1.1 — Smart Liturgical Tools & Personal Flows
- [x] **Parastas / Pomeniri Calculator** (3/9/40 days, 3/6/9 months, 1 yr, 7 yrs + copy schedule)
- [x] **Onomastici (Name Days) Tracker** with Today screen reminders for family & friends
- [x] **Liturgical Info Cards:** **Zile fără nunți** canonical checker & annual periods, plus Upcoming Red Cross Feast countdown
- [x] **Pravila Zilnică** (custom daily prayer checklist) + **Reading Plans** (*Psaltirea în 20 zile*, *NT în 90 zile*)
- [x] **Android Extra Polish:** Candela launcher icons + custom warm-parchment **Splash Screen** (`splash.png`)

## v1.2 — Modern Reader, Accessibility & "Church Mode"
- [x] **Modul „În Biserică”:** 1-tap Nocturn dark mode + Keep Screen Awake (`Wake Lock API`) + quick shortcuts (*Rugăciuni/Liturghie*, *Biblie*, *Ieși*)
- [x] **Gentle Auto-Scroll** + **Offline Voice Reader (TTS)** (`0 MB`, native Romanian speech synthesis)
- [x] **Mod Lizibilitate Mare:** 1-tap accessibility preset for elderly users
- [x] **Shareable Image Cards:** export patristic quotes as clean Parchment/Nocturn PNG cards for WhatsApp
- [x] **Dicționar Ortodox offline** (40 liturgical & theological terms with diacritic-insensitive search)
- [x] **1-Tap Local Backup & Restore (`.json`)** (includes Preferences, Bookmarks, Pomelnic, Onomastici, Parastas & Pravila)

## v1.3 — Audio & Live Orthodox Radio
- [x] **Live Orthodox Radio (`hls.js`):** Radio Trinitas, Doxologia, Renașterea, Reîntregirea + custom HTTPS streams with lock-screen controls (`MediaSession`), persistent mini-player, and Sleep Timer
- [x] **Audio Prayers & Psaltire Audio:** `-15s / +30s`, speed control, offline Romanian voice playback across Prayers & 20 Catisme, plus opt-in IndexedDB MP3 offline cache

## v1.4 — Pilgrimage & Native Android
- [x] **Churches & Monasteries Map** (25 Romanian monasteries & cathedrals, offline interactive map, OpenStreetMap & geo navigation, patron saints & pilgrimage bookmarks/visited tracker)
- [x] **Android Home Screen Widget** (native `CandelaWidgetProvider` + `CandelaWidgetPlugin` displaying today's saint, cross badge & fasting rule)

## v2.0 — Complete Liturgical Experience & Performance
- [x] **Apostolul și Evanghelia Zilei:** daily Orthodox Lectionary readings directly on the *Azi* screen with 1-tap deep-linking into the exact Bible book & chapter
- [x] **Căutare Globală Unificată:** instant diacritic-insensitive offline search from the header across all 366 calendar days, 36 prayers, 80 Bible books, 40 dictionary terms, and 25 monasteries
- [x] **Jurnal Duhovnicesc Privat:** 100% on-device spiritual reflection journal with tags, search, and Markdown export
- [x] **Bundle & Code-Splitting Optimization:** lazy-loaded audio prayer categories for fast initial load

## v2.5–2.6 — Candela Audio
- [x] **Candela Audio:** library with category filters, continuous playback, repeat and sleep timer; read (*Citit*) recordings for 35 prayers and sung (*Cântat*) versions for 21 (all 35 since v2.6.16)
- [x] **Inline audio in the prayer rules**, linked both ways with the written prayers, and one playback coordinator for audio, radio and text-to-speech
- [x] **Lighter APK:** MP3s stream from the site and are cached on demand instead of being bundled

## v2.6.13 — Accessibility pass
- [x] Minimum UI text 14px and 44x44px tap targets across the app, enforced by an end-to-end test

## v2.6.14–2.6.16 — Candela Audio: every prayer sung
- [x] Multi-part playback (v2.6.14): long recordings in named parts that play one after another, with *Partea n/N*, a list of the parts and offline saving of every part
- [x] Sung (*Cântat*) versions for all 35 prayers: 7 more in v2.6.14; 3 more and the *Paraclisul Maicii Domnului* in 7 parts in v2.6.15; the *Sfânta Liturghie* and the akathists of the Lord Jesus Christ and of Saint Nicholas (15 parts each) in v2.6.16

## v2.6.17 — Privacy and security headers
- [x] Self-hosted fonts (no third-party requests by default), HTTPS redirect and HSTS, CORS limited to the Android app

## v2.6.18 — Security headers live
- [x] `.htaccess` reaches the server (the CI artifact had dropped dotfiles), checked after every deploy

## v2.6.19 — Reader toolbar
- [x] Reader toolbar on one row (*Înapoi*, A−, A+, *Opțiuni*), with a plain label and state for every control and a visible stop button for auto-scroll and voice

## v2.6.20 — Content polish
- [x] Plain Romanian labels (no *Sleep Timer*, *Backup*, *buchet cap-coadă*), short search placeholders with examples below the box, one step count per Rânduială, one theme switch, browser bar colour that follows the chosen theme

## v2.6.21 — Mai multe and search
- [x] *Mai multe* in four sections (Rugăciune personală, Ascultă, Calendar și tradiție, Setări) with compact rows, and *Setări* one tap away from the header
- [x] Global search ranks exact names first and groups results by type (Sfinți, Rugăciuni, Biblie, Mănăstiri, Dicționar); monasteries and dictionary terms open their own screen
- [x] Loading message (and *Încearcă din nou* on failure) when a Bible book opens; the 4 Gospels and the Psalms are cached in the background

## v2.6.22 — Text size for the whole app
- [x] *Text în toată aplicația* (A− / A+ in *Setări*, 100% to 150%): menus, buttons, the calendar and every *Mai multe* screen grow together; *Mod Lizibilitate Mare* also sets at least 125%. The reader keeps its own A− / A+
- [x] Pomelnic: each name on its own row with the 4 actions below it, and *Adaugă* on its own row
- [x] The tap-target test also measures text boxes, selects, date pickers and text areas, and covers every *Mai multe* screen; a second test checks every screen at 150% for sideways scrolling

## v2.6.23 — Release notes
- [x] A short Romanian note for every version, shown in the update prompt; a git tag and a GitHub Release for every version, published by CI after a successful deploy

## Docs — Credits
- [x] Credits and sources page (`CREDITS.md`): Bible edition, prayers, calendar, quotes, audio (ElevenLabs, Suno), radio stations, monasteries, fonts, software

## v2.6.24 — Bible: the 1914 Synodal edition
- [x] The Bible text is the public-domain 1914 Synodal edition (Wikisource transcription, only.bible), with a light spelling update; psalm titles shown above verse 1

## v2.6.25 — Calendar lunar on narrow phones
- [x] Day cells at least 44 px wide at 100% on 360-375 px phones (px padding, no column gap), full-size *Azi* button in the month header; *Calendar lunar* added to the tap-target tests at 100% (360 and 375 px) and 150%

## v2.6.26 — Bible chapter buttons
- [x] No *Cap. 0* button on chapter 1 and no button past the last chapter (also in the *Psaltire*); one-chapter books show no chapter buttons

## v2.6.27 — Ce este nou
- [x] After a silent web update, a one-time *Ce este nou* card with the new version's Romanian note: not on a new install, once per version, the last version seen kept on the device only

## v2.6.28 — Bookmarks from the 1988 Bible
- [x] A one-time notice on *Biblie* for bookmarks saved before 2.6.24 whose verse has another number in the 1914 text, and a line under each one with the verse where it probably is now (verse map 1988 → 1914, numbers only)

## v2.6.29 — Bible chapter buttons across books
- [x] On a book's first/last chapter the previous/next buttons open the previous book's last chapter or the next book's first (canon order, one-chapter books included; nothing before Facerea 1 or after Apocalipsa 22); the *Psaltire* keeps its own ends

## v2.6.30 — Large text on narrow phones (Biblie, Setări)
- [x] At 125-150% text on a 360 px phone the previous/next chapter buttons wrap to two rows (next one on the right) instead of sticking out of the reader card, and the daily-notification rows in *Setări* wrap instead of widening the page; e2e check at 360 px and 150%

## v2.6.31 — Large text on narrow phones (every screen)
- [x] Every screen measured at 360 px with 137,5% and 150% text; *Azi*, *Pomelnic*, *Ghid de Spovedanie*, *Jurnal*, *Harta Mănăstirilor* and *Setări* rows wrap instead of sticking out of their card; e2e check of every screen at 360 px for both sizes (wider than the screen, or past its card)

## v2.6.32 — Large text on narrow phones (screens with saved data)
- [x] Screens with saved data measured at 360 px with 137,5% and 150% text (and the audio bar at 100%): the reader's *Candela Audio* bar, the audio player controls, editing a *Pomelnic* name and the selected monastery on the map now wrap instead of sticking out; e2e check with seeded data (Pomelnic, Spovedanie with a PIN, Jurnal, Onomastici, Parastas, Harta, radio, audio bar, search)

## v2.6.33 — Bible verse rows (desktop and Pixel 5 widths)
- [x] Bible chapters, Matei 2, *Semne de carte* and the reader with *Cuprins* open measured at 1280 and 393 px with 137,5% and 150% text (nothing past the screen or a card); the whole verse row is now the tap target (a one-line verse was 32 px tall); the 150% e2e check on both profiles covers those screens

## v2.6.34 — Tap targets in the large-text sweeps
- [x] Every screen of the 360 px sweep and the saved-data walk (360, 393 and 1280 px) measured at 137,5% and 150% text for targets under 44 px: the *Calendar lunar* day cells and Bible chapter buttons on 360 px, the *Calculator Parastas* delete button, the reader audio bar's parts and time line, and the radio volume and site link are now at least 44 px; the large-text e2e checks also check tap targets (the *Calendar lunar* day cells at 150% on 360 px stay the accepted exception)

## v2.6.35 — Rugăciuni & Psaltire Audio tap targets
- [x] The *Rugăciuni & Psaltire Audio* player shown playing and measured at 1280, 393 and 360 px with 100%, 137,5% and 150% text: the time slider, the *1x* speed button and the part buttons in the list are now at least 44 px; the reader audio bar's time line no longer reaches into *Controale* when it wraps; the saved-data e2e walk covers the screen

## v2.6.36 — Slider boxes at every text size
- [x] The 44 px boxes of the Audio screen's time slider, the reader audio bar's time line and the radio volume use rem margins like their rem height, so with 137,5% and 150% text their rows no longer grow (measured at 1280, 393 and 360 px: rows 4,75-12 px shorter, 100% unchanged); the 2.6.35 text about the player's height is corrected

## v2.6.37 — Full saints' lives, January
- [x] *Citește viața întreagă* on *Azi* opens the full life of the day's saint or feast in the prayers' reader, with its sources and *Semnalează o greșeală*; January's 31 lives are written fresh from facts two sources agree on, each claim listed with its sources, checked by a data-integrity test, cached for offline use

## v2.6.38 — Full saints' lives, February
- [x] February's 29 lives (29 February included), written and checked by the same rules as January; January's fact claims all in English

## v2.6.39 — Full saints' lives, March
- [x] March's 31 lives (Buna Vestire, the Forty Martyrs and the Synaxis of the Archangel Gabriel included), written and checked by the same rules as January and February

## v2.6.40 — Full saints' lives, April
- [x] April's 30 lives (St George, St Calinic of Cernica, St Sava of Buzău and the other Romanian saints of the month included), written and checked by the same rules as January to March

## v2.6.41 — Full saints' lives, May
- [x] May's 31 lives (Sts Constantine and Helen, St John the Evangelist and the Romanian saints of the month included), written and checked by the same rules as January to April

## v2.6.42 — Full saints' lives, June
- [x] June's 30 lives (the Nativity of St John the Baptist, Sts Peter and Paul, the Twelve Apostles and the Romanian saints of the month included), written and checked by the same rules as January to May

## v2.6.43 — Azi button labels and the logo
- [x] The Azi button says what it opens (*Citește despre praznic*, *Citește istoria zilei*, *Citește viețile sfinților*, *Citește viața întreagă*), checked on every day of the fixed calendar; the reader names the day's calendar lines it does not tell yet; the logo and the name open Azi on today's date
- [x] Next, before July (George, 1 Jan 2027): the other saints of January to June, so every calendar line of each day is told (68 lines on 65 days): done in 2.6.44 and 2.6.45

## v2.6.44 — The day's other saints, January and February
- [x] Every calendar line of each day of January and February is told: the 40 lines not told yet have their own sections after the day's life, written and checked by the same rules as the lives
- [x] March to June in 2.6.45

## v2.6.45 — The day's other saints, March to June
- [x] Every calendar line of each day of January to June is told; 2 May's second line corrected to St Athanasius III Patelarios
- [x] July in 2.6.46, telling every calendar line from the start

## v2.6.46 — Full saints' lives, July
- [x] July's 31 pages tell every calendar line of the day from the start (56 lines), written and checked by the same rules as January to June; 23 July's second line corrected to Sts Apollinaris, Vitalis and Valeria
- [ ] August to December, one month per PR, each telling every calendar line from the start, then the movable feasts (Triod, Easter, Penticostar)

## v2.6.47 — „În această pagină”
- [x] A page that tells several calendar lines names them under the title, each linked to its part (`saintStarts` in the month files); the Azi button says „Citește viețile sfinților” on those days

## v2.6.48 — Lives always revalidated
- [x] `Cache-Control: no-cache` for `data/lives/MM.json`, so corrections reach every browser at once; clearer underline for the „În această pagină” links

## v2.6.49 — „Pe această zi”
- [x] A card on Azi with one event of the day from the history of the Church or of Romania, with sources, offline after one visit: 195 of 366 days
- [ ] The other 171 days (all of September), balanced 40-60% per month

## Audio outside git (29–30 Dec 2026)
- [x] The MP3s are served from the site only, listed with size and SHA-256 in `src/data/audio-manifest.json` and checked live before and after every deploy; since 30 Dec they are also gone from the git history
