import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import calendarFixedRaw from '../../src/data/calendar-fixed.json';
import { LIVES_CACHE_NAME, LIVES_MONTHS } from '../../src/services/livesLoader';
import type { FixedCalendarEntry, SaintLivesMonth } from '../../src/types/orthodox';

// The full saints' lives (item 27): written fresh for Candela, every name, date, place and number backed by
// two sources from different websites (or marked as tradition), checked here so a later edit cannot drop a rule.
const ROOT_DIR = path.resolve(__dirname, '../..');
const LIVES_DIR = path.join(ROOT_DIR, 'public/data/lives');
const calendar = calendarFixedRaw as Record<string, FixedCalendarEntry>;
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CEDILLA = /[şţŞŢ]/;
// Sites read for facts only: never copied, never public domain
const READ_ONLY_HOSTS = ['doxologia.ro', 'basilica.ro', 'crestinortodox.ro', 'ziarullumina.ro'];
const LAST_YEAR = 2026;
// One life: 3,000-6,000 characters in 4-7 sections. Each other calendar line the page also tells (item 29: every line of
// the day, January to June) has its own section(s): up to 2 more sections and 2,500 more characters per line.
const MAX_CHARS = 6000;
const CHARS_PER_OTHER_LINE = 2500;
const MAX_SECTIONS = 7;
const SECTIONS_PER_OTHER_LINE = 2;

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const isReadOnlyHost = (h: string) => READ_ONLY_HOSTS.some((f) => h === f || h.endsWith(`.${f}`));
const mm = (month: number) => String(month).padStart(2, '0');

function readMonth(month: number): SaintLivesMonth {
  return JSON.parse(fs.readFileSync(path.join(LIVES_DIR, `${mm(month)}.json`), 'utf8')) as SaintLivesMonth;
}

describe('Saints\u2019 lives (public/data/lives/) integrity', () => {
  it('ships one file per listed month and no other file', () => {
    const files = fs.readdirSync(LIVES_DIR).sort();
    expect(files).toEqual(LIVES_MONTHS.map((m) => `${mm(m)}.json`));
  });

  for (const month of LIVES_MONTHS) {
    describe(`month ${mm(month)}`, () => {
      const data = readMonth(month);

      it('has a life for every day, in order, named exactly as in calendar-fixed.json', () => {
        expect(data.month).toBe(month);
        const days = Array.from({ length: DAYS_IN_MONTH[month - 1] }, (_, i) => `${mm(month)}-${String(i + 1).padStart(2, '0')}`);
        expect(data.lives.map((l) => l.day)).toEqual(days);
        for (const life of data.lives) {
          const lines = calendar[life.day].saints;
          expect(life.saints[0], `${life.day}: first calendar line`).toBe(lines[0]);
          for (const saint of life.saints) expect(lines, `${life.day}: ${saint}`).toContain(saint);
          expect(life.saints, `${life.day}: saints in calendar order, each once`).toEqual(lines.filter((line) => life.saints.includes(line)));
          expect(life.title.trim().length, `${life.day}: title`).toBeGreaterThan(3);
        }
      });

      it('a page that tells several calendar lines says where each one begins (saintStarts, for „În această pagină”)', () => {
        for (const life of data.lives) {
          if (life.saints.length < 2) {
            expect(life.saintStarts, `${life.day}: saintStarts on a one-line page`).toBeUndefined();
            continue;
          }
          const starts = life.saintStarts ?? [];
          expect(starts.length, `${life.day}: one start per calendar line`).toBe(life.saints.length);
          expect(starts[0], `${life.day}: the first line starts the page`).toBe(0);
          expect(new Set(starts).size, `${life.day}: two lines start at the same section`).toBe(starts.length);
          for (const start of starts) {
            expect(Number.isInteger(start), `${life.day}: start ${start}`).toBe(true);
            expect(start, `${life.day}: start ${start}`).toBeGreaterThanOrEqual(0);
            expect(start, `${life.day}: start ${start}`).toBeLessThan(life.sections.length);
          }
        }
      });

      it('each life is 3,000-6,000 characters in 4-7 headed sections (more for each other calendar line it tells), plain Romanian with comma-below ș and ț', () => {
        for (const life of data.lives) {
          const otherLines = life.saints.length - 1;
          expect(life.sections.length, `${life.day}: sections`).toBeGreaterThanOrEqual(4);
          expect(life.sections.length, `${life.day}: sections`).toBeLessThanOrEqual(MAX_SECTIONS + SECTIONS_PER_OTHER_LINE * otherLines);
          const headings = life.sections.map((s) => s.heading.trim().toLowerCase());
          expect(new Set(headings).size, `${life.day}: two sections with the same heading`).toBe(headings.length);
          const paragraphs = life.sections.flatMap((s) => s.paragraphs);
          const chars = paragraphs.join('\n').length;
          expect(chars, `${life.day}: length`).toBeGreaterThanOrEqual(3000);
          expect(chars, `${life.day}: length`).toBeLessThanOrEqual(MAX_CHARS + CHARS_PER_OTHER_LINE * otherLines);
          const all = [life.title, ...life.sections.map((s) => s.heading), ...paragraphs];
          for (const section of life.sections) {
            expect(section.heading.trim().length, `${life.day}: heading`).toBeGreaterThan(0);
            expect(section.paragraphs.length, `${life.day}: ${section.heading}`).toBeGreaterThan(0);
          }
          for (const text of all) {
            expect(text, `${life.day}: spaces at the ends`).toBe(text.trim());
            expect(text.length, `${life.day}: empty text`).toBeGreaterThan(0);
            expect(text, `${life.day}: cedilla ş/ţ`).not.toMatch(CEDILLA);
            expect(text, `${life.day}: ASCII quote instead of „...”`).not.toContain('"');
            expect(text, `${life.day}: markup or link in the text`).not.toMatch(/[<>]|https?:\/\/|www\./);
            expect(text, `${life.day}: old spelling sînt`).not.toMatch(/\bs[iî]nt\b/i);
          }
        }
      });

      it('each life lists 3+ sources from 3+ sites; read-only sites are marked and public-domain books name the edition', () => {
        for (const life of data.lives) {
          expect(life.sources.length, `${life.day}: sources`).toBeGreaterThanOrEqual(3);
          const ids = life.sources.map((s) => s.id);
          expect(new Set(ids).size, `${life.day}: duplicate source id`).toBe(ids.length);
          expect(new Set(life.sources.map((s) => host(s.url))).size, `${life.day}: sites`).toBeGreaterThanOrEqual(3);
          for (const source of life.sources) {
            expect(source.url, `${life.day} ${source.id}`).toMatch(/^https:\/\//);
            expect(source.title.trim().length, `${life.day} ${source.id}: title`).toBeGreaterThan(0);
            if (isReadOnlyHost(host(source.url))) {
              expect(source.readOnly, `${life.day} ${source.id}: read-only site`).toBe(true);
              expect(source.publicDomain, `${life.day} ${source.id}: not public domain`).not.toBe(true);
            }
            if (source.publicDomain) {
              expect(source.note?.trim().length ?? 0, `${life.day} ${source.id}: edition note`).toBeGreaterThan(10);
            }
          }
        }
      });

      it('every fact has 2 sources from different sites (or is marked tradition and said so), and every number in the text is a sourced fact', () => {
        for (const life of data.lives) {
          const hostOf = new Map(life.sources.map((s) => [s.id, host(s.url)]));
          expect(life.facts.length, `${life.day}: facts`).toBeGreaterThanOrEqual(8);
          const text = life.sections.flatMap((s) => [s.heading, ...s.paragraphs]).join('\n');
          for (const fact of life.facts) {
            expect(fact.claim.trim().length, `${life.day}: empty claim`).toBeGreaterThan(0);
            for (const id of fact.sources) expect(hostOf.has(id), `${life.day}: unknown source ${id}`).toBe(true);
            const sites = new Set(fact.sources.map((id) => hostOf.get(id)));
            if (fact.tradition) {
              expect(fact.sources.length, `${life.day}: ${fact.claim}`).toBeGreaterThanOrEqual(1);
            } else {
              expect(sites.size, `${life.day}: ${fact.claim}`).toBeGreaterThanOrEqual(2);
            }
          }
          // A life with tradition facts must say „după tradiție” at least once. This cannot tie each tradition
          // fact to its own sentence: that each such passage is attributed in the text (după tradiție, sinaxarul
          // spune, ... povestește) is checked when the month is written and in the review, not here.
          if (life.facts.some((f) => f.tradition)) {
            expect(text.toLowerCase(), `${life.day}: tradition not said in the text`).toContain('după tradiție');
          }
          const claimNumbers = new Set(life.facts.flatMap((f) => f.claim.match(/\d+/g) ?? []));
          const body = life.sections.flatMap((s) => s.paragraphs).join('\n');
          for (const n of body.match(/\d+/g) ?? []) {
            expect(claimNumbers.has(n), `${life.day}: number ${n} has no fact`).toBe(true);
          }
        }
      });

      it('years are plausible: born before died, nothing after 2026, no lifespan over 120 years', () => {
        for (const life of data.lives) {
          const body = life.sections.flatMap((s) => s.paragraphs).join('\n');
          for (const y of body.match(/\b\d{4}\b/g) ?? []) {
            expect(Number(y), `${life.day}: year ${y}`).toBeLessThanOrEqual(LAST_YEAR);
          }
          const { born, died } = life.years ?? {};
          for (const v of [born, died]) if (v !== undefined) expect(Number.isInteger(v), `${life.day}: year`).toBe(true);
          if (died !== undefined) expect(died, `${life.day}: died`).toBeLessThanOrEqual(LAST_YEAR);
          if (born !== undefined && died !== undefined) {
            expect(born, `${life.day}: born before died`).toBeLessThan(died);
            expect(died - born, `${life.day}: lifespan`).toBeLessThanOrEqual(120);
          }
        }
      });
    });
  }

  it('the lives are cached for offline use apart from the precache', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain(`cacheName: '${LIVES_CACHE_NAME}'`);
    expect(viteConfig).toMatch(/globIgnores:\s*\[[^\]]*'data\/lives\/\*\*'/);
    expect(viteConfig).toMatch(/urlPattern: \/\\\/data\\\/lives\\\/\.\*\\\.json\$\/i,\s*\n\s*handler: 'StaleWhileRevalidate'/);
  });
});
