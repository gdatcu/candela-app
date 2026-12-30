import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VerseBookmark } from '../types/orthodox';
import {
  BIBLE_1914_LIVE_AT,
  BIBLE_1914_NOTICE_KEY,
  findShiftedBookmarks,
  loadBible1914NoticeClosed,
  saveBible1914NoticeClosed,
  savedBefore1914,
  verseIn1914,
} from './bibleEditionNotice';

const BEFORE = '2026-12-20T09:00:00.000Z';
const AFTER = '2026-12-30T09:00:00.000Z';

function bookmark(bookId: string, chapter: number, verse: number, createdAt = BEFORE): VerseBookmark {
  return {
    id: `${bookId}:${chapter}:${verse}`,
    bookId,
    bookName: bookId,
    chapter,
    verse,
    text: 'Textul salvat din ediția 1988.',
    createdAt,
  };
}

describe('verseIn1914 (1988 verse numbers in the 1914 text)', () => {
  it('finds verses that moved inside a chapter, and joined verses', () => {
    expect(verseIn1914('facerea', 8, 15)).toEqual({ chapter: 8, verse: 14 });
    expect(verseIn1914('facerea', 8, 22)).toEqual({ chapter: 8, verse: 21 });
    expect(verseIn1914('facerea', 13, 7)).toEqual({ chapter: 13, verse: 8 });
    // The 1914 text joins Psalm 2:1-2 into one verse, so the later verses move back by one
    expect(verseIn1914('psalmi', 2, 2)).toEqual({ chapter: 2, verse: 1 });
    expect(verseIn1914('matei', 9, 2)).toEqual({ chapter: 9, verse: 3 });
  });

  it('follows the chapter changes in Ioil and Maleahi', () => {
    expect(verseIn1914('ioil', 3, 1)).toEqual({ chapter: 2, verse: 28 });
    expect(verseIn1914('ioil', 3, 5)).toEqual({ chapter: 2, verse: 32 });
    expect(verseIn1914('ioil', 4, 1)).toEqual({ chapter: 3, verse: 1 });
    expect(verseIn1914('maleahi', 3, 19)).toEqual({ chapter: 4, verse: 1 });
    expect(verseIn1914('maleahi', 3, 24)).toEqual({ chapter: 4, verse: 6 });
  });

  it('gives null when the number did not change or the book is unknown', () => {
    expect(verseIn1914('facerea', 1, 1)).toBeNull();
    expect(verseIn1914('facerea', 8, 14)).toBeNull();
    expect(verseIn1914('psalmi', 2, 1)).toBeNull();
    expect(verseIn1914('ioan', 1, 1)).toBeNull();
    expect(verseIn1914('nu-exista', 1, 1)).toBeNull();
    expect(verseIn1914('constructor', 1, 1)).toBeNull();
  });

  it('reads a run with step 0 as verses joined into one', () => {
    const map = { carte: [[5, 10, 12, 5, 9, 0] as [number, number, number, number, number, number]] };
    expect(verseIn1914('carte', 5, 10, map)).toEqual({ chapter: 5, verse: 9 });
    expect(verseIn1914('carte', 5, 12, map)).toEqual({ chapter: 5, verse: 9 });
    expect(verseIn1914('carte', 5, 13, map)).toBeNull();
  });
});

describe('findShiftedBookmarks', () => {
  it('lists only bookmarks saved before the 1914 text went live whose verse moved', () => {
    const moved = bookmark('facerea', 8, 22);
    const same = bookmark('facerea', 1, 1);
    const savedOn1914 = bookmark('facerea', 8, 21, AFTER);
    const nt = bookmark('matei', 9, 2);
    expect(findShiftedBookmarks([moved, same, savedOn1914, nt])).toEqual([
      { bookmark: moved, now: { chapter: 8, verse: 21 } },
      { bookmark: nt, now: { chapter: 9, verse: 3 } },
    ]);
  });

  it('uses the moment 2.6.24 went live as the limit', () => {
    expect(savedBefore1914(bookmark('ioil', 3, 1, '2026-12-29T13:05:24Z'))).toBe(true);
    expect(savedBefore1914(bookmark('ioil', 3, 1, BIBLE_1914_LIVE_AT))).toBe(false);
  });

  it('leaves out bookmarks with a missing or broken date', () => {
    const broken = { ...bookmark('ioil', 3, 1), createdAt: 'ieri' };
    const missing = { ...bookmark('ioil', 3, 1) } as Partial<VerseBookmark>;
    delete missing.createdAt;
    expect(findShiftedBookmarks([broken, missing as VerseBookmark])).toEqual([]);
  });
});

describe('the notice is shown once', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('remembers on this device that it was closed', () => {
    expect(loadBible1914NoticeClosed()).toBe(false);
    saveBible1914NoticeClosed();
    expect(localStorage.getItem(BIBLE_1914_NOTICE_KEY)).toBe('closed');
    expect(loadBible1914NoticeClosed()).toBe(true);
  });

  it('does not break when storage is not available', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(loadBible1914NoticeClosed()).toBe(false);
    expect(() => saveBible1914NoticeClosed()).not.toThrow();
  });
});
