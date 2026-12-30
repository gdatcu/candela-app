import { describe, expect, it } from 'vitest';
import bibleIndexRaw from '../data/bible/index.json';
import type { BibleBookMeta } from '../types/orthodox';
import { adjacentChapter } from './bibleNavigation';

const books = bibleIndexRaw as BibleBookMeta[];
const where = (bookId: string, chapter: number, step: -1 | 1, withinBook = false) => {
  const t = adjacentChapter(books, bookId, chapter, step, { withinBook });
  return t ? `${t.book.id} ${t.chapter}${t.otherBook ? ' (other book)' : ''}` : null;
};

describe('adjacentChapter (previous/next chapter buttons in the Bible reader)', () => {
  it('moves inside a book while there is a chapter', () => {
    expect(where('matei', 1, 1)).toBe('matei 2');
    expect(where('matei', 2, -1)).toBe('matei 1');
    expect(where('psalmi', 150, 1)).toBe('psalmi 151');
  });

  it("goes from a book's last chapter to the next book's first, and back to the previous book's last", () => {
    expect(where('matei', 28, 1)).toBe('marcu 1 (other book)');
    expect(where('marcu', 1, -1)).toBe('matei 28 (other book)');
    expect(where('iov', 42, 1)).toBe('psalmi 1 (other book)');
    expect(where('psalmi', 1, -1)).toBe('iov 42 (other book)');
    expect(where('psalmi', 151, 1)).toBe('pilde 1 (other book)');
    expect(where('pilde', 1, -1)).toBe('psalmi 151 (other book)');
  });

  it('crosses from the Old to the New Testament in the order of index.json', () => {
    expect(where('rugaciunea-manase', 1, 1)).toBe('matei 1 (other book)');
    expect(where('matei', 1, -1)).toBe('rugaciunea-manase 1 (other book)');
  });

  it('has nothing before Facerea 1 or after the last chapter of the last book', () => {
    expect(books[0].id).toBe('facerea');
    expect(where('facerea', 1, -1)).toBeNull();
    expect(where('facerea', 1, 1)).toBe('facerea 2');
    const last = books[books.length - 1];
    expect(last.id).toBe('apocalipsa');
    expect(where(last.id, last.chaptersCount, 1)).toBeNull();
    expect(where(last.id, last.chaptersCount, -1)).toBe(`${last.id} ${last.chaptersCount - 1}`);
  });

  it('passes through one-chapter books in both directions', () => {
    expect(where('avdie', 1, -1)).toBe('ioil 3 (other book)');
    expect(where('avdie', 1, 1)).toBe('iona 1 (other book)');
    // One-chapter books next to each other: Epistola lui Ieremia -> Cântarea celor trei tineri, Susana <-> Bel și Balaurul, 2 Ioan -> 3 Ioan
    expect(where('epistola-ieremia', 1, 1)).toBe('cantarea-trei-tineri 1 (other book)');
    expect(where('cantarea-trei-tineri', 1, 1)).toBe('3-ezdra 1 (other book)');
    expect(where('susana', 1, 1)).toBe('bel-si-balaurul 1 (other book)');
    expect(where('bel-si-balaurul', 1, -1)).toBe('susana 1 (other book)');
    expect(where('2-ioan', 1, 1)).toBe('3-ioan 1 (other book)');
    expect(where('iuda', 1, 1)).toBe('apocalipsa 1 (other book)');
  });

  it('the Psaltire keeps its own ends (Ps. 1 and Ps. 151)', () => {
    expect(where('psalmi', 1, -1, true)).toBeNull();
    expect(where('psalmi', 151, 1, true)).toBeNull();
    expect(where('psalmi', 1, 1, true)).toBe('psalmi 2');
    expect(where('psalmi', 151, -1, true)).toBe('psalmi 150');
  });

  it('walking "next" from Facerea 1 visits every chapter of every book once, in order, and back again', () => {
    const total = books.reduce((sum, b) => sum + b.chaptersCount, 0);
    const forward: string[] = [];
    let at: { id: string; chapter: number } | null = { id: 'facerea', chapter: 1 };
    while (at) {
      forward.push(`${at.id} ${at.chapter}`);
      const t = adjacentChapter(books, at.id, at.chapter, 1);
      at = t ? { id: t.book.id, chapter: t.chapter } : null;
      if (forward.length > total) break;
    }
    const expected = books.flatMap((b) =>
      Array.from({ length: b.chaptersCount }, (_, i) => `${b.id} ${i + 1}`)
    );
    expect(forward).toEqual(expected);

    const backward: string[] = [];
    const last = books[books.length - 1];
    at = { id: last.id, chapter: last.chaptersCount };
    while (at) {
      backward.push(`${at.id} ${at.chapter}`);
      const t = adjacentChapter(books, at.id, at.chapter, -1);
      at = t ? { id: t.book.id, chapter: t.chapter } : null;
      if (backward.length > total) break;
    }
    expect(backward).toEqual([...expected].reverse());
  });

  it('returns nothing for an unknown book', () => {
    expect(where('nu-exista', 1, 1)).toBeNull();
  });
});
