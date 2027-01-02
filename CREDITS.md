# Credits and sources

Candela's source code is licensed under the GNU General Public License v3.0 ([`LICENSE`](LICENSE)). The content listed below is **not** covered by that license: each part keeps the rights of its owners. Candela is free, has no ads, no accounts and no tracking, and earns nothing from this content.

If you hold rights to any of this content and want it credited differently, changed or removed, please open an issue at <https://github.com/gdatcu/candela-app/issues>.

## Bible text (`public/data/bible/`)

- **Text:** *Biblia*, the edition of the Holy Synod of the Romanian Orthodox Church (ediția Sfântului Sinod), Tipografia Cărților Bisericești, București, 1914, translated from the Septuagint. The text is in the public domain.
- **Transcription:** Romanian Wikisource, [*Biblia 1914*](https://ro.wikisource.org/wiki/Biblia_1914), made by its volunteers from the printed edition (scan: [archive.org/details/Biblia1914](https://archive.org/details/Biblia1914)). Wikisource texts are shared under the Creative Commons Attribution-ShareAlike license ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
- **Digital edition:** [only.bible](https://only.bible/ro/bible/sinod1914/), *Biblia Sfântului Sinod, ediția 1914*, JSON build of 25 November 2026, which leaves out the subheadings and footnotes.
- **Changes in Candela:** verse text only, one file per book; a light spelling update: the stress marks are removed (*erà* → *era*), the apostrophe used as a hyphen is written as a hyphen (*s’a* → *s-a*) and *’nainte* is written *înainte*; the old words and forms are kept as printed (*pre*, *carele*, *întunerec*). The psalm titles and the opening lines of Estera 1 and Plângerile 1 (verse 0 in the transcription) are shown above verse 1, not as verses. Candela's version of the text is shared under the same CC BY-SA 4.0 license.
- **Earlier versions:** up to 2.6.23 Candela shipped the 1988 Synodal edition (EIBMBOR); since 2.6.24 it ships this public-domain edition.
- **Psaltirea pe catisme** (`src/data/bible/catisme.json`): the traditional division of the Psalter into 20 kathismata, used with the Psalms of the same 1914 edition.

## Prayers (`src/data/prayers/`)

Traditional prayers of the Orthodox Church: morning and evening prayers, the prayers before and after Holy Communion, akathists, paraklesis, parts of the Divine Liturgy and prayers for different needs. They follow the wording used in the Romanian Orthodox Church, as printed in its service and prayer books published by EIBMBOR (Ceaslov, Acatistier, Liturghier, prayer books). The repository does not record which edition each text was taken from.

## Calendar and synaxarion (`src/data/calendar-fixed.json`, `src/data/calendar-movable.json`)

- Saints, feasts, cross colours and fasting rules follow the calendar of the Romanian Orthodox Church (*Calendarul creștin-ortodox* of the Romanian Patriarchate).
- The synaxarion lines are short summaries shown in Candela, not the full *Sinaxar* or *Viețile Sfinților*.
- The date of Easter is calculated by the app (Julian calendar computus after Jean Meeus, plus 13 days); no outside text is used for it.

## Saints' lives (`public/data/lives/`)

- **Text:** the full lives of the saints (one per day; January since 2.6.37, February since 2.6.38, March since 2.6.39, April since 2.6.40, May since 2.6.41, June since 2.6.42, July since 2.6.46; since 2.6.44 and 2.6.45, every day of January to June also tells each of the day's other calendar lines in its own section, and every day of July does so from the start) were written for Candela, in today's Romanian and in its own words. No sentence is copied or closely rephrased from a book or website. Each life is built from facts that at least two independent sources (different websites) agree on; what only tradition records is written *după tradiție*, and where the sources disagree both versions are given or the detail is left out.
- **Sources per life:** every life lists its sources under the text in the app and in the file (`sources[]`), and each checkable claim (names, dates, places, numbers) with the sources that support it (`facts[]`). January has 458 source links on 80 websites, February 359 on 60, March 394 on 74, April 399 on 64, May 339 on 51, June 350 on 59 and July 345 on 44 (203 websites in all), most often en.wikipedia.org, oca.org (Lives of the Saints), goarch.org, newadvent.org, ro.wikipedia.org, orthodoxwiki.org, johnsanidopoulos.com and doxologia.ro.
- **Read for facts only, never for wording:** doxologia.ro, basilica.ro, crestinortodox.ro, ziarullumina.ro (marked `readOnly` in the files), Wikipedia (CC BY-SA), OrthodoxWiki, the OCA and GOARCH lives of the saints, the English translation of St Nikolai Velimirović's *Prologue from Ochrid* and the other modern sites listed in each life. The modern *Viețile Sfinților* in 12 volumes is not used.
- **Public-domain books,** used only after checking the edition (author or translator, year and why it is in the public domain, in each source's `note`): *The Catholic Encyclopedia* (1907-1914), the *Nicene and Post-Nicene Fathers* and *Ante-Nicene Fathers* translations (1885-1900, on newadvent.org and ccel.org), Alban Butler's *Lives of the Saints*, the *Dictionary of Christian Biography and Literature* (1911), the *New Schaff-Herzog Encyclopedia* (1908-1914), McClintock & Strong's *Cyclopaedia* (1867-1887), *The Book of Saints* (1921), A. J. Mason, *The Historic Martyrs of the Primitive Church* (1905), Mark the Deacon's *Life of Porphyry* in G. F. Hill's translation (1913), Francis de Sales' *Treatise on the Love of God* in H. B. Mackey's translation (about 1884), the King James Version of the Bible (1611), the *Encyclopædia Britannica*, 11th edition (1911, on Wikisource), St Gregory the Great's *Dialogues*, book II, in the English translation of 1608 edited by E. G. Gardner (1911), J. E. Stadler's *Vollständiges Heiligen-Lexikon* (1858-1882, on heiligenlexikon.de), William Smith's *Dictionary of Greek and Roman Biography and Mythology* (1849), C. W. King's translation *Julian the Emperor* (1888), John Julian's *A Dictionary of Hymnology* (1907, on hymnary.org), St Gregory of Nyssa's *Life of St Macrina* in W. K. Lowther Clarke's translation (1916), the *Ecclesiastical History* of Evagrius Scholasticus in E. Walford's translation (1846), St John Chrysostom's homily on St Phocas in M. Jeannin's French edition of his works (1894, on Wikisource), *Easton's Bible Dictionary* (1897, on Wikisource) and St Dimitri of Rostov's *Lives of the Saints* (in the English translation on Wikisource, which its translator released into the public domain).
- **Checks:** `tests/security/livesDataIntegrity.test.ts` checks every life (name and day against `calendar-fixed.json`, length, sections, ș/ț, 3+ sources on 3+ sites, 2 sites per fact, every number in the text backed by a fact, plausible years). Before a month is added, its text is compared with every page read while writing it: no run of 8 or more words may be shared with any of them (this check reads the saved pages, which are not kept in the repository).
- **Corrections:** *Semnalează o greșeală* under each life opens a prefilled issue at <https://github.com/gdatcu/candela-app/issues>, so readers, priests included, can correct a life with a source.

## „Pe această zi” (`public/data/history/`)

- **Text:** one event for each day (since 2.6.49: 195 of the 366 days), from the history of the Romanian Orthodox Church or of Romania, written for Candela in today's Romanian and in its own words; no sentence is copied or closely rephrased.
- **Sources:** each event lists its sources in the app and in the file (`sources[]`), and each checkable claim with the sources that support it (`facts[]`), on at least two different websites; 548 source links on 143 websites, most often en.wikipedia.org, ro.wikipedia.org, britannica.com, orthodoxtimes.com, patriarhia.ro and rri.ro. doxologia.ro, basilica.ro, crestinortodox.ro and ziarullumina.ro are read for facts only (`readOnly`).

## Patristic quotes (`src/data/patristic-quotes.json`)

Short sayings of the Holy Fathers in Romanian, each shown with the name of its author. The repository does not record the book or the translation each quote comes from, and some may be shortened or paraphrased forms that are widely quoted rather than exact quotations.

## Dictionary (`src/data/orthodox-dictionary.json`)

Short explanations of church terms, shown in Candela. No outside source is recorded for them.

## Audio recordings (`https://candela.qualiadept.eu/audio/`, `src/data/audio-prayers.json`)

- **Citit (read):** generated with [ElevenLabs](https://elevenlabs.io) text-to-speech, voice "Eusebiu Voinea". It is a synthetic voice, not a recording of a person.
- **Cântat (sung):** generated with [Suno](https://suno.com). They are AI-generated chant, not recordings of a choir or a cantor.
- The words are the prayer texts listed above.
- The recordings were made for Candela under the terms of these services. They are not covered by the GPL; please ask before using them elsewhere.

## Radio (`src/data/radio-stations.json`)

Candela plays the public live streams of these stations directly from their servers. It does not record, store or rebroadcast them. Names, programmes and streams belong to the stations.

| Station | Run by | Website |
|---|---|---|
| Radio Trinitas | Patriarhia Română, București | <https://www.radiotrinitas.ro/> |
| Radio Doxologia | Mitropolia Moldovei și Bucovinei, Iași | <https://doxologia.ro/radio-doxologia> |
| Radio Renașterea | Arhiepiscopia Vadului, Feleacului și Clujului | <https://radiorenasterea.ro/radio-renasterea-live/> |
| Radio Reîntregirea | Arhiepiscopia Alba Iuliei | <https://reintregirea.ro/> |

## Monasteries and churches (`src/data/monasteries.json`)

Names, places, patron saints and founding dates are public information; the short descriptions are shown in Candela and coordinates are approximate. The map is drawn by the app itself. The "OpenStreetMap" links open [openstreetmap.org](https://www.openstreetmap.org), whose map data is © OpenStreetMap contributors (ODbL).

## Fonts (`public/fonts/`)

Served by the app itself, from the [Fontsource](https://fontsource.org) packages, under the SIL Open Font License 1.1 (full texts in `public/fonts/OFL-*.txt`):

- **Inter**: Copyright 2020 The Inter Project Authors (<https://github.com/rsms/inter>)
- **Lora**: Copyright 2011 The Lora Project Authors (<https://github.com/cyrealtype/Lora-Cyrillic>), Reserved Font Name "Lora"
- **Playfair Display**: Copyright 2017 The Playfair Display Project Authors (<https://github.com/clauseggers/Playfair-Display>), Reserved Font Name "Playfair Display"

## Software

Candela is built with open-source software, among others React (MIT), Vite (MIT), Tailwind CSS (MIT), vite-plugin-pwa and Workbox (MIT), Capacitor (MIT), hls.js (Apache-2.0) and Lucide icons (ISC). The full list of packages and versions is in `package-lock.json`.
