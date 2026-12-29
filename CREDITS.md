# Credits and sources

Candela's source code is licensed under the GNU General Public License v3.0 ([`LICENSE`](LICENSE)). The content listed below is **not** covered by that license: each part keeps the rights of its owners. Candela is free, has no ads, no accounts and no tracking, and earns nothing from this content.

If you hold rights to any of this content and want it credited differently, changed or removed, please open an issue at <https://github.com/gdatcu/candela-app/issues>.

## Bible text (`public/data/bible/`)

- **Text:** *Biblia sau Sfânta Scriptură*, the Synodal edition of the Romanian Orthodox Church, Editura Institutului Biblic și de Misiune al Bisericii Ortodoxe Române (EIBMBOR), București, 1988, published with the blessing of Patriarch Teoctist.
- **How the edition was identified:** the repository did not record its source, so it was identified from the text itself: the wording of verses such as Facerea 1, 2 and Ioan 1, 1; the 80 books of the Orthodox canon, including 3 Ezdra, 3 Macabei, Rugăciunea lui Manase, Cântarea celor trei tineri, Susana and Bel și balaurul; and verse counts that are specific to this edition (2 Corinteni 13 has 13 verses, Apocalipsa 12 has 18).
- **Changes in Candela:** verse text only (no cross references, notes or chapter summaries), one file per book, Romanian letters written with comma below (ș, ț).
- **Rights:** all rights to this translation belong to EIBMBOR.
- **Psaltirea pe catisme** (`src/data/bible/catisme.json`): the traditional division of the Psalter into 20 kathismata, used with the Psalms from the same edition.

## Prayers (`src/data/prayers/`)

Traditional prayers of the Orthodox Church: morning and evening prayers, the prayers before and after Holy Communion, akathists, paraklesis, parts of the Divine Liturgy and prayers for different needs. They follow the wording used in the Romanian Orthodox Church, as printed in its service and prayer books published by EIBMBOR (Ceaslov, Acatistier, Liturghier, prayer books). The repository does not record which edition each text was taken from.

## Calendar and synaxarion (`src/data/calendar-fixed.json`, `src/data/calendar-movable.json`)

- Saints, feasts, cross colours and fasting rules follow the calendar of the Romanian Orthodox Church (*Calendarul creștin-ortodox* of the Romanian Patriarchate).
- The synaxarion lines are short summaries shown in Candela, not the full *Sinaxar* or *Viețile Sfinților*.
- The date of Easter is calculated by the app (Julian calendar computus after Jean Meeus, plus 13 days); no outside text is used for it.

## Patristic quotes (`src/data/patristic-quotes.json`)

Short sayings of the Holy Fathers in Romanian, each shown with the name of its author. The repository does not record the book or the translation each quote comes from, and some may be shortened or paraphrased forms that are widely quoted rather than exact quotations.

## Dictionary (`src/data/orthodox-dictionary.json`)

Short explanations of church terms, shown in Candela. No outside source is recorded for them.

## Audio recordings (`public/audio/`, `src/data/audio-prayers.json`)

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
