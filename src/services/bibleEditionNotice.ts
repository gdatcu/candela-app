import verseMapRaw from '../data/bible-verse-map-1988.json';
import type { VerseBookmark } from '../types/orthodox';

/**
 * Bookmarks saved before 2.6.24 were saved on the 1988 Bible, whose verse numbers differ from the 1914
 * Synodal text in some chapters (2,666 verses in 47 books, e.g. Facerea 8:15-22, Ioil 3-4, Maleahi 3, many
 * psalms). A bookmark keeps its chapter:verse and the text it had, so it can point at another verse now.
 * This finds those bookmarks and where their verse probably is in the 1914 text, for a one-time notice on
 * the Biblie screen and a line under each bookmark. Nothing is moved or changed: the user decides.
 */
export const BIBLE_1914_NOTICE_KEY = 'candela_bible_1914_notice_v1';

/** When the 1914 text went live (2.6.24 web upload finished): anything saved earlier was on the 1988 text. */
export const BIBLE_1914_LIVE_AT = '2026-12-29T13:05:25Z';

/** [chapter1988, verseFrom, verseTo, chapter1914, verse1914, step]; step 0 = joined into one 1914 verse. */
export type VerseRun = number[];
export type VerseMap = Record<string, VerseRun[]>;

// The JSON's own type ({ facerea: number[][], ... }) fits VerseMap as is, so no cast is needed
const VERSE_MAP: VerseMap = verseMapRaw.books;

export interface VerseRef {
  chapter: number;
  verse: number;
}

/** Where a 1988 verse is in the 1914 text, or null when its chapter and number did not change. */
export function verseIn1914(
  bookId: string,
  chapter: number,
  verse: number,
  map: VerseMap = VERSE_MAP
): VerseRef | null {
  if (!Object.prototype.hasOwnProperty.call(map, bookId)) return null;
  for (const [c, from, to, chapter1914, verse1914, step] of map[bookId]) {
    if (c === chapter && verse >= from && verse <= to) {
      return { chapter: chapter1914, verse: verse1914 + (verse - from) * step };
    }
  }
  return null;
}

/** A bookmark saved before the 1914 text went live (a missing or broken date counts as not known). */
export function savedBefore1914(bookmark: VerseBookmark, liveAt: string = BIBLE_1914_LIVE_AT): boolean {
  if (typeof bookmark.createdAt !== 'string') return false;
  const saved = Date.parse(bookmark.createdAt);
  return Number.isFinite(saved) && saved < Date.parse(liveAt);
}

export interface ShiftedBookmark {
  bookmark: VerseBookmark;
  /** Where the saved verse probably is in the 1914 text. */
  now: VerseRef;
}

/** Bookmarks from the 1988 text whose verse has another chapter:verse in the 1914 text, in list order. */
export function findShiftedBookmarks(
  bookmarks: VerseBookmark[],
  liveAt: string = BIBLE_1914_LIVE_AT,
  map: VerseMap = VERSE_MAP
): ShiftedBookmark[] {
  const shifted: ShiftedBookmark[] = [];
  for (const bookmark of bookmarks) {
    if (!savedBefore1914(bookmark, liveAt)) continue;
    const now = verseIn1914(bookmark.bookId, bookmark.chapter, bookmark.verse, map);
    if (now) shifted.push({ bookmark, now });
  }
  return shifted;
}

export function loadBible1914NoticeClosed(): boolean {
  try {
    return localStorage.getItem(BIBLE_1914_NOTICE_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveBible1914NoticeClosed(): void {
  try {
    localStorage.setItem(BIBLE_1914_NOTICE_KEY, 'closed');
  } catch {
    // Private mode or a full storage: the notice may show again next time, which is harmless
  }
}
