# Changelog

All notable changes to Candela. Versions follow `version` in `package.json`, which also drives the in-app update prompt. Dates are when the change reached `main`.

## 2.6.13 (27 Dec 2026)
### Accessibility
- Minimum UI text size raised to 14 px (labels 15 px) across the app; hard-coded 10–11 px text removed.
- Every button, link, tab and toggle is at least 44 x 44 px, including the prayer filter chips, the Citit/Cântat switch, the audio controls, the Bible toolbar, Pomelnic row actions and the reader's table of contents.
- The share button on the patristic quote now reads "Distribuie".
- The date on *Azi* omits the year when it is the current year, so it fits on one line on a phone.
- Long titles in the rule's table of contents and the audio file details now wrap instead of being cut off.
- New end-to-end test: every visible control on Azi, Rugăciuni, the morning rule reader, Biblie and Mai multe must be at least 44 x 44 px.

## 2.6.12 (27 Dec 2026)
- Candela Audio: sung (*Cântat*) recordings for 4 Communion prayers.

## 2.6.5 – 2.6.11 (27 Dec 2026)
- Candela Audio: read (*Citit*) recordings for 27 more prayers, including the full Akathists of the Lord Jesus Christ and of Saint Nicholas and the Paraclesis of the Mother of God.
- Sung (*Cântat*) recordings for 5 morning and 4 evening prayers.

## 2.6.0 – 2.6.4 (27 Dec 2026)
- Read and sung versions for all 8 prayers of the morning and evening rules.
- Written prayers and their recordings are linked both ways; Candela Audio plays inline inside the rules, with one playback coordinator so only one source plays at a time.
- Unified audio player controls; clearer auto-scroll button.
- Psalm 50 (sung) re-recorded as a Byzantine male choir.

## 2.5.0 – 2.5.3 (26–27 Dec 2026)
- Audio player renamed to Candela Audio, with category filters, continuous playback, repeat and sleep timer.
- 6 new read recordings; first sung recording (Psalm 50).
- Android: MP3s are no longer bundled in the APK; they stream from candela.qualiadept.eu and can be cached on demand.
- The app returns to the Candela name (interface, manifest, updater, Android widget and splash).

## 2.4.0 – 2.4.1 (8 Dec 2026)
- First integrated audio player with read and sung recordings of Tatăl Nostru and Lumină lină.

## 2.3.0 (8 Dec 2026)
- Temporary rebrand to *Pravila* (splash screen, domain and APK updater). Reverted in 2.5.

## 2.2.0 – 2.2.1 (7 Dec 2026)
- Audio prayers with one-tap offline caching in IndexedDB and links to official Orthodox audio archives.
- Synthesized TTS recordings removed again in 2.2.1, keeping the human-read archives and the personal offline MP3 library.

## 2.1.0 (6 Dec 2026)
- Temporary rebrand to *Rânduiala* with a new emblem, palette, icons and splash. Reverted in 2.5.

## 2.0.0 – 2.0.1 (6 Dec 2026)
- Apostolul și Evanghelia zilei on *Azi*, with a link to the exact Bible chapter.
- Global search across calendar, prayers, Bible books, dictionary and monasteries.
- Private spiritual journal with tags, search and Markdown export.
- Structured morning, evening and Communion rule sequences, and a collapsible table of contents in the reader.

## 1.4.0 (6 Dec 2026)
- Map of 25 Romanian monasteries and cathedrals, with pilgrimage bookmarks and a visited list.
- Android home-screen widget with the saint of the day, cross type and fasting rule.

## 1.3.0 (6 Dec 2026)
- Live Orthodox radio (Trinitas, Doxologia, Renașterea, Reîntregirea and custom HTTPS streams) with lock-screen controls, mini-player and sleep timer.
- Audio prayers and Psalter audio with -15 s / +30 s, speed control and an optional offline cache.

## 1.2.0 (6 Dec 2026)
- "În Biserică" mode (dark theme and screen kept on), auto-scroll, offline text-to-speech, a large-readability preset, shareable quote cards and an Orthodox dictionary of 40 terms.
- Local backup and restore as a JSON file.

## 1.1.0 (6 Dec 2026)
- Memorial (parastas) calculator, name days, days without weddings, daily prayer rule and reading plans, Android splash screen.

## 1.0.0 (5–6 Dec 2026)
- Full 366-day Orthodox calendar with 60 patristic quotes.
- Prayer book of 36 prayers in 6 categories, including full Akathists, the Paraclesis and the Divine Liturgy.
- Bible in 80 books and the Psalter in 20 kathismata, with an offline pack manager.
- Pomelnic, confession guide, settings, PWA and signed Android APK with self-hosted updates.
- Five-layer test and release pipeline (unit, integration, end-to-end and accessibility, security, Android).
