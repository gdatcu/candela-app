import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import bibleIndexRaw from '../../src/data/bible/index.json';
import catismeRaw from '../../src/data/bible/catisme.json';
import type { BibleBookMeta } from '../../src/types/orthodox';

const ROOT_DIR = path.resolve(__dirname, '../..');
const BIBLE_DIR = path.join(ROOT_DIR, 'public/data/bible');
const CEDILLA_REGEX = /[şţŞŢ]/;

describe('Bible 80-book dataset & 20 Catisme integrity', () => {
  it('all 80 indexed Bible books exist in public/data/bible/, have valid chapters/verses, and zero cedilla diacritics', () => {
    const index = bibleIndexRaw as BibleBookMeta[];
    expect(index).toHaveLength(80);

    let totalVerses = 0;

    for (const meta of index) {
      const filePath = path.join(BIBLE_DIR, `${meta.id}.json`);
      expect(fs.existsSync(filePath), `Missing Bible JSON for ${meta.id}`).toBe(true);

      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
        id: string;
        name: string;
        testament: string;
        chapters: { n: number; v: string[] }[];
      };

      expect(raw.id).toBe(meta.id);
      expect(raw.testament).toBe(meta.testament);
      expect(raw.chapters.length).toBe(meta.chaptersCount);
      expect(raw.name).not.toMatch(CEDILLA_REGEX);

      for (const ch of raw.chapters) {
        expect(ch.n).toBeGreaterThan(0);
        expect(ch.v.length, `Empty chapter ${ch.n} in ${meta.id}`).toBeGreaterThan(0);
        for (const verse of ch.v) {
          expect(verse.trim().length).toBeGreaterThan(0);
          expect(verse, `Cedilla found in ${meta.id} ch.${ch.n}`).not.toMatch(CEDILLA_REGEX);
          totalVerses++;
        }
      }
    }

    expect(totalVerses).toBeGreaterThan(35_000);
  });

  it('catisme.json defines all 20 Orthodox Catisme covering Psalms 1..150 continuously', () => {
    const catisme = catismeRaw as {
      number: number;
      title: string;
      range: string;
      stari: [number, number][];
    }[];
    expect(catisme).toHaveLength(20);

    const covered = new Set<number>();
    for (let i = 0; i < 20; i++) {
      expect(catisme[i].number).toBe(i + 1);
      for (const [start, end] of catisme[i].stari) {
        expect(start).toBeLessThanOrEqual(end);
        for (let p = start; p <= end; p++) {
          covered.add(p);
        }
      }
    }

    for (let p = 1; p <= 150; p++) {
      expect(covered.has(p), `Psalm ${p} missing from catisme.json`).toBe(true);
    }
  });
});
