import { describe, expect, it } from 'vitest';
import bibleIndexRaw from '../data/bible/index.json';
import { getCalendarDay } from './orthodoxCalendar';
import {
  getAllReferencedLectionaryPassages,
  getDailyLectionary,
} from './dailyLectionary';
import type { BibleBookMeta } from '../types/orthodox';

const CEDILLA_REGEX = /[şţŞŢ]/;
const bibleMap = new Map(
  (bibleIndexRaw as BibleBookMeta[]).map((b) => [b.id, b])
);

describe('v2.0 Daily Orthodox Lectionary (Apostolul & Evanghelia zilei)', () => {
  it('references only valid Bible books and chapters with proper Romanian diacritics', () => {
    const passages = getAllReferencedLectionaryPassages();
    expect(passages.length).toBeGreaterThanOrEqual(40);

    for (const p of passages) {
      const book = bibleMap.get(p.bookId);
      expect(book, `Unknown Bible bookId in lectionary: ${p.bookId}`).toBeDefined();
      expect(p.chapter).toBeGreaterThanOrEqual(1);
      expect(p.chapter).toBeLessThanOrEqual(book!.chaptersCount);
      expect(p.reference).not.toMatch(CEDILLA_REGEX);
    }
  });

  it('returns canonical readings for Christmas, Epiphany, St. Nicholas, and Orthodox Pascha', () => {
    const christmas = getDailyLectionary(getCalendarDay(new Date(2026, 11, 25)));
    expect(christmas.gospel.bookId).toBe('matei');
    expect(christmas.gospel.chapter).toBe(2);

    const epiphany = getDailyLectionary(getCalendarDay(new Date(2026, 0, 6)));
    expect(epiphany.gospel.bookId).toBe('matei');
    expect(epiphany.gospel.chapter).toBe(3);

    const stNicholas = getDailyLectionary(getCalendarDay(new Date(2026, 11, 6)));
    expect(stNicholas.gospel.bookId).toBe('luca');
    expect(stNicholas.gospel.chapter).toBe(6);

    // Orthodox Easter 2026 is April 12
    const pascha2026 = getDailyLectionary(getCalendarDay(new Date(2026, 3, 12)));
    expect(pascha2026.apostle.bookId).toBe('faptele-apostolilor');
    expect(pascha2026.gospel.bookId).toBe('ioan');
    expect(pascha2026.gospel.chapter).toBe(1);
  });
});
