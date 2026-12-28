import bibleIndexRaw from '../data/bible/index.json';
import calendarFixedRaw from '../data/calendar-fixed.json';
import orthodoxDictionaryRaw from '../data/orthodox-dictionary.json';
import prayersIndexRaw from '../data/prayers-index.json';
import type { BibleBookMeta, CrossLevel, FixedCalendarEntry } from '../types/orthodox';
import { MONASTERIES } from './pilgrimageStore';
import { matchesRomanianQuery, normalizeRomanianText } from './textSearch';

export type GlobalSearchAction =
  | { type: 'date'; month: number; day: number }
  | { type: 'bible'; bookId: string; chapter: number }
  | { type: 'prayers' }
  | { type: 'more'; section?: 'pelerinaje' | 'dictionar' };

export type GlobalSearchCategory =
  | 'Sfinți'
  | 'Rugăciuni'
  | 'Biblie'
  | 'Mănăstiri'
  | 'Dicționar';

export interface GlobalSearchHit {
  id: string;
  category: GlobalSearchCategory;
  title: string;
  subtitle: string;
  action: GlobalSearchAction;
  /** 0 = exact name, 1 = the name starts with the query, 2 = whole words, 3 = word starts, 4 = inside a word, 5 = only in the description. */
  score: number;
}

export interface GlobalSearchGroup {
  category: GlobalSearchCategory;
  hits: GlobalSearchHit[];
}

/** Fixed order of the groups when their best matches are equally good. */
export const GLOBAL_SEARCH_CATEGORIES: GlobalSearchCategory[] = [
  'Sfinți',
  'Rugăciuni',
  'Biblie',
  'Mănăstiri',
  'Dicționar',
];

const GROUP_LIMITS: Record<GlobalSearchCategory, number> = {
  Sfinți: 6,
  Rugăciuni: 5,
  Biblie: 5,
  Mănăstiri: 4,
  Dicționar: 4,
};

/** Only in the description (or spread over several fields): the weakest kind of match. */
const DESCRIPTION_ONLY = 5;

const CROSS_RANK: Record<CrossLevel, number> = { red: 0, black: 1, blue: 2, none: 3 };

const MONTHS_RO = [
  'ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.',
  'iul.', 'aug.', 'sep.', 'oct.', 'nov.', 'dec.',
];

/**
 * Words that come before a name ("Sfântul Ierarh Nicolae", "Mănăstirea Putna"). They are skipped
 * when checking whether a name starts with the query, so "nicolae" counts as an exact name match
 * for "Sfântul Ierarh Nicolae" but not for "Aducerea moaștelor Sfântului Ierarh Nicolae".
 * Written without diacritics, as normalizeRomanianText returns them.
 */
const LEADING_TITLES = new Set([
  'sfantul', 'sfanta', 'sfintii', 'sfintele', 'sfantului', 'sfintei', 'sfintilor',
  'cuvios', 'cuviosul', 'cuvioasa', 'cuviosi', 'cuviosii', 'cuvioase', 'cuvioasele',
  'ierarh', 'ierarhul', 'ierarhi', 'ierarhii',
  'mucenic', 'mucenicul', 'mucenica', 'mucenita', 'mucenici', 'mucenicii', 'mucenite',
  'mare', 'marele', 'marea', 'mari',
  'proroc', 'prorocul', 'prooroc', 'proorocul',
  'apostol', 'apostolul', 'apostoli', 'apostolii',
  'evanghelist', 'evanghelistul',
  'dreptul', 'dreapta', 'drepti', 'dreptii',
  'binecredinciosul', 'binecredincioasa', 'voievod', 'voievodul',
  'imparat', 'imparatul', 'imparateasa',
  'preot', 'preotul', 'preotii', 'diacon', 'diaconul', 'arhidiacon', 'arhidiaconul',
  'episcop', 'episcopul', 'mitropolit', 'mitropolitul', 'patriarh', 'patriarhul',
  'mironosita', 'intocmai', 'cu', 'si',
  'manastirea', 'catedrala', 'schitul',
]);

function wordsOf(text: string): string[] {
  return normalizeRomanianText(text).split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * How well `text` matches `query` (lower is better), or null when it doesn't match at all.
 * Text in parentheses also counts as a name: "Rugăciunea Domnească (Tatăl Nostru)" is an exact
 * match for "tatal nostru".
 */
export function scoreRomanianMatch(text: string, query: string): number | null {
  const queryWords = wordsOf(query);
  if (queryWords.length === 0) return null;

  const inParentheses = (text.match(/\([^)]*\)/g) ?? []).map((m) => m.slice(1, -1));
  const candidates = [text, ...inParentheses];
  let best: number | null = null;

  for (const candidate of candidates) {
    if (!matchesRomanianQuery(candidate, query)) continue;
    const words = wordsOf(candidate);
    let score: number;
    if (words.join(' ') === queryWords.join(' ')) {
      score = 0;
    } else {
      let start = 0;
      while (start < words.length && LEADING_TITLES.has(words[start])) start += 1;
      const name = words.slice(start, start + queryWords.length);
      if (name.join(' ') === queryWords.join(' ')) {
        score = 1;
      } else if (queryWords.every((q) => words.includes(q))) {
        score = 2;
      } else if (queryWords.every((q) => words.some((w) => w.startsWith(q)))) {
        score = 3;
      } else {
        score = 4;
      }
    }
    if (best === null || score < best) best = score;
  }

  return best;
}

function bestOf(...scores: (number | null)[]): number {
  const found = scores.filter((s): s is number => s !== null);
  return found.length > 0 ? Math.min(...found) : DESCRIPTION_ONLY;
}

function plus(score: number | null, extra: number): number | null {
  return score === null ? null : score + extra;
}

const bibleBooks = bibleIndexRaw as BibleBookMeta[];
const fixedCalendar = calendarFixedRaw as Record<string, FixedCalendarEntry>;
const prayersIndex = prayersIndexRaw as {
  prayers: { id: string; title: string; category: string }[];
};
const dictionary = orthodoxDictionaryRaw as { term: string; definition: string }[];

interface Ranked {
  hit: GlobalSearchHit;
  keys: number[];
}

function rankAndLimit(items: Ranked[], category: GlobalSearchCategory): GlobalSearchHit[] {
  return items
    .sort((a, b) => {
      for (let i = 0; i < Math.max(a.keys.length, b.keys.length); i += 1) {
        const diff = (a.keys[i] ?? 0) - (b.keys[i] ?? 0);
        if (diff !== 0) return diff;
      }
      return 0;
    })
    .slice(0, GROUP_LIMITS[category])
    .map((r) => r.hit);
}

function searchSaints(query: string): GlobalSearchHit[] {
  const items: Ranked[] = [];
  Object.entries(fixedCalendar).forEach(([key, entry], order) => {
    if (!matchesRomanianQuery(entry.saints.join(' '), query)) return;

    // Show the saint that matched, not always the first one of the day
    let score = DESCRIPTION_ONLY;
    let index = 0;
    entry.saints.forEach((saint, i) => {
      const s = scoreRomanianMatch(saint, query);
      if (s !== null && s < score) {
        score = s;
        index = i;
      }
    });

    const [mm, dd] = key.split('-').map(Number);
    items.push({
      hit: {
        id: `cal-${key}`,
        category: 'Sfinți',
        title: entry.saints[index],
        subtitle: `${dd} ${MONTHS_RO[mm - 1]}`,
        action: { type: 'date', month: mm - 1, day: dd },
        score,
      },
      // Exact names first, then the bigger feasts (red cross), then the first saint of the day, then date order
      keys: [score, CROSS_RANK[entry.cross] ?? 3, index, order],
    });
  });
  return rankAndLimit(items, 'Sfinți');
}

function searchPrayers(query: string): GlobalSearchHit[] {
  const items: Ranked[] = [];
  prayersIndex.prayers.forEach((p, order) => {
    if (!matchesRomanianQuery(p.title, query)) return;
    const score = bestOf(scoreRomanianMatch(p.title, query));
    items.push({
      hit: {
        id: `prayer-${p.id}`,
        category: 'Rugăciuni',
        title: p.title,
        subtitle: 'Carte de Rugăciuni',
        action: { type: 'prayers' },
        score,
      },
      keys: [score, order],
    });
  });
  return rankAndLimit(items, 'Rugăciuni');
}

function searchBible(query: string): GlobalSearchHit[] {
  const items: Ranked[] = [];
  bibleBooks.forEach((b, order) => {
    if (!matchesRomanianQuery(`${b.name} ${b.shortName}`, query)) return;
    const score = bestOf(scoreRomanianMatch(b.name, query), scoreRomanianMatch(b.shortName, query));
    items.push({
      hit: {
        id: `bible-${b.id}`,
        category: 'Biblie',
        title: b.name,
        subtitle: `${b.testament === 'VT' ? 'Vechiul' : 'Noul'} Testament · ${b.chaptersCount} cap.`,
        action: { type: 'bible', bookId: b.id, chapter: 1 },
        score,
      },
      // Ties keep the canonical order, so the Gospel of John comes before his epistles
      keys: [score, order],
    });
  });
  return rankAndLimit(items, 'Biblie');
}

function searchMonasteries(query: string): GlobalSearchHit[] {
  const items: Ranked[] = [];
  MONASTERIES.forEach((m, order) => {
    if (!matchesRomanianQuery(`${m.name} ${m.county} ${m.patronSaint}`, query)) return;
    const score = bestOf(
      scoreRomanianMatch(m.name, query),
      plus(scoreRomanianMatch(m.county, query), 1),
      plus(scoreRomanianMatch(m.patronSaint, query), 1)
    );
    items.push({
      hit: {
        id: `mon-${m.id}`,
        category: 'Mănăstiri',
        title: m.name,
        subtitle: `${m.county} · Hram: ${m.patronSaint}`,
        action: { type: 'more', section: 'pelerinaje' },
        score,
      },
      keys: [score, order],
    });
  });
  return rankAndLimit(items, 'Mănăstiri');
}

function searchDictionary(query: string): GlobalSearchHit[] {
  const items: Ranked[] = [];
  dictionary.forEach((d, order) => {
    if (!matchesRomanianQuery(`${d.term} ${d.definition}`, query)) return;
    const score = bestOf(scoreRomanianMatch(d.term, query));
    items.push({
      hit: {
        id: `dict-${d.term}`,
        category: 'Dicționar',
        title: d.term,
        subtitle: d.definition.slice(0, 90) + (d.definition.length > 90 ? '…' : ''),
        action: { type: 'more', section: 'dictionar' },
        score,
      },
      keys: [score, order],
    });
  });
  return rankAndLimit(items, 'Dicționar');
}

/**
 * Searches the whole app (offline). Results are grouped by type; inside each group exact name
 * matches come first, and the group with the best match comes first (ties keep the fixed order
 * Sfinți, Rugăciuni, Biblie, Mănăstiri, Dicționar).
 */
export function searchEverything(rawQuery: string): GlobalSearchGroup[] {
  const query = rawQuery.trim();
  if (query.length < 2) return [];

  const all: GlobalSearchGroup[] = [
    { category: 'Sfinți', hits: searchSaints(query) },
    { category: 'Rugăciuni', hits: searchPrayers(query) },
    { category: 'Biblie', hits: searchBible(query) },
    { category: 'Mănăstiri', hits: searchMonasteries(query) },
    { category: 'Dicționar', hits: searchDictionary(query) },
  ];
  const groups = all.filter((g) => g.hits.length > 0);

  return groups.sort(
    (a, b) =>
      a.hits[0].score - b.hits[0].score ||
      GLOBAL_SEARCH_CATEGORIES.indexOf(a.category) - GLOBAL_SEARCH_CATEGORIES.indexOf(b.category)
  );
}
