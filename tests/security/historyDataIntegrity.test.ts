import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { HISTORY_CACHE_NAME, HISTORY_MONTHS } from '../../src/services/historyLoader';
import type { HistoryMonth } from '../../src/types/orthodox';

// „Pe această zi” (2.6.49): one event per day from the history of the Romanian Orthodox Church ("bor") or of
// Romania ("ro"), written fresh for Candela, every fact backed by two sources from different websites.
const ROOT_DIR = path.resolve(__dirname, '../..');
const HISTORY_DIR = path.join(ROOT_DIR, 'public/data/history');
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CEDILLA = /[şţŞŢ]/;
const READ_ONLY_HOSTS = ['doxologia.ro', 'basilica.ro', 'crestinortodox.ro', 'ziarullumina.ro'];
const LAST_YEAR = 2026;
const mm = (month: number) => String(month).padStart(2, '0');
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');
// ro.wikipedia.org and en.wikipedia.org are one site: compare registrable domains
const site = (url: string) => {
  const parts = host(url).split('.');
  const twoLevel = parts.length >= 3 && ['co', 'com', 'org', 'gov', 'ac'].includes(parts[parts.length - 2]) && parts[parts.length - 1].length === 2;
  return parts.slice(twoLevel ? -3 : -2).join('.');
};
const isReadOnlyHost = (h: string) => READ_ONLY_HOSTS.some((f) => h === f || h.endsWith(`.${f}`));
const readMonth = (month: number) =>
  JSON.parse(fs.readFileSync(path.join(HISTORY_DIR, `${mm(month)}.json`), 'utf8')) as HistoryMonth;

describe('„Pe această zi” (public/data/history/) integrity', () => {
  it('ships one file per listed month and no other file', () => {
    expect(fs.readdirSync(HISTORY_DIR).sort()).toEqual(HISTORY_MONTHS.map((m) => `${mm(m)}.json`));
  });

  for (const month of HISTORY_MONTHS) {
    describe(`month ${mm(month)}`, () => {
      const data = readMonth(month);

      it('has at most one event per day, in order, on real dates of the month (a day without one shows no card)', () => {
        expect(data.month).toBe(month);
        expect(data.events.length, 'events').toBeGreaterThan(0);
        const days = Array.from({ length: DAYS_IN_MONTH[month - 1] }, (_, i) => `${mm(month)}-${String(i + 1).padStart(2, '0')}`);
        const listed = data.events.map((e) => e.day);
        expect(listed, 'days in calendar order, each once').toEqual(days.filter((d) => listed.includes(d)));
        for (const d of listed) expect(days, d).toContain(d);
        for (const e of data.events) expect(['bor', 'ro'], e.day).toContain(e.kind);
        // A complete month is balanced between the Church and Romania on its own
        if (data.events.length === days.length) {
          const bor = data.events.filter((e) => e.kind === 'bor').length / data.events.length;
          expect(bor, 'share of Church history').toBeGreaterThanOrEqual(0.35);
          expect(bor, 'share of Church history').toBeLessThanOrEqual(0.65);
        }
      });

      it('each event is a short plain Romanian text with its year, comma-below ș and ț', () => {
        for (const e of data.events) {
          expect(Number.isInteger(e.year) && e.year >= 1 && e.year <= LAST_YEAR, `${e.day}: year ${e.year}`).toBe(true);
          expect(e.title.length, `${e.day}: title`).toBeGreaterThanOrEqual(5);
          expect(e.title.length, `${e.day}: title`).toBeLessThanOrEqual(90);
          expect(e.title, `${e.day}: title ends with a period`).not.toMatch(/\.$/);
          expect(e.paragraphs.length, `${e.day}: paragraphs`).toBeGreaterThanOrEqual(1);
          expect(e.paragraphs.length, `${e.day}: paragraphs`).toBeLessThanOrEqual(3);
          const body = e.paragraphs.join('\n');
          expect(body.length, `${e.day}: length`).toBeGreaterThanOrEqual(350);
          expect(body.length, `${e.day}: length`).toBeLessThanOrEqual(1000);
          expect(body, `${e.day}: the year in the text`).toContain(String(e.year));
          if (e.oldStyle) expect(body, `${e.day}: old style said`).toMatch(/stil vechi|calendarul iulian|calendarul de atunci|calendarul vechi/i);
          for (const text of [e.title, ...e.paragraphs]) {
            expect(text, `${e.day}: spaces at the ends`).toBe(text.trim());
            expect(text, `${e.day}: cedilla ş/ţ`).not.toMatch(CEDILLA);
            expect(text, `${e.day}: ASCII quote`).not.toContain('"');
            expect(text, `${e.day}: markup or link`).not.toMatch(/[<>]|https?:\/\/|www\./);
            expect(text, `${e.day}: old spelling sînt`).not.toMatch(/\bs[iî]nt\b/i);
          }
        }
      });

      it('sources on 2+ sites, read-only sites marked, every source cited; facts on 2 sites, one date fact, numbers sourced', () => {
        for (const e of data.events) {
          const siteOf = new Map(e.sources.map((s) => [s.id, site(s.url)]));
          expect(new Set(e.sources.map((s) => s.id)).size, `${e.day}: duplicate source id`).toBe(e.sources.length);
          expect(new Set(siteOf.values()).size, `${e.day}: sites`).toBeGreaterThanOrEqual(2);
          for (const s of e.sources) {
            expect(s.url, `${e.day} ${s.id}`).toMatch(/^https:\/\//);
            if (isReadOnlyHost(host(s.url))) {
              expect(s.readOnly, `${e.day} ${s.id}: read-only`).toBe(true);
              expect(s.publicDomain, `${e.day} ${s.id}: not PD`).not.toBe(true);
            }
            if (s.publicDomain) expect(s.note?.trim().length ?? 0, `${e.day} ${s.id}: edition note`).toBeGreaterThan(10);
            expect(e.facts.some((f) => f.sources.includes(s.id)), `${e.day} ${s.id}: cited by no fact`).toBe(true);
          }
          expect(e.facts.length, `${e.day}: facts`).toBeGreaterThanOrEqual(3);
          const dateFacts = e.facts.filter((f) => f.date);
          expect(dateFacts.length, `${e.day}: one date fact`).toBe(1);
          expect(dateFacts[0].claim, `${e.day}: date fact has the year`).toContain(String(e.year));
          for (const f of e.facts) {
            for (const id of f.sources) expect(siteOf.has(id), `${e.day}: unknown source ${id}`).toBe(true);
            const sites = new Set(f.sources.map((id) => siteOf.get(id)));
            if (f.tradition && !f.date) expect(f.sources.length, `${e.day}: ${f.claim}`).toBeGreaterThanOrEqual(1);
            else expect(sites.size, `${e.day}: ${f.claim}`).toBeGreaterThanOrEqual(2);
          }
          const body = e.paragraphs.join('\n');
          if (e.facts.some((f) => f.tradition)) expect(body.toLowerCase(), `${e.day}: tradition`).toContain('după tradiție');
          const claimNumbers = new Set(e.facts.flatMap((f) => f.claim.match(/\d+/g) ?? []));
          for (const n of `${e.title}\n${body}`.match(/\d+/g) ?? []) {
            expect(claimNumbers.has(n), `${e.day}: number ${n} has no fact`).toBe(true);
          }
        }
      });
    });
  }

  it('over the whole year, Romanian history and the history of the Church each make up 35-65% of the events', () => {
    const all = HISTORY_MONTHS.flatMap((m) => readMonth(m).events);
    const bor = all.filter((e) => e.kind === 'bor').length / all.length;
    expect(bor).toBeGreaterThanOrEqual(0.35);
    expect(bor).toBeLessThanOrEqual(0.65);
  });

  it('the history files are cached for offline use apart from the precache', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain(`cacheName: '${HISTORY_CACHE_NAME}'`);
    expect(viteConfig).toMatch(/globIgnores:\s*\[[^\]]*'data\/history\/\*\*'/);
    expect(viteConfig).toMatch(/urlPattern: \/\\\/data\\\/history\\\/\.\*\\\.json\$\/i,\s*\n\s*handler: 'StaleWhileRevalidate'/);
  });
});
