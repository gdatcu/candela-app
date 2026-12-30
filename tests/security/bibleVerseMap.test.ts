import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import bibleIndexRaw from '../../src/data/bible/index.json';
import verseMapRaw from '../../src/data/bible-verse-map-1988.json';
import type { BibleBookMeta } from '../../src/types/orthodox';

// src/data/bible-verse-map-1988.json: where 1988 verses (bookmarks saved before 2.6.24) are in the 1914 text
const ROOT_DIR = path.resolve(__dirname, '../..');
const BIBLE_DIR = path.join(ROOT_DIR, 'public/data/bible');
const MAP_FILE = path.join(ROOT_DIR, 'src/data/bible-verse-map-1988.json');
const index = bibleIndexRaw as BibleBookMeta[];
const books = (verseMapRaw as { about: string; books: Record<string, number[][]> }).books;

function verseCounts(id: string): number[] {
  const raw = JSON.parse(fs.readFileSync(path.join(BIBLE_DIR, `${id}.json`), 'utf8')) as {
    chapters: { n: number; v: string[] }[];
  };
  return raw.chapters.map((ch) => ch.v.length);
}

describe('Bible verse map 1988 -> 1914 (old bookmarks)', () => {
  it('is small, has numbers only, and names only known books', () => {
    expect(fs.statSync(MAP_FILE).size).toBeLessThan(16_000);
    const ids = new Set(index.map((b) => b.id));
    expect(Object.keys(books).length).toBeGreaterThan(40);
    for (const [id, runs] of Object.entries(books)) {
      expect(ids.has(id), id).toBe(true);
      for (const run of runs) {
        expect(run, id).toHaveLength(6);
        for (const n of run) expect(Number.isInteger(n), `${id} ${run}`).toBe(true);
      }
    }
  });

  it('runs are valid, in order, never overlap, and never map a verse to itself', () => {
    for (const [id, runs] of Object.entries(books)) {
      let last = [0, 0];
      for (const [chapter, from, to, , , step] of runs) {
        expect(chapter, id).toBeGreaterThan(0);
        expect(from, `${id} ${chapter}`).toBeGreaterThan(0);
        expect(to, `${id} ${chapter}`).toBeGreaterThanOrEqual(from);
        expect([0, 1], `${id} ${chapter}:${from}`).toContain(step);
        const after = chapter > last[0] || (chapter === last[0] && from > last[1]);
        expect(after, `${id} ${chapter}:${from} after ${last.join(':')}`).toBe(true);
        last = [chapter, to];
      }
      for (const [chapter, from, to, chapter1914, verse1914, step] of runs) {
        for (let v = from; v <= to; v++) {
          const now = [chapter1914, verse1914 + (v - from) * step];
          expect(now, `${id} ${chapter}:${v}`).not.toEqual([chapter, v]);
        }
      }
    }
  });

  it('every target verse exists in the 1914 text', () => {
    for (const [id, runs] of Object.entries(books)) {
      const counts = verseCounts(id);
      for (const [chapter, from, to, chapter1914, verse1914, step] of runs) {
        const last = verse1914 + (to - from) * step;
        expect(chapter1914, `${id} ${chapter}:${from}`).toBeGreaterThanOrEqual(1);
        expect(chapter1914, `${id} ${chapter}:${from}`).toBeLessThanOrEqual(counts.length);
        expect(verse1914, `${id} ${chapter}:${from}`).toBeGreaterThanOrEqual(1);
        expect(last, `${id} ${chapter}:${to}`).toBeLessThanOrEqual(counts[chapter1914 - 1]);
      }
    }
  });

  it('keeps the known changes: Ioil 3-4, Maleahi 3, Facerea 8', () => {
    expect(books.ioil).toEqual([
      [3, 1, 5, 2, 28, 1],
      [4, 1, 21, 3, 1, 1],
    ]);
    expect(books.maleahi).toEqual([[3, 19, 24, 4, 1, 1]]);
    expect(books.facerea[0]).toEqual([8, 15, 22, 8, 14, 1]);
  });
});
