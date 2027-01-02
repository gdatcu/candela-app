# Changelog

All notable changes to Candela. Versions follow `version` in `package.json`, which also drives the in-app update prompt. Dates are when the change reached `main`. Each version also has a short Romanian note in `src/data/release-notes.json`, which the update prompt shows; the section below becomes the text of the version's GitHub Release.

## 2.6.49 (2 Jan 2027)
### „Pe această zi”: an event of the day from the history of the Church or of Romania
- George, 2 Jan 2027 (feedback he received): a historical fact or event of the day, from Romanian history or the Romanian Orthodox Church, both equally. Azi has a new card „Pe această zi” between the readings and „Cuvânt de folos” (`HistoryOfDay.tsx`): the event's title, day and year (with „după calendarul de atunci” when the date is old style), 1-3 short paragraphs, „Din istoria Bisericii” or „Din istoria României”, and its sources in a „Surse” list (44 px targets). It loads `public/data/history/MM.json` when Azi shows the day (`historyLoader.ts`), is kept for offline use by the Service Worker (`candela-history-v1`, StaleWhileRevalidate, not precached) and the server sends these files with `Cache-Control: no-cache` like the lives. A day without an event, or offline before the month was ever loaded, shows no card.
- This first release has 195 of the 366 days (January 15, February 28, March 25, April 17, May 11, June 21, July 22, August 15, October 9, November 28, December 4; September not yet): 83 from the history of the Church, 112 from Romanian history. The other days follow in later versions. Written fresh for Candela, like the saints' lives: every fact on two different websites (ro. and en.wikipedia count as one), exactly one fact confirming the day and year, the year in the text, every number in a fact; 548 sources on 143 websites; compared with every page read (1,464), with each other and with all the lives of January to July: no run of 8 or more words is shared (11 stock phrases were reworded). Left out by rule: anything glorifying the Iron Guard, the Antonescu or the communist regime, contested confessional events, politics after 1990 except neutral milestones.
- Tests: `historyDataIntegrity.test.ts` (files = listed months, events in order on real dates, kinds, text rules, sources on 2 sites, one date fact, numbers, year-wide 35-65% balance and per complete month, offline cache config), `historyLoader.test.ts`, `HistoryOfDay.test.tsx`; `staticSecurity.test.ts` checks the no-cache rule covers the history files too.

## 2.6.48 (2 Jan 2027)
### The saints' lives are always revalidated; a clearer underline in „În această pagină”
- CA-18: `public/.htaccess` sent no `Cache-Control` for `data/lives/MM.json`, so browsers guessed a freshness from `Last-Modified` and kept an old month file; the Service Worker's StaleWhileRevalidate then refreshed its own cache with that same old copy. On 2 Jan, five minutes after 2.6.47 went live, a tab still had the morning's 01.json without `saintStarts`, so „În această pagină” showed plain names instead of links. A `FilesMatch "^(0[1-9]|1[0-2])\.json$"` block (the month files are the only `MM.json` files on the site) now sends `Cache-Control: no-cache`: the browser revalidates every time (304 when unchanged), so a corrected or extended month reaches every browser at once, and the lives still work offline from the Service Worker's cache. Pinned in `staticSecurity.test.ts` (the pattern matches every file in `public/data/lives/` and not `version.json`, `index.html`, `sw.js`, the manifests or `13.json`).
- CA-17 (PR #50 review nit): the links under „În această pagină” are underlined in the muted text colour (`decoration-pergament-muted/60`, `dark:decoration-nocturn-muted/60`) instead of the border colour, so elderly readers see at once that the names can be tapped.

## 2.6.47 (2 Jan 2027)
### „În această pagină”: the day's saints named under the title, each linked to its part
- George, 2 Jan 2027: on 2 January the page seemed to tell only St Sylvester, although St Seraphim of Sarov has two sections at its end (the Azi card shows the first saint in bold, the button said „viața întreagă” and the reader's title names only him). Now a page that tells more than one calendar line says so under the title: „În această pagină:” followed by every calendar line it tells, each a link (44 px) to the section where that saint's part begins (`SaintLifeView.tsx`, a `nav` „Sfinții din această pagină”).
- Data: each life with more than one calendar line has `saintStarts` (one section index per line in `saints`, the first 0), in all seven month files: 147 lives. July's come from the writers' section tags; January to June were found from the section headings and checked by hand (5 set by hand: 28 February, 24 March, 28 April, 9 May, 11 May; 24 April corrected to St Sabbas the General, not St Sabbas Brancovici). On 24 March and 9 May the parts are not in calendar order, so the links jump back and forth. An older cached file without `saintStarts` still names the lines, without links (`lifeContents` in `livesLoader.ts`). `livesDataIntegrity.test.ts` checks the field on every day.
- The Azi button says „Citește viețile sfinților” on every saint's day whose page tells more than one calendar line (254 of the 366 days of the calendar; feasts keep „Citește despre praznic” and the day's history „Citește istoria zilei”), pinned on every day in `livesLoader.test.ts`; `tests/e2e/lives.spec.ts` (17 January) clicks the new label and the link to St Anthony the New of Veria.
- PR #49 review nit: 22 July „obiceiul ouălor roșii”.

## 2.6.46 (2 Jan 2027)
### Full saints' lives, July: every calendar line of the day told from the start
- `public/data/lives/07.json`: 31 pages for July and `LIVES_MONTHS = [1..7]`. Unlike January to June, which were written for the first calendar line and completed in 2.6.44 and 2.6.45, each July page tells every calendar line of its day from the start: the first line in the main sections, each other line in its own section(s) headed with the saint's name, all lines in `saints` in calendar order (56 lines: 25 other lines on 24 days, three on 12 July). So the reader's „Tot în această zi…” line does not show in July either (`livesLoader.test.ts`: `ALL_LINES_TOLD_MONTHS = [1..7]`, July's button labels pinned; `SaintLifeView.test.tsx`: Azi on 20 July opens the Prophet Elijah from the July file). Among them: St Stephen the Great (2 July), the 45 Martyrs of Nicopolis and St Anthony of the Kiev Caves (10 July), St Paisios the Athonite and the Prodromița icon (12 July), the Synaxis of the Archangel Gabriel (13 July), the Prophet Elijah (20 July), St Mary Magdalene (22 July), the Dormition of St Anna (25 July), St Panteleimon (27 July), the forefeast of the Cross (31 July), and the Romanian saints Leontie of Rădăuți (1 July), Epictetus and Astion of Halmyris (8 July) and Emilian of Durostorum (18 July).
- 23 July, calendar correction: the day's second line read „Sfântul Proroc Iezechiel”, which 21 July also has. The Romanian Patriarchate's calendar commemorates the Prophet Ezekiel on 21 July (the Greek calendar on 23 July) and lists on 23 July, after the translation of St Phocas' relics, the martyrs Apollinaris, Vitalis and Valeria (basilica.ro's Romanian title; the BOR calendar for July 2027 on hristosinafrica.org). `src/data/calendar-fixed.json` now says „Sfinții Mucenici Apolinarie, Vitalie și Valeria” and the page tells them. Every other July line was checked against the BOR calendar and is in it; on 9 July, Cyril of Gortyna (a bishop) and the martyrs Andrew and Probus are told as the separate people they were.
- Written fresh by the same rules as the earlier months: 227 sections, 3,579-5,732 characters for the first line and 1,205-2,287 for each other line (5,086-7,401 per day), 345 sources on 44 websites, 1,223 facts, 257 of them marked as tradition and attributed in the text. 31 writers, no restart. Every page was compared with the 430 pages read (the 37 pages of Romanian sites fetched again), all 182 lives of January to June and the other July pages: no run of 8 or more words is shared (about 60 stock phrases were varied; none of the pages opens a section with the stock „În aceeași zi, calendarul îl pomenește și pe…”). One book whose page does not name its edition (the Lausiac History, 18 July) is read-only, not public domain. Doctrinal points kept to what the sources agree on: the Council of Chalcedon (3 and 11 July), Mary Magdalene not identified with the woman of Luca 7 nor with Mary of Bethany (22 July), Silas and Silvanus counted as two, as the calendar does (30 July).
- Calendar lines found during item 29: 6 April „Sfânta Cuvioasă Platonida” (the line was masculine; the 6 April page's `saints` changed with it) and 22 August „Sfântul Ierarh Atanasie al III-lea Patelarie, Patriarhul Constantinopolului” (the form of 2 May).
- Nits from the 2.6.45 review: 22 May „În Minei”, 21 June „Mineie” and „Mineiele”, 12 March „Grigorie” (twice), 20 June „cunoscut și sub numele de Calist I”, and the per-month counts in the 2.6.45 entry below (March 7 lines on 6 days, June 9 on 8).

## 2.6.45 (1 Jan 2027)
### The day's other saints, March to June: every calendar line of January to June is told
- The pages of March to June now tell every calendar line of the day too: the 28 lines that were not told yet (7 on 6 days of March, 7 on 7 days of April, 5 on 5 days of May, 9 on 8 days of June: 12 March and 15 June have two each) have their own section(s) after the day's life, headed with the saint's name, and each line is in the life's `saints`. With 2.6.44, no day of January to June leaves a calendar line untold, so the reader's „Tot în această zi…” line no longer shows there (`livesLoader.test.ts` now checks every day of January to June). Among them: the Finding of the Holy Cross (6 March, told briefly, as 21 May tells it in full), St Gregory the Dialogist and St Symeon the New Theologian (12 March), St Christopher (9 May), St Nicephorus the Confessor (2 June), Blessed Augustine and Blessed Jerome (15 June, which 2.6.42 had deliberately left out) and St Paisius the Great (19 June).
- 2 May, calendar correction (item 28): the second line of the day read „Sfântul Cuvios Atanasie de la Niculițel”, a saint no source knows (the BOR calendar, ro.wikipedia and the Romanian canonizations were checked). The Romanian Patriarchate's calendar and the OCA give St Athanasius III Patelarios, Patriarch of Constantinople, on 2 May, so `src/data/calendar-fixed.json` now says „Sfântul Ierarh Atanasie al III-lea Patelarie, Patriarhul Constantinopolului” and the page tells him (founder of St Nicholas Monastery in Galați under Vasile Lupu; died 1654 at Lubny). The exact Romanian form of the line is ours: no Romanian-language calendar page could be read.
- Written fresh by the same rules: 32 sections, 900-2,500 characters per line (1,549-4,543 per day), 190 new sources, 519 facts, 76 of them marked as tradition and attributed in the text. Every addition was compared with the 666 pages read (the 49 Romanian pages of both parts fetched again), all 182 lives and the other additions: no run of 8 or more words is shared (the same repeated opening as in 2.6.44 and about 25 stock phrases were varied). Four more books whose page does not name its edition are read-only, not public domain. Doctrinal points kept to what the sources agree on: Blessed Augustine and Blessed Jerome (their lives and writings only; no view on their theology), St Gregory the Dialogist and Rome, St Athanasius Patelarios (his contacts with Rome in 1634-1636 are left out).
- Nits from earlier reviews: 23 April uses source ids s1-s13 and no longer cites activenews.ro (its facts now rest on en.wikipedia, Wiktionary and the pages already cited; the banner's year 1500, which only one source gives, was dropped from the text); 14 April says the Sixth Ecumenical Council met in 680-681 (en.wikipedia and OrthodoxWiki); June drops six sources cited by no fact, writes „Dioclețian” in the text six times and „Niculițel” without cedilla in two source titles; 15 January marks the Walters manuscript page read-only.

## 2.6.44 (1 Jan 2027)
### The day's other saints, January and February
- The pages of January and February now tell every calendar line of the day. The 40 lines that were not told yet (25 on 24 days of January, 15 on 15 days of February) each have their own section after the day's life, headed with the saint's name, and each line is now in the life's `saints`, so the reader's „Tot în această zi, calendarul mai pomenește…” line no longer shows in these two months. Among them: St Emilia, mother of St Basil (1 January), St Seraphim of Sarov (2), St Nino of Georgia (14), St Mark of Ephesus (19), St Isaac the Syrian and St Palladius (28), St Perpetua (1 February), the Apostles Aquila and Priscilla (13) and St Photini the Samaritan woman (26); the Romanian saints St Antipa of Calapodești (10 January), St Bretanion of Tomis (25) and St Joseph the Merciful, Metropolitan of Moldavia (26).
- Written fresh for Candela by the same rules as the lives: 50 sections, 900-2,500 characters per line (1,327-4,195 per day), 265 new sources (January now has 458 source links on 80 websites, February 359 on 60), 806 facts, 113 of them marked as tradition and attributed in the text. Every addition was compared with the 633 pages read while writing (the 22 Romanian church and Wikipedia pages fetched again), with all 182 lives of January to June and with the other additions: no run of 8 or more words is shared; an opening many writers had used („În aceeași zi, calendarul îl pomenește și pe…”, also in two existing lives) was varied. Nine books whose page does not name its edition are listed as read-only, not as public domain. Where confessions differ (the Council of Florence on 19 January, the Church of the East on 28 January) the text says only what the sources agree on.
- 5 February: the calendar's second line reads „Sfântul Mucenic Teodul”, while the Romanian OrthodoxWiki lists only St Theodula of Anazarbus that day; the section tells Theodula's group and names Teodul only as one of her companions (as the Great Synaxaristes does), so it holds either way. The calendar line itself is checked separately.
- Tests: `tests/security/livesDataIntegrity.test.ts` lets a life that tells N calendar lines have up to 7 + 2 × (N − 1) sections and 6,000 + 2,500 × (N − 1) characters, and now also checks that no two sections of a life share a heading and that the saints are in calendar order; `livesLoader.test.ts` checks that `uncoveredSaints` is empty on every day of January and February; `SaintLifeView.test.tsx`: 17 and 1 January show no „Tot în această zi” line, and a page served without one of its lines still names it.

## 2.6.43 (1 Jan 2027)
### Azi button labels, the day's other saints, the logo goes to Azi
- The button under the day's saints on *Azi* now says what it opens, read from the day's first calendar line (`lifeButtonLabel` in `src/services/livesLoader.ts`): *Citește despre praznic* on feasts (of the Lord, of the Mother of God, of the Cross, of St John the Baptist, the synaxes, and 29 June, Sts Peter and Paul), *Citește istoria zilei* on days that tell the finding or translation of relics or the chain of St Peter (e.g. 13 March, 8 and 28 June), *Citește viețile sfinților* when the first line names several saints, and *Citește viața întreagă* otherwise (17 January, St Anthony the Great, keeps it). Checked on all 366 days of `calendar-fixed.json`: 35 feasts, 17 days' histories, 69 lines with several saints, 245 single lives.
- The reader's subtitle says *Praznic în calendar: <zi>* or *Pomenire în calendar: <zi>* (was *Pomenit în calendar pe <zi>*), and when the day's page does not tell every calendar line yet, a line under it names the others (*Tot în această zi, calendarul mai pomenește: …*), e.g. St Emilia on 1 January, so nothing seems told that is not. 68 calendar lines on 65 days of January to June are still untold; they come before July.
- The logo and the app's name in the header are now one button (at least 44 px tall, inside the page's `h1`): it opens *Azi* on today's date, in the day view, from another day, a life open in the reader or another tab.

## 2.6.42 (1 Jan 2027)
### Full saints' lives, June
- *Citește viața întreagă* on *Azi* now works in June too: 30 lives, one per day, in `public/data/lives/06.json` (loaded only when a life is opened and cached for offline use, like January to May). 24 June tells the Nativity of St John the Baptist (Luca 1, then the history of the feast; *Sânzienele* only as a custom, with two sources), 29 June the Holy Apostles Peter and Paul (Scripture first, then the tradition of their martyrdom in Rome, attributed) and 30 June the Synaxis of the Twelve Apostles. The Romanian saints of the month have their own sections: St John the New of Suceava (2), the martyrs Zotic, Atal, Camasie and Filip of Niculițel (4), St Gregory the Teacher, Metropolitan of Wallachia (22), St Nicetas of Remesiana (24) and St Ghelasie of Râmeț (30); 11 days also tell the day's second calendar line in its own sections (5, 8, 10, 11, 12, 13, 22, 24, 26, 27 and 30 June). 8 June (translation of the relics of St Theodore Stratelates) and 28 June (finding of the relics of Sts Cyrus and John) tell the translation and recall the lives of 8 February and 31 January in a few new sentences. 3,968-5,966 characters each, 185 sections in all.
- Written fresh for Candela by the same rules as January to May: 299 sources on 55 websites, 968 facts (claim -> sources), 170 of them marked as tradition and attributed in the text; miracles from the old lives are never told as plain history. Every text was compared with every page read for the month (317 saved pages, plus the 33 Romanian church and Wikipedia pages fetched again before the PR) and with the lives of January to May, above all the earlier days that tell the same saint or the same Scripture passage: no run of 8 or more words is shared with any page, and none between two June lives. A book counts as public domain only where the page names its edition: two sources whose page does not (a CCEL page of Wace's *Dictionary of Christian Biography* and a Perseus page of Smith's *Dictionary*) are listed as read-only. Where confessions differ (the primacy of Peter, the identification of Jude with Thaddeus and of Bartholomew with Nathanael, the dispute with Nestorius) the lives say only what the sources agree on and what the Orthodox Church teaches; the calendar's *Fericitul Augustin* (15 June) is not told.
- May: 15 May „fraților” (was „frăților”); 8 May, the OCA link in the archived page had a single slash after `https:`; 13 May, the Oxford Dictionary of Byzantium source now links to its entry instead of a search page; 16 May, a source cited by no fact was removed (May now has 309 sources).
- Tests: `LIVES_MONTHS` is `[1, 2, 3, 4, 5, 6]`; `src/services/livesLoader.test.ts` checks June and that July has no file yet; `src/components/calendar/SaintLifeView.test.tsx` reads June too and opens 24 June from *Azi* in the app; `tests/security/livesDataIntegrity.test.ts` checks June with the same rules. `CREDITS.md` has the counts for the six months.

## 2.6.41 (1 Jan 2027)
### Full saints' lives, May
- *Citește viața întreagă* on *Azi* now works in May too: 31 lives, one per day, in `public/data/lives/05.json` (loaded only when a life is opened and cached for offline use, like January to April). 21 May tells Sts Constantine and Helen (the sign before the battle at the Milvian Bridge and the finding of the Cross attributed to the writers who tell them; Constantine's baptism told only as far as the sources agree), 8 May St John the Evangelist (Scripture first, then tradition) and 25 May the third finding of the head of St John the Baptist, as tradition. The Romanian saints of the month have their own sections: St Irodion of Lainici (3), St John the Wallachian (12), St Iacob Putneanul (15, with St Pachomius the Great) and Sts Sila, Paisie and Natan of Sihăstria Putnei (16, with St Theodore the Sanctified); 16 days also tell the day's second calendar line in its own sections (3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20, 26, 27 and 31 May). 4,390-5,931 characters each, 192 sections in all.
- Written fresh for Candela by the same rules as January to April: 310 sources on 47 websites, 1,037 facts (claim -> sources), 179 of them marked as tradition and attributed in the text (*după tradiție*, *Sinaxarul spune*, *Viața ei povestește*); miracles from the old lives are never told as plain history. Every text was compared with every page read for the month (341 saved pages, plus the 34 Romanian church, Bible and Wikipedia pages fetched again before the PR) and with the other lives of January to May: no run of 8 or more words is shared with any page, and none between two May lives. A book counts as public domain only where the page names its edition: nine sources whose page does not (two copies of the *Lausiac History*, two CCEL pages, an online copy of Butler's *Lives*, a Perseus page, a Wikisource letter of Dionysius, a McClintock & Strong page and a transcription of Cureton's Eusebius) are listed as read-only. 2 May tells the life of St Athanasius the Great and what is known of his relics; St Athanasius of Niculițel, the day's second calendar line, is left for later, as no two sources about him were found.
- Tests: `LIVES_MONTHS` is `[1, 2, 3, 4, 5]`; `src/services/livesLoader.test.ts` checks May and that June has no file yet; `src/components/calendar/SaintLifeView.test.tsx` reads May too and opens 21 May from *Azi* in the app; `tests/security/livesDataIntegrity.test.ts` checks May with the same rules. `CREDITS.md` has the counts for the five months and one more public-domain book.

## 2.6.40 (1 Jan 2027)
### Full saints' lives, April
- *Citește viața întreagă* on *Azi* now works in April too: 30 lives, one per day, in `public/data/lives/04.json` (loaded only when a life is opened and cached for offline use, like January to March). 23 April tells St George the Great Martyr (the dragon only as the later legend shown in the icon; the custom of green branches as a custom). The Romanian saints of the month have their own lives: St Calinic of Cernica (11), St Sava of Buzău (12), St Pahomie of Gledin (14), St Theotimus of Tomis (20, with St Theodore Trichinas), the confessors Ilie Iorest, Sava Brancovici and Iosif of Maramureș (24) and St Basil of Poiana Mărului (25, with St Mark the Evangelist); 16 days also tell the day's second calendar line in its own sections (2, 5, 7, 9, 11, 13, 14, 15, 19, 20, 21, 22, 25, 26, 28 and 29 April). 4,061-5,986 characters each, 188 sections in all.
- Written fresh for Candela by the same rules as January to March: 337 sources on 61 websites, 1,038 facts (claim -> sources), 162 of them marked as tradition and attributed in the text (*după tradiție*, *Sinaxarul spune*, *Viața lui povestește*); miracles from the old lives are never told as plain history. Every text was compared with every page read for the month (374 saved pages, plus the 26 Romanian church and Wikipedia pages fetched again before the PR) and with the other lives of January to April: no run of 8 or more words is shared with any page, and none between two April lives. A book counts as public domain only where the page names its edition: eight sources whose page does not (six online copies of Butler's *Lives* and two CCEL pages) are listed as read-only.
- Tests: `LIVES_MONTHS` is `[1, 2, 3, 4]`; `src/services/livesLoader.test.ts` checks April and that May has no file yet; `src/components/calendar/SaintLifeView.test.tsx` reads April too and opens 23 April from *Azi* in the app; `tests/security/livesDataIntegrity.test.ts` checks April with the same rules. `CREDITS.md` has the counts for the four months and one more public-domain book.

## 2.6.39 (31 Dec 2026)
### Full saints' lives, March
- *Citește viața întreagă* on *Azi* now works in March too: 31 lives, one per day, in `public/data/lives/03.json` (loaded only when a life is opened and cached for offline use, like January and February). 25 March tells the feast of the Annunciation (*Buna Vestire*), 24 March its forefeast together with St Artemon and St Zacharias, 26 March the Synaxis of the Archangel Gabriel, 13 March the translation of the relics of St Nikephoros and 9 March the Forty Martyrs of Sebaste (with the *mucenici* custom, as a custom); nine days also tell the day's second calendar line in its own sections (2, 16, 21, 24, 26, 27, 28, 29 and 31 March). 4,217-5,925 characters each, 188 sections in all.
- Written fresh for Candela by the same rules as January and February: 349 sources on 69 websites, 1,063 facts (claim -> sources), 139 of them marked as tradition and attributed in the text (*după tradiție*, *Sinaxarul spune*, *Dialogurile spun*); miracles from the old lives are never told as plain history. Every text was compared with every page read for the month (364 saved pages, plus the 25 Romanian church and Wikipedia pages fetched again before the PR) and with the other lives of January to March: no run of 8 or more words is shared with any page, and none between two March lives.
- February: the 10 February source *s5* now links the Romanian original on doxologia.ro instead of its Spanish translation on doxologia.org/es (same article, same facts).
- Tests: `LIVES_MONTHS` is `[1, 2, 3]`; `src/services/livesLoader.test.ts` checks March and that April has no file yet; `src/components/calendar/SaintLifeView.test.tsx` reads March too and opens 25 March from *Azi* in the app; `tests/security/livesDataIntegrity.test.ts` checks March with the same rules. `CREDITS.md` has the counts for the three months and five more public-domain books.

## 2.6.38 (31 Dec 2026)
### Full saints' lives, February
- *Citește viața întreagă* on *Azi* now works in February too: 29 lives, one per day including 29 February, in `public/data/lives/02.json` (loaded only when a life is opened and cached for offline use, like January). 2 February tells the feast of the Presentation of the Lord (*Întâmpinarea Domnului*) and 24 February the first and second finding of the head of St John the Baptist; seven days also tell the day's second calendar line in its own sections (3, 7, 11, 21, 27, 28 and 29 February). 4,226-5,927 characters each, 179 sections in all.
- Written fresh for Candela by the same rules as January: 256 sources on 51 websites, 1016 facts (claim -> sources), 153 of them marked as tradition and attributed in the text (*după tradiție*, *Sinaxarul spune*, *viața lui povestește*); miracles from the old lives are never told as plain history. The English *Prologue from Ochrid* and the Romanian church sites were read for facts only. Every text was compared with every page read for the month (293 saved pages, plus 25 Romanian church and Wikipedia pages fetched again before the PR): no run of 8 or more words is shared with any of them.
- January: every `facts[].claim` is now in English (111 claims in the entries for 1, 9, 13, 22 and 29 January were in Romanian); the lives themselves are unchanged.
- Tests: `LIVES_MONTHS` is `[1, 2]`; `src/services/livesLoader.test.ts` checks February and 29 February; `src/components/calendar/SaintLifeView.test.tsx` reads the month files with `fs`, like the integrity test, instead of importing the JSON, and opens 10 February from *Azi* in the app; `tests/security/livesDataIntegrity.test.ts` checks February with the same rules. `CREDITS.md` has the counts for both months and three more public-domain books.

## 2.6.37 (31 Dec 2026)
### Full saints' lives, January
- *Azi* keeps its short line and the *Sinaxar*, and gets a *Citește viața întreagă* button: it opens the full life of the day's saint, or the history of the day's feast, in the same reader as the prayers (A−/A+, font, Nocturn, auto-scroll, voice, 44 px buttons). Under each life: its sources and *Semnalează o greșeală*, a prefilled GitHub issue (day, title and app version only).
- January first: 31 lives, one per day, for the first line of each day in `calendar-fixed.json` (1 January also tells the life of St Basil the Great, 5 January also the martyrs Theopemptus and Theonas); 3,697-5,943 characters each, in 4-7 sections (194 in all).
- Written fresh for Candela in today's Romanian, from facts at least two independent sources agree on. 296 sources on 61 websites, 1052 facts (claim -> sources), 57 of them marked as tradition and written *după tradiție* in the text; miracles from the old lives are told as what the synaxarion or the old life says, not as plain history. doxologia.ro, basilica.ro, crestinortodox.ro and ziarullumina.ro were read for facts only and are marked `readOnly`; public-domain books only with the edition checked; the modern *Viețile Sfinților* is not used. Each text was compared with every page read while writing it (402 pages): no run of 8 or more words is shared with any of them. Details in `CREDITS.md`.
- Data: `public/data/lives/01.json` (one file per month), loaded only when a life is opened, kept out of the precache and cached by the Service Worker (`candela-lives-v1`, StaleWhileRevalidate: offline it reads the cache, online it also picks up corrections). The app fetches the current month in the background a few seconds after start (not offline, not with data saver; on Android the files are in the app).
- Tests: `tests/security/livesDataIntegrity.test.ts` (one life per day in order, names exactly as in the calendar, length, sections, ș/ț, no ASCII quotes or links, 3+ sources on 3+ sites, read-only sites marked, public-domain notes, 2 sites per fact or tradition said in the text, every number in the text backed by a fact, plausible years, cache config), `src/services/livesLoader.test.ts`, `src/components/calendar/SaintLifeView.test.tsx` (reader, sources, report link, offline message, Azi button only when a life exists, the app flow in January and December) and `tests/e2e/lives.spec.ts` (opens the life from Azi, axe, 44 px targets, and offline after one visit).

## 2.6.36 (31 Dec 2026)
### Slider boxes that keep their rows at every text size
- Found in the live check of 2.6.35: the 44 px boxes of the range sliders are `h-11`, which is 2.75rem and grows with *Text în toată aplicația*, but their negative margins were in px, so above 100% their rows grew. Measured on the live 2.6.35 with the real rem values, each player shown through its own React state (no sound, nothing saved on the device), at 1280, 393 and 360 px with 100%, 137,5% and 150% text:
  - *Rugăciuni & Psaltire Audio* time slider (`-my-[12px]`): row 20 / 36,5 / 42 px. Now `-my-3`: 20 / 27,5 / 30 px at every width (the line of its time labels), so the player is 9 / 12 px shorter at 137,5 / 150% (1280 px: 341,5 / 360 px instead of 350,5 / 372) and the box still ends exactly where the buttons below begin.
  - Reader audio bar time line (`-my-[10px]`, row gap `max(10px, 0.5rem)`): where it wraps (360 px at every size, 393 px from 137,5%) the row was 95,5 / 102 px at 137,5 / 150%. Now `-my-2.5` with a `gap-y-2.5` row gap, both 10 px at 100%, so 100% is unchanged at every width: 90,75 / 95 px, and the box ends exactly at *Controale* (it ended 1-2 px above it). On one row (1280 px) the row stays 44 px, the height of *Controale* (it was 46 px at 150%). `-my-3` was measured too: it would have changed the bar at 100%.
  - *Radio Ortodox* volume (`-my-[12px]`): row 20 / 36,5 / 42 px. Now `-my-3`: 20 / 27,5 / 30 px, the player card 9 / 12 px shorter, the box 17-19 px clear of *Deschide site-ul oficial*.
- At every width and size: 0 targets under 44 px and nothing past the screen. Nothing changes at 100%.
- Correction to 2.6.35: its entry (and the v2.6.35 GitHub Release) said the Audio screen player "keeps its height at every size"; that was true at 100% only. Both are corrected.
- Tests: the component tests pin the rem margins and the reader bar's row gap, and a new test reads the three components and checks that each range input is `h-11` with its rem margin and no px margin.

## 2.6.35 (31 Dec 2026)
### Tap targets of at least 44 px in Rugăciuni & Psaltire Audio
- Measured on the live 2.6.34 with the e2e tests' `smallTapTargets` logic, the player shown "playing" through the screen's own React state (the sung Paraclis, part 2 of 7; no sound, nothing saved on the device), at 1280, 393 and 360 px with 100%, 137,5% and 150% text (*Text în toată aplicația*). Under 44 px were: the player's time slider (8 px tall at 100%, 11 px at 137,5%, 12 px at 150%, at every width), its *1x* speed button (35 px wide at 100%) and the part buttons under each multi-part prayer in the list (36 / 40 / 43 px tall; Paraclis and both Akathists, shown whether they play or not). Nothing was wider than the screen or its card.
- Fixes, each tried first as inline styles in the live page: the time slider is a 44 px box (`h-11`) with `-my-[12px]`, so at 100% its row stays as tall as its time labels (20 px), the player keeps its height (286 px at 1280 px) and the box ends where the buttons below begin. *Corrected after the release:* `h-11` is 2.75rem while `-my-[12px]` stays 12 px, so at 137,5% / 150% the row was 36,5 / 42 px and the player 9 / 12 px taller (350,5 / 372 px at 1280 px; nothing overlapped, every target was still at least 44 px). The inline try had used a fixed 44 px. Fixed in 2.6.36. The speed buttons are at least 44 px wide and the part buttons at least 44 px tall (the list gets 11-128 px longer at 1280 px). After: 0 targets under 44 px, nothing past the screen or a card, at every width and size.
- Review nit from 2.6.34 (PR #37): in the reader's audio bar, when the time line wraps (360 px at 100%), its 44 px box reached 2 px into *Controale*. The row gap is now `max(10px, 0.5rem)`, so the box stops there; the bar is 2 px taller in that one case and unchanged everywhere else. `-my-[8px]` was measured too: it would have made the bar 4 px taller at every wrapped size.
- Tests: the saved-data e2e walk (360 px and each profile's width, at 137,5% and 150%) now also opens *Rugăciuni & Psaltire Audio*, starts the sung Paraclis (no MP3s in CI, so it stops with an error, but the player stays) and checks tap targets, overflow and cards there; component tests pin the slider's 44 px box, the speed buttons' width (the *1x* width shows only at 100%, which the walk doesn't run) and the reader bar's row gap.

## 2.6.34 (31 Dec 2026)
### Tap targets of at least 44 px on narrow phones and with saved data
- Measured on the live 2.6.33 with the e2e tests' `smallTapTargets` logic (data in the page's memory only, nothing saved on the device): every screen of the 360 px sweep at 137,5% and 150% (*Text în toată aplicația*), and the saved-data walk at 360, 393 and 1280 px. Under 44 px were: the *Calendar lunar* day cells at 360 px (43.2 px wide at 137,5%, 42.7 px at 150%), Matei's chapter buttons at 360 px (43 / 41 px wide: 5 columns with a gap that grew with the text), the *Calculator Parastas* delete buttons (28 px at every size, squeezed to 21 px next to a long name), the reader audio bar's part buttons and *Redare continuă* (36 px tall) and its time line (8 px), and on *Radio Ortodox* with a station on, the volume slider (8-12 px) and, when a station can't play, *Deschide site-ul oficial* (20-30 px). Everything else was at least 44x44 px.
- Fixes, each tried first as inline styles in the live page: the *Calendar lunar* card padding is 3 px on phones instead of 6 px (cells 44.1 px at 137,5% on 360 px; 43.5 px at 150%, the size accepted in item 10); the Bible chapter grid has a 6 px column gap on phones instead of 0.5rem (47 / 45 px); the Parastas delete button is 44 px and keeps that width, and a name is at least 44 px wide (*Maria* was 38 px at 100%); the audio bar's parts and *Redare continuă* are at least 44 px, its time line a 44 px box that keeps its row's height (`-my-[10px]`); the radio volume likewise (`-my-[12px]`) and its site link 44 px tall. Nothing became wider than the screen or its card; the audio bar is 8-68 px taller (the 44 px parts can take a third row), the Parastas chips and the radio card change by a line at most.
- Tests: the two 360 px large-text e2e tests and the saved-data test at each profile's width (desktop 1280 px, Pixel 5 393 px) now also check that every target is at least 44x44 px; at 150% only the *Calendar lunar* day cells may be 42-44 px wide (George's decision, item 10).

## 2.6.33 (31 Dec 2026)
### Bible verses: the whole row is the tap target
- Measured on the live 2.6.32 at 1280 px (desktop) and 393 px (Pixel 5) with the text at 137,5% and 150% (*Text în toată aplicația*), with two bookmarks in the page's memory only (nothing saved on the device): Matei's chapter grid, Matei 2 with its chapter buttons, *Semne de carte* (one bookmark with a note, one from the 1988 text with *Deschide*) and the *Rânduiala Rugăciunilor Dimineții* reader with *Cuprins* open. Nothing was wider than the screen or past its card.
- The new e2e check then found what that measurement had not looked at: in the Bible reader the padding of a verse row sat on the row, not on its button, so a one-line verse was only a 32 px tall tap target (on desktop, 3 verses of Matei 2 at 100%, 8 at 137,5% and 9 at 150%; on a phone the verses wrap and were tall enough). The button now takes the row's padding (`-my-2 py-2`, at least 44 px), so tapping anywhere in the row selects the verse. Checked in the live page before and after: every row keeps its position and height; the smallest verse target is now 47.5 / 53.5 / 55.5 px.
- Tests: the 150% e2e test (desktop and Pixel 5) also checks Matei's chapters, Matei 2, *Semne de carte* with 2 seeded bookmarks and the reader with *Cuprins* open, for targets under 44 px, sideways scrolling and anything past its card; a BibleView component test pins the verse button's classes.

## 2.6.32 (30 Dec 2026)
### Large text on narrow phones: screens with saved data
- The screens that show saved data were measured on the live 2.6.31 at 360 px with the text at 137,5% and 150% (*Text în toată aplicația*), with long names and notes filled in (in the page's memory only, nothing saved on the device): *Pomelnic* (both lists and editing a name), *Ghid de Spovedanie* with a PIN (locked, unlocked, the PIN options), *Jurnal* entries, *Onomastici* with a name day today, *Calculator Parastas*, *Harta Mănăstirilor* with a monastery selected and saved/visited marks, *Radio Ortodox* with a station on (and its bar), the reader's *Candela Audio* bar and the player in *Rugăciuni & Psaltire Audio* while a sung prayer in 7 parts plays, *Azi* on the longest feast title (16 August) with a name day, and a search with 19 results. Fixed with the same pattern as 2.6.30-2.6.31 (the row wraps, the right-hand item keeps `ml-auto`, a text block keeps at least a set width):
  - *Candela Audio* bar in the reader, while a prayer plays: the time line (time, slider, length) and *Controale* did not fit, **already at 100% on a 360 px phone** (*Controale* 70 px past the card and 33 px past the screen; 181 px past the card at 137,5%, 218 px at 150%), and the sleep-timer badge was 26 px past the card at 150%. The slider can now shrink, the time line wants 10rem and takes a row of its own when there is less room, *Controale* goes under it on the right, and the header line wraps.
  - The player controls (in the reader bar and in *Rugăciuni & Psaltire Audio*): the previous/next buttons stuck out 29-62 px at 137,5-150% (7-18 px past the screen in *Rugăciuni & Psaltire Audio*); the row of buttons now wraps.
  - *Pomelnic*, editing a name: *Anulează* was 9 px (137,5%) and 42 px (150%) past the card; *Salvează* goes to the next row.
  - *Harta Mănăstirilor*, selected monastery: *OSM* was 9 px past the card at 150%; it goes under the name when it doesn't fit (same place as before at 100%).
- Already fine with saved data: the *Pomelnic* lists, *Onomastici*, *Ghid de Spovedanie*, *Jurnal*, *Calculator Parastas*, the radio bar and screen, *Azi* and the search.
- New e2e test in `tests/e2e/accessibility.spec.ts`: the same kind of data seeded before the app starts (the test day fixed to 16 August 2027, every https request refused), at 360 px for both sizes, every screen above checked for anything wider than the screen or past its card.

## 2.6.31 (30 Dec 2026)
### Large text on narrow phones: every screen measured
- Every screen was measured on the live 2.6.30 at 360 px with the text at 137,5% and 150% (*Text în toată aplicația*): Azi, Calendar lunar (this and next month), Rugăciuni, the reader and its *Opțiuni*, Biblie (both testaments, a chapter list, Matei 2, the Psaltire, the bookmarks), the Mai multe menu and all 12 of its screens, and the global search. At 137,5% only the map legend was cut off; at 150% seven places stuck out, all now fixed with the same pattern as 2.6.30 (the row wraps, the right-hand item keeps `ml-auto`, a text block keeps at least a set width):
  - *Azi → Cuvânt de folos*: *Distribuie* was 30 px past the card (and the screen); it now goes to a second row on the right.
  - *Pomelnic*: *Copiază pomelnicul* in the top bar was 30 px past the screen, and *Exportă* / *Importă* 11 px past their row; both rows wrap.
  - *Ghid de Spovedanie*: *Protejează cu PIN* was 18 px past the top bar; it wraps.
  - *Jurnal Duhovnicesc* and *Harta Mănăstirilor*: the title block next to the icon was 20 / 14 px too wide for the card; it now goes under the icon when it doesn't fit (at least 9rem wide).
  - *Harta Mănăstirilor*: the legend under the map (*Lăcaș*, *Salvat*, *Vizitat*) was cut off by the card, 20 px at 137,5% and 54 px at 150%; it wraps.
  - *Setări*: the *Pergament* label was 6 px wider than its button and *Activează* 4 px wider than the *Mod Lizibilitate Mare* button; the two theme buttons now stack when they don't fit side by side, and *Activează* goes under its label.
- Also, without a measurement (it needs a bookmark from the 1988 text): the "probably verse ..." line under such a bookmark kept *Deschide* beside a text column that would shrink to about 75 px at 150%; the text now keeps at least 7rem and *Deschide* moves below it on the right.
- At 100% nothing changes: every changed row stays on one line on a 360 px phone (checked in the live page with the new classes applied).
- Tests: a new e2e test at 360 px goes through all these screens at 137,5% and 150% (with two seeded Bible bookmarks) and checks that nothing is wider than the screen and nothing sticks out of its card (a new `cardOverflow` check: the nearest rounded box with a border or a background).

## 2.6.30 (30 Dec 2026)
### Bible and Setări: nothing sticks out on narrow phones with large text
- Under a chapter, the previous/next buttons no longer stick out of the reader card on a 360 px phone with the text at 125-150% (*Text în toată aplicația*). Measured on the live 2.6.29 at 360 px and 150%: every pair was too wide for its 251 px row, even inside a book (*Cap. 1* / *Cap. 3* by 14.5 px, *Cap. 150* / *Pilde 1* by 17.9 px), with each label already squeezed onto 2-3 lines (buttons 67-100 px high).
- Now the row wraps: when the two buttons don't fit side by side, the next one goes to a second row and stays on the right; each button keeps its label on one line and is 44 px high. At 100% and 112.5% nothing changes (both on one row). The empty placeholders that kept the next button on the right are gone (`ml-auto` does it).
- *Setări → Notificare zilnică offline*: the *Doar APK* / *Oprit* / *Activat* badge and the *Ora notificării* time box stuck out of the card at 137.5-150% (360 px: 52 and 60 px at 150%, so the whole page scrolled sideways; 393 px: 19 and 27 px). Both rows now wrap (the description keeps at least 9rem); at 100% nothing changes. Found when the new e2e test could not tap the bottom bar on the Android Playwright profile: the wider page pushed it under the content.
- Tests: a component test pins the wrap and the right-hand next button, and a new e2e test at 360 px and 150% checks that *Setări* has nothing wider than the screen and every target is 44 px, then opens Matei 2 and checks that both chapter buttons stay inside their row and are at least 44 px high.
- Docs: the 2.6.26 and 2.6.29 sections (and their GitHub Releases) said "11 one-chapter books"; there are 10.

## 2.6.29 (30 Dec 2026)
### Bible: chapter buttons continue into the next book
- Under a chapter, the previous/next buttons now go on past the ends of a book: on a book's last chapter the next button opens the next book's first chapter (Matei 28 -> *Mc. 1*), and on its first chapter the previous button opens the previous book's last chapter (Marcu 1 -> *Mt. 28*). The order is the canon order of `src/data/bible/index.json`, the same as the book list, across the testaments too (Rugăciunea regelui Manase 1 -> Matei 1). There is nothing before Facerea 1 or after Apocalipsa 22.
- Inside a book the buttons still say *Cap. N*; a button into another book shows that book's short name and chapter (*Ioil 3*, *Ion. 1*), and screen readers hear the full name first (*Cartea următoare: Iona, Ion. 1*). The buttons sit in a `nav` named *Alte capitole* and stay 44 px high.
- The 10 one-chapter books (Avdie, Filimon, Iuda, 2 and 3 Ioan, Epistola lui Ieremia, Cântarea celor trei tineri, Susana, Bel și Balaurul, Rugăciunea regelui Manase) now get both buttons, so reading on passes through them like any other book (2.6.26 had removed their buttons, which were for chapters 0 and 2).
- The *Psaltire* keeps its own ends: a psalm opened from the 20 Catisme moves only between psalms (no button before Ps. 1 or after Ps. 151). The Psalms opened from the book list are a book like any other (Ps. 1 <- Iov 42, Ps. 151 -> Pilde 1).
- Moving into another book loads it like opening it from the list (loading message, *Continuă lectura* follows), and the reader's voice, auto-scroll and screen lock stop as for any new book.
- New `src/services/bibleNavigation.ts` (`adjacentChapter`), with unit tests that walk all 80 books chapter by chapter in both directions, and component tests for Matei 28 <-> Marcu 1, Matei 1, Apocalipsa 22, Avdie, the Psaltire and the Psalms from the book list.

## 2.6.28 (30 Dec 2026)
### Bookmarks saved on the 1988 Bible
- Since 2.6.24 the Bible is the 1914 Synodal text, whose verse numbers differ from the 1988 edition in some chapters. A bookmark keeps its chapter:verse and the text it was saved with, so one saved before the switch can now point at another verse (for example Facerea 8:22 is 8:21, Ioil 3:1 is Ioil 2:28, Maleahi 3:19 is Maleahi 4:1).
- New `src/data/bible-verse-map-1988.json` (10 KB, numbers only, no 1988 text): 2,666 verses in 47 books whose chapter:verse changed, as 488 runs. Made by aligning each book of both editions in order (word overlap, no verse may move past another; on chapters with the same verse count it agrees with the plain numbering for 98.7% of verses, and the differences checked by hand there are real, such as Psalm 2:1-2 joined into one verse in 1914 or Matei 9:2-3 split differently).
- On the *Biblie* screen, a one-time card *Semne de carte din ediția anterioară* says how many bookmarks saved before 2.6.24 (`createdAt` before the 2.6.24 upload, 29 Dec 2026 13:05 UTC) may point at another verse, with *Vezi semnele de carte* and a 44 x 44 px close button. In *Semne de carte și Notițe*, each of them says *Salvat din ediția 1988. În ediția 1914, versetul este probabil …* with a *Deschide* button for that chapter. Nothing is moved or changed: the user decides.
- The bookmark's reference button is now at least 44 px high, and the *Notiță:* label under a bookmark is Bordeaux instead of gold in Pergament (gold on that surface was 3.45:1, below WCAG AA 4.5:1; now 7.7:1). Found by the new e2e scan, the first test that opens *Semne de carte* with a note.
- Privacy: only that the card was closed is kept, in `localStorage` on the device (`candela_bible_1914_notice_v1`).
- Tests: unit tests for the lookup and the date limit, a data test (every target verse exists in the 1914 files, runs in order and not overlapping), component tests for the card and the list, and an e2e test (targets at least 44 px, no serious WCAG issue in both themes, shown once, bookmarks unchanged).

## 2.6.27 (29 Dec 2026)
### "Ce este nou" after a silent update
- The web app updates itself in the background through its Service Worker, so people never saw what had changed: the Romanian note appeared only in the Android update banner and in *Setări → Verifică actualizări*. Now, on the first start of a newer version, a small card at the top says *Ce este nou în versiunea …* with that version's note from `src/data/release-notes.json`. It stays until it is closed (44 x 44 px button) and then doesn't come back for that version.
- Not on a new install: a device that has never run Candela stores the current version and shows nothing. A device that used Candela before this card existed (it has saved preferences) sees the 2.6.27 note once. Not in the Android app, whose update banner already shows the note before installing.
- Privacy: only the last version seen is kept, in `localStorage` on the device (`candela_whats_new_v1`); nothing is sent anywhere.
- Tests: unit tests for the decision (new install, update, install from before the card, same version, older version, missing note, corrupted value) and for the card in the app (not on a new install, shown after an update, closed, not shown again); a new end-to-end test on the production build (`tests/e2e/whats-new.spec.ts`), including the 44 px close button and an axe scan of the card in both themes.

## 2.6.26 (29 Dec 2026)
### Biblie: no "Cap. 0" button on the first chapter
- The previous and next chapter buttons under a chapter are now shown only when that chapter exists. Before, chapter 1 showed a faded, disabled *Cap. 0* button and the last chapter a *Cap. N+1* one (for example *Cap. 29* under Matei 28, and *Cap. 0* / *Cap. 152* at Psalms 1 and 151, also when a psalm is opened from the *Psaltire*); the 10 one-chapter books (Avdie, Filimon, Iuda, 2 and 3 Ioan and others) showed both *Cap. 0* and *Cap. 2*. Now chapter 1 shows only the next button (still on the right), the last chapter only the previous one, and a one-chapter book has no chapter buttons.
- Tests: new BibleView unit tests for chapter 1 and a middle chapter, the last chapter (Matei 28), Psalm 1 opened from Catisma 1, Psalm 151, and a one-chapter book (Avdie).

## 2.6.25 (29 Dec 2026)
### Calendar lunar: full-size day cells on narrow phones
- On phones the month grid has a 6 px side padding and no gap between columns, in px rather than rem, so it no longer grows with the app text size. A day cell is now 45 px wide on a 360 px screen and 47 px on 375 px at 100% (was 40 and 42 px), and still 45 px on 375 px at 150% (was 36 px). Only 360 px at 150% stays a little under 44 px (43 px, was 34 px), as decided. Screens of 640 px and wider keep the roomier grid; the weekday row now lines up with the day columns there too.
- The *Azi* button next to the month name (shown when another month is open) is a full 44 x 44 px target; it looks the same, and the month header is only 6 px taller.
- Tests: a new end-to-end test opens *Calendar lunar* at 360 and 375 px (this month and the next) and checks every target is at least 44 x 44 px with no sideways scrolling, and that "Lecturi de Duminică" in the *Apostolul & Evanghelia zilei* card is not cut off (it wraps since 2.6.13; checked on a fixed Sunday). The 150% test now also covers *Calendar lunar*.

## 2.6.24 (29 Dec 2026)
### Bible: the 1914 Synodal edition
- The 80 books now hold the Bible of the Holy Synod of 1914 (Tipografia Cărților Bisericești, București), translated from the Septuagint and in the public domain. The text comes from the Romanian Wikisource transcription, as prepared by only.bible. It replaces the 1988 Synodal edition (EIBMBOR); sources and licence are in `CREDITS.md`.
- Light spelling update: no stress marks (*erà* → *era*), the apostrophe used as a hyphen written as a hyphen (*s’a* → *s-a*), *’nainte* → *înainte*. Old words and forms stay as printed (*pre*, *carele*).
- Psalm titles, and the openings of Estera 1 and Plângerile 1, appear above verse 1: short ones as a small heading, the long opening of Estera 1 as a paragraph. They have no verse number and can't be bookmarked.
- Chapter counts follow the 1914 text: Ioil has 3 chapters (was 4), Maleahi 4 (was 3).
- In the Old Testament some verses are numbered differently than in 1988, so a saved bookmark or note can now point to a nearby verse. The New Testament is almost unchanged.
- The offline Bible cache has a new name (`candela-bible-v2`), and the old one is deleted at start, so books saved for offline reading also get the new text.
- Tests: every chapter heading and verse is checked for cedillas, stress marks and stray apostrophes; chapter counts and the 153 headings are checked; reader tests for both heading styles and an end-to-end check on Psalmul 50.

## 2.6.23 (29 Dec 2026)
### Release notes
- Every version has a short Romanian note in `src/data/release-notes.json`. CI writes it into `downloads/version.json`, and the Android update banner and the update check in *Setări* show it under "Ce este nou". The old fixed note ("Cea mai nouă versiune Candela") is no longer shown.
- After a successful deploy, CI tags `v<version>` and publishes a GitHub Release whose text is this CHANGELOG section. A push that doesn't bump the version publishes nothing.
- The build fails when the version in `package.json` has no Romanian note or no CHANGELOG section (`scripts/release.mjs check` and a Vitest test).
- CHANGELOG filled in for 2.6.14 to 2.6.22; README counts all 35 sung recordings.

## 2.6.22 (29 Dec 2026)
### Text size for the whole app
- *Setări* → "Text în toată aplicația" (A− / A+, 100% to 150%): menus, buttons, the calendar and every *Mai multe* screen grow together. The reader keeps its own A− / A+ ("Mărimea textului la citire"). *Mod Lizibilitate Mare* also sets the app to at least 125%.
- Pomelnic: each name has the full width with its 4 buttons on a second row; *Adaugă* has its own row.
- Fixes for large text: the year switcher on *Zile în care nu se fac nunți*, prayer rows on *Rugăciuni*, the Pravila prayer picker, the global search box, the sticky reader toolbar and the radio bar.
- Tests: the tap-target check also covers text boxes, selects, date pickers and text areas on every *Mai multe* screen, and every screen is checked at 150% for sideways scrolling and small targets.

## 2.6.21 (28 Dec 2026)
### Mai multe and search
- *Mai multe* in four sections (Rugăciune personală, Ascultă, Calendar și tradiție, Setări) with compact rows; a *Setări* button in the header.
- Global search ranks exact names first and groups results by type (Sfinți, Rugăciuni, Biblie, Mănăstiri, Dicționar); monasteries and dictionary terms open their own screen.
- Opening a Bible book shows a loading message at once, and *Încearcă din nou* on failure; the 4 Gospels and the Psalms are cached in the background.

## 2.6.20 (28 Dec 2026)
### Content polish
- Plain Romanian labels (no *Sleep Timer*, *Backup* or *buchet cap-coadă*); short search placeholders with the examples below the box.
- One step count per rule, one theme switch (in the header), and a browser bar colour that follows the chosen theme.

## 2.6.19 (28 Dec 2026)
### Reader toolbar
- The reader toolbar is one row (*Înapoi*, A−, A+, *Opțiuni*). The *Opțiuni* panel holds font, auto-scroll, keep screen on, offline voice, theme and favourite, each with a plain label and its state; auto-scroll and voice show a visible stop button.

## 2.6.18 (28 Dec 2026)
### Security headers live
- `.htaccess` now reaches the server (the CI artifact had dropped dotfiles), so the security headers, HTTPS redirect, SPA fallback and CORS rules are live; the deploy checks them every time.
- Offline mode works again: `.htaccess` is no longer in the Service Worker precache, where Apache's 403 stopped the Service Worker from installing.
- The content security policy allows the radio streams.

## 2.6.17 (28 Dec 2026)
### Privacy
- Fonts are self-hosted (no requests to Google Fonts), with `font-src 'self'`.
- HTTPS redirect and HSTS; CORS for audio and `version.json` limited to the Android app.

## 2.6.16 (28 Dec 2026)
### Candela Audio
- The last sung (*Cântat*) recordings: all 35 prayers now have a sung version (32 before).
- New sung versions: *Răspunsurile și Rânduiala Sfintei Liturghii* (one recording), and *Acatistul Domnului nostru Iisus Hristos* and *Acatistul Sfântului Ierarh Nicolae* in 15 parts each. Both akathists start with the same two parts (*Rugăciunile începătoare și Veniți să ne închinăm*, *Simbolul de Credință*), then one part per kontakion, *Condacul 1* to *Condacul 13* with the final prayer.
- 29 new MP3s.

## 2.6.15 (28 Dec 2026)
### Candela Audio
- 3 more sung (*Cântat*) recordings: *Rugăciune pentru părinți, copii și familie*, *Rugăciune pentru cei adormiți*, *Rugăciune înainte și după lucru sau învățătură*.
- *Paraclisul Preasfintei Născătoare de Dumnezeu* sung in 7 parts, from the opening troparia and Ode 1 to Ode 9, *Cuvine-se cu adevărat* and the final prayer, played with the multi-part playback from 2.6.14.
- 10 new MP3s; 32 of the 35 prayers now have a sung version.

## 2.6.14 (28 Dec 2026)
### Candela Audio
- 7 more sung (*Cântat*) recordings: *Rugăciune din Acatistul Bunei Vestiri*, *Rugăciune din Paraclisul Maicii Domnului*, *Rugăciune și Paraclis către Sfântul Nectarie din Eghina*, *Rugăciune către Sfânta Cuvioasă Parascheva de la Iași*, *Rugăciuni înainte și după masă*, *Rugăciune înainte de călătorie*, *Rugăciune pentru cel bolnav*. 28 of the 35 prayers now have a sung version.
- Multi-part playback: a long recording can be split into named parts that play one after another. Candela Audio and the audio bar in the prayer reader show *Partea n/N* with the part's name and a list of the parts; in the prayer reader the lock-screen previous/next buttons move between parts. Saving a recording for offline use saves every part. Single-file recordings work as before.
- The catalog test also checks that every part's MP3 exists.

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
