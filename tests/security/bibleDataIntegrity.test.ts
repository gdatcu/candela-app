import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import bibleIndexRaw from '../../src/data/bible/index.json';
import catismeRaw from '../../src/data/bible/catisme.json';
import type { BibleBookMeta } from '../../src/types/orthodox';

const ROOT_DIR = path.resolve(__dirname, '../..');
const BIBLE_DIR = path.join(ROOT_DIR, 'public/data/bible');
const CEDILLA_REGEX = /[şţŞŢ]/;
// Light spelling update of the 1914 text: no stress marks (erà, Ilí) and no apostrophe used as a hyphen (s’a).
// Also guards future edits: ASCII ' and ‘ as well as ’, and stress marks typed as combining characters (U+0300–U+036F).
const OLD_SPELLING_REGEX = /['‘’àèìòùÀÈÌÒÙáéíóúÁÉÍÓÚ\u0300-\u036f]/;

function readBook(id: string) {
  return JSON.parse(fs.readFileSync(path.join(BIBLE_DIR, `${id}.json`), 'utf8')) as {
    id: string;
    name: string;
    testament: string;
    chapters: { n: number; h?: string; v: string[] }[];
  };
}

describe('Bible 80-book dataset & 20 Catisme integrity', () => {
  it('all 80 indexed Bible books exist in public/data/bible/, have valid chapters/verses, and zero cedilla diacritics', () => {
    const index = bibleIndexRaw as BibleBookMeta[];
    expect(index).toHaveLength(80);

    let totalVerses = 0;
    let headings = 0;

    for (const meta of index) {
      const filePath = path.join(BIBLE_DIR, `${meta.id}.json`);
      expect(fs.existsSync(filePath), `Missing Bible JSON for ${meta.id}`).toBe(true);

      const raw = readBook(meta.id);

      expect(raw.id).toBe(meta.id);
      expect(raw.testament).toBe(meta.testament);
      expect(raw.chapters.length).toBe(meta.chaptersCount);
      expect(raw.name).not.toMatch(CEDILLA_REGEX);

      raw.chapters.forEach((ch, i) => {
        expect(ch.n, `Chapter order in ${meta.id}`).toBe(i + 1);
        expect(ch.v.length, `Empty chapter ${ch.n} in ${meta.id}`).toBeGreaterThan(0);
        if (ch.h !== undefined) {
          expect(ch.h.trim().length, `Empty heading in ${meta.id} ch.${ch.n}`).toBeGreaterThan(0);
          expect(ch.h, `Cedilla found in ${meta.id} ch.${ch.n} heading`).not.toMatch(CEDILLA_REGEX);
          expect(ch.h, `Old spelling in ${meta.id} ch.${ch.n} heading`).not.toMatch(OLD_SPELLING_REGEX);
          headings++;
        }
        for (const verse of ch.v) {
          expect(verse.trim().length).toBeGreaterThan(0);
          expect(verse, `Cedilla found in ${meta.id} ch.${ch.n}`).not.toMatch(CEDILLA_REGEX);
          expect(verse, `Old spelling in ${meta.id} ch.${ch.n}`).not.toMatch(OLD_SPELLING_REGEX);
          totalVerses++;
        }
      });
    }

    expect(totalVerses).toBeGreaterThan(36_000);
    // 151 psalm titles, Estera 1 and Plângerile 1
    expect(headings).toBe(153);
  });

  it('ships the 1914 Synodal text: its wording, chapter counts and chapter headings', () => {
    expect(readBook('facerea').chapters[0].v[1]).toMatch(/^Și pământul era nevăzut și netocmit/);
    expect(readBook('ioil').chapters).toHaveLength(3);
    expect(readBook('maleahi').chapters).toHaveLength(4);

    const psalmi = readBook('psalmi');
    expect(psalmi.chapters).toHaveLength(151);
    expect(psalmi.chapters.every((ch) => Boolean(ch.h))).toBe(true);
    expect(psalmi.chapters[49].h).toMatch(/^Întru sfârșit\. Psalmul lui David\./);
    expect(psalmi.chapters[49].v[0]).toMatch(/^Miluește-mă Dumnezeule/);

    // The long opening of Estera 1 is shown as a paragraph (BibleView: more than 300 characters)
    expect(readBook('estera').chapters[0].h!.length).toBeGreaterThan(300);
  });

  it('uses a new offline Bible cache and deletes the one that holds the 1988 text', () => {
    const read = (file: string) => fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
    const loaderName = read('src/services/bibleLoader.ts').match(/BIBLE_CACHE_NAME = '([^']+)'/)?.[1];
    expect(loaderName).toBe('candela-bible-v2');
    expect(read('vite.config.ts')).toContain(`cacheName: '${loaderName}'`);
    expect(read('src/main.tsx')).toContain("'candela-bible-v1'");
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
