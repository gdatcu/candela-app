import { describe, expect, it } from 'vitest';
import calendarFixedRaw from './calendar-fixed.json';
import calendarMovableRaw from './calendar-movable.json';
import patristicQuotesRaw from './patristic-quotes.json';
import prayersIndexRaw from './prayers-index.json';
import bibleIndexRaw from './bible/index.json';
import orthodoxDictionaryRaw from './orthodox-dictionary.json';
import type {
  BibleBookMeta,
  CrossLevel,
  FastingType,
  FixedCalendarEntry,
  MovableCalendarEntry,
  PatristicQuote,
  Prayer,
} from '../types/orthodox';

const VALID_CROSS: Set<CrossLevel> = new Set(['red', 'black', 'blue', 'none']);
const VALID_FASTING: Set<FastingType> = new Set([
  'fast',
  'oil_wine',
  'fish',
  'dairy_eggs',
  'harti',
  'normal',
]);
const CEDILLA_REGEX = /[şţŞŢ]/;

describe('Dataset integrity & Romanian diacritics validation', () => {
  it('calendar-fixed.json covers all 366 days of the year (01-01 to 12-31 including 02-29)', () => {
    const fixed = calendarFixedRaw as Record<string, FixedCalendarEntry>;
    const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const expectedKeys: string[] = [];

    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, '0');
      for (let d = 1; d <= daysInMonth[m - 1]; d++) {
        expectedKeys.push(`${mm}-${String(d).padStart(2, '0')}`);
      }
    }

    expect(expectedKeys).toHaveLength(366);
    expect(Object.keys(fixed)).toHaveLength(366);

    for (const key of expectedKeys) {
      const entry = fixed[key];
      expect(entry, `Missing calendar entry for ${key}`).toBeDefined();
      expect(Array.isArray(entry.saints), `saints[] invalid for ${key}`).toBe(true);
      expect(entry.saints.length, `saints[] empty for ${key}`).toBeGreaterThan(0);
      expect(VALID_CROSS.has(entry.cross), `Invalid cross for ${key}: ${entry.cross}`).toBe(true);

      if (entry.fastingOverride) {
        expect(
          VALID_FASTING.has(entry.fastingOverride),
          `Invalid fastingOverride for ${key}`
        ).toBe(true);
      }

      for (const saint of entry.saints) {
        expect(saint.trim().length, `Empty saint string on ${key}`).toBeGreaterThan(0);
        expect(saint, `Cedilla diacritic found on ${key}: ${saint}`).not.toMatch(CEDILLA_REGEX);
      }
      if (entry.synaxarion) {
        expect(entry.synaxarion, `Cedilla diacritic in synaxarion on ${key}`).not.toMatch(
          CEDILLA_REGEX
        );
      }
    }
  });

  it('calendar-movable.json has valid entries and no cedilla diacritics', () => {
    const movable = calendarMovableRaw as MovableCalendarEntry[];
    expect(movable.length).toBeGreaterThanOrEqual(20);

    const offsets = new Set<number>();
    for (const entry of movable) {
      expect(typeof entry.easterOffset).toBe('number');
      expect(offsets.has(entry.easterOffset), `Duplicate offset ${entry.easterOffset}`).toBe(false);
      offsets.add(entry.easterOffset);
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.title).not.toMatch(CEDILLA_REGEX);
      expect(VALID_CROSS.has(entry.cross)).toBe(true);
    }

    // Core immovable Easter offsets must be present
    expect(offsets.has(0)).toBe(true); // Învierea Domnului
    expect(offsets.has(-7)).toBe(true); // Florii
    expect(offsets.has(39)).toBe(true); // Înălțarea
    expect(offsets.has(49)).toBe(true); // Rusalii
  });

  it('patristic-quotes.json has at least 60 unique quotes with proper Romanian diacritics', () => {
    const quotes = patristicQuotesRaw as PatristicQuote[];
    expect(quotes.length).toBeGreaterThanOrEqual(60);

    const ids = new Set<string>();
    for (const q of quotes) {
      expect(ids.has(q.id), `Duplicate quote id ${q.id}`).toBe(false);
      ids.add(q.id);
      expect(q.text.trim().length).toBeGreaterThan(15);
      expect(q.author.trim().length).toBeGreaterThan(3);
      expect(q.text).not.toMatch(CEDILLA_REGEX);
      expect(q.author).not.toMatch(CEDILLA_REGEX);
    }
  });

  it('prayers-index.json and all 6 prayer category JSON files match 1-to-1 with valid diacritics', async () => {
    const prayersIndex = prayersIndexRaw as {
      categories: { id: string; label: string; description: string }[];
      prayers: { id: string; title: string; category: string }[];
    };
    expect(prayersIndex.categories).toHaveLength(6);
    expect(prayersIndex.prayers.length).toBeGreaterThanOrEqual(36);

    const categoryFiles = await Promise.all([
      import('./prayers/dimineata.json'),
      import('./prayers/seara.json'),
      import('./prayers/impartasanie.json'),
      import('./prayers/acatiste.json'),
      import('./prayers/paraclise.json'),
      import('./prayers/diverse.json'),
    ]);

    const prayersById = new Map<string, Prayer>();

    for (const mod of categoryFiles) {
      for (const prayer of mod.default as Prayer[]) {
        expect(prayersById.has(prayer.id), `Duplicate prayer id ${prayer.id}`).toBe(false);
        prayersById.set(prayer.id, prayer);
        expect(prayer.title).not.toMatch(CEDILLA_REGEX);
        expect(prayer.sections.length, `Empty sections in ${prayer.id}`).toBeGreaterThan(0);
        for (const section of prayer.sections) {
          if (section.heading) expect(section.heading).not.toMatch(CEDILLA_REGEX);
          if (section.rubric) expect(section.rubric).not.toMatch(CEDILLA_REGEX);
          expect(section.paragraphs.length, `Empty paragraphs in ${prayer.id}`).toBeGreaterThan(0);
          for (const para of section.paragraphs) {
            expect(para.trim().length).toBeGreaterThan(0);
            expect(para).not.toMatch(CEDILLA_REGEX);
          }
        }
      }
    }

    for (const p of prayersIndex.prayers) {
      expect(p.title).not.toMatch(CEDILLA_REGEX);
      const found = prayersById.get(p.id);
      expect(found, `Indexed prayer ${p.id} missing from ${p.category}.json`).toBeDefined();
      expect(found?.category).toBe(p.category);
    }

    // Verify full Acatiste contain all 13 Condace and all 12 Icoase
    for (const fullAcatistId of [
      'acatistul-maicii-domnului-buna-vestire',
      'acatistul-domnului-iisus-hristos',
      'acatistul-sfantului-nicolae',
    ]) {
      const acatist = prayersById.get(fullAcatistId);
      expect(acatist, `Missing ${fullAcatistId}`).toBeDefined();
      const headings = (acatist?.sections ?? []).map((s) => s.heading ?? '');
      for (let i = 1; i <= 13; i++) {
        expect(
          headings.some((h) => h.startsWith(`Condacul ${i}`)),
          `${fullAcatistId} missing Condacul ${i}`
        ).toBe(true);
      }
      for (let i = 1; i <= 12; i++) {
        expect(
          headings.some((h) => h === `Icosul ${i}`),
          `${fullAcatistId} missing Icosul ${i}`
        ).toBe(true);
      }
    }

    // Verify full Paraclisul Maicii Domnului contains all 8 traditional Canon Odes (1, 3..9)
    const paraclis = prayersById.get('paraclisul-maicii-domnului');
    expect(paraclis).toBeDefined();
    const paraclisHeadings = (paraclis?.sections ?? []).map((s) => s.heading ?? '');
    for (const ode of ['Cântarea 1', 'Cântarea a 3-a', 'Cântarea a 4-a', 'Cântarea a 5-a', 'Cântarea a 6-a', 'Cântarea a 7-a', 'Cântarea a 8-a', 'Cântarea a 9-a']) {
      expect(
        paraclisHeadings.includes(ode),
        `paraclisul-maicii-domnului missing ${ode}`
      ).toBe(true);
    }

    const bibleIndex = bibleIndexRaw as BibleBookMeta[];
    expect(bibleIndex.length).toBeGreaterThan(0);
    for (const b of bibleIndex) {
      expect(['VT', 'NT']).toContain(b.testament);
      expect(b.chaptersCount).toBeGreaterThan(0);
      expect(b.name).not.toMatch(CEDILLA_REGEX);
    }
  });

  it('orthodox-dictionary.json has at least 40 unique terms with proper Romanian diacritics', () => {
    const entries = orthodoxDictionaryRaw as { term: string; definition: string }[];
    expect(entries.length).toBeGreaterThanOrEqual(40);

    const seenTerms = new Set<string>();
    for (const entry of entries) {
      const normalized = entry.term.trim().toLowerCase();
      expect(normalized.length).toBeGreaterThan(1);
      expect(seenTerms.has(normalized), `Duplicate dictionary term: ${entry.term}`).toBe(false);
      seenTerms.add(normalized);

      expect(entry.definition.trim().length, `Empty definition for ${entry.term}`).toBeGreaterThan(10);
      expect(entry.term, `Cedilla diacritic in term: ${entry.term}`).not.toMatch(CEDILLA_REGEX);
      expect(entry.definition, `Cedilla diacritic in definition for ${entry.term}`).not.toMatch(
        CEDILLA_REGEX
      );
    }
  });
});
