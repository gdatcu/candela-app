import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import calendarFixed from '../data/calendar-fixed.json';
import type { SaintLivesMonth } from '../types/orthodox';
import { APP_VERSION } from './appUpdater';
import {
  clearLivesMemoryCache,
  getLivesMonthUrl,
  hasSaintLife,
  lifeButtonLabel,
  lifeContents,
  lifeKind,
  lifeReportUrl,
  LIVES_MONTHS,
  loadLivesMonth,
  loadSaintLife,
  uncoveredSaints,
  warmLivesForDate,
} from './livesLoader';

const january = {
  month: 1,
  lives: [
    {
      day: '01-17',
      saints: ['Sfântul Cuvios Antonie cel Mare'],
      title: 'Sfântul Cuvios Antonie cel Mare',
      sections: [{ heading: 'Obârșia', paragraphs: ['Text.'] }],
      sources: [],
      facts: [],
    },
  ],
};

function mockFetch() {
  return vi.fn().mockResolvedValue({ ok: true, json: async () => january });
}

describe('livesLoader service', () => {
  beforeEach(() => clearLivesMemoryCache());
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (navigator as { onLine?: boolean }).onLine;
  });

  it('has January to July and knows which days have a life', () => {
    expect(LIVES_MONTHS).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(hasSaintLife('01-17')).toBe(true);
    expect(hasSaintLife('02-29')).toBe(true);
    expect(hasSaintLife('03-01')).toBe(true);
    expect(hasSaintLife('03-31')).toBe(true);
    expect(hasSaintLife('04-01')).toBe(true);
    expect(hasSaintLife('04-30')).toBe(true);
    expect(hasSaintLife('05-01')).toBe(true);
    expect(hasSaintLife('05-31')).toBe(true);
    expect(hasSaintLife('06-01')).toBe(true);
    expect(hasSaintLife('06-30')).toBe(true);
    expect(hasSaintLife('07-01')).toBe(true);
    expect(hasSaintLife('07-31')).toBe(true);
    expect(hasSaintLife('08-01')).toBe(false);
    expect(hasSaintLife('12-31')).toBe(false);
    expect(hasSaintLife('1-17')).toBe(false);
    expect(getLivesMonthUrl(1)).toBe('/data/lives/01.json');
    expect(getLivesMonthUrl(2)).toBe('/data/lives/02.json');
    expect(getLivesMonthUrl(3)).toBe('/data/lives/03.json');
    expect(getLivesMonthUrl(4)).toBe('/data/lives/04.json');
    expect(getLivesMonthUrl(5)).toBe('/data/lives/05.json');
    expect(getLivesMonthUrl(6)).toBe('/data/lives/06.json');
    expect(getLivesMonthUrl(7)).toBe('/data/lives/07.json');
  });

  it('labels the Azi button by what the day tells, on every day of the calendar', () => {
    const labels = ['Citește despre praznic', 'Citește istoria zilei', 'Citește viețile sfinților', 'Citește viața întreagă'];
    const days = Object.keys(calendarFixed).sort();
    expect(days).toHaveLength(366);
    for (const day of days) expect(labels, day).toContain(lifeButtonLabel(day));

    // January to June, the months with lives: every feast and every day's history, exactly
    const janToJun = days.filter((day) => Number(day.slice(0, 2)) <= 6);
    expect(janToJun).toHaveLength(182);
    expect(janToJun.filter((day) => lifeButtonLabel(day) === 'Citește despre praznic')).toEqual([
      '01-01', '01-04', '01-05', '01-06', '01-07', '02-02', '03-24', '03-25', '03-26', '05-07', '06-24', '06-29', '06-30',
    ]);
    expect(janToJun.filter((day) => lifeButtonLabel(day) === 'Citește istoria zilei')).toEqual([
      '01-16', '01-27', '01-29', '02-22', '02-24', '03-13', '05-02', '05-25', '06-08', '06-28',
    ]);
    // July: the Synaxis of the Archangel Gabriel and the forefeast of the Cross are feasts, 23 July tells the translation of relics
    const july = days.filter((day) => day.startsWith('07-'));
    expect(july).toHaveLength(31);
    expect(july.filter((day) => lifeButtonLabel(day) === 'Citește despre praznic')).toEqual(['07-13', '07-31']);
    expect(july.filter((day) => lifeButtonLabel(day) === 'Citește istoria zilei')).toEqual(['07-23']);
    expect(july.filter((day) => lifeButtonLabel(day) === 'Citește viața întreagă')).toEqual(['07-16', '07-20', '07-22', '07-24', '07-27']);
    // A saint's day whose page tells more than one calendar line says „viețile sfinților” (2.6.47), on every day
    for (const day of days) {
      const lines = (calendarFixed as Record<string, { saints: string[] }>)[day].saints;
      if (lifeKind(lines[0]) !== 'saint') continue;
      const several = lines.length > 1 || /^(Sfinții|Sfintele)\b/.test(lines[0]);
      expect(lifeButtonLabel(day), day).toBe(several ? 'Citește viețile sfinților' : 'Citește viața întreagă');
    }
    expect(lifeButtonLabel('01-17')).toBe('Citește viețile sfinților');
    expect(lifeButtonLabel('01-02')).toBe('Citește viețile sfinților');
    expect(lifeButtonLabel('04-23')).toBe('Citește viața întreagă');
    expect(lifeButtonLabel('01-30')).toBe('Citește viețile sfinților');
    expect(lifeButtonLabel('05-21')).toBe('Citește viețile sfinților');
    // Sts Peter and Paul: a feast, not only two lives
    expect(lifeKind('Sfinții Apostoli Petru și Pavel')).toBe('feast');
    expect(lifeKind('Aducerea moaștelor Sfântului Ierarh Nichifor, Patriarhul Constantinopolului')).toBe('commemoration');
    expect(lifeKind('Sfântul Cuvios Antonie cel Mare')).toBe('saint');
    // A day outside the calendar keeps the old label
    expect(lifeButtonLabel('13-01')).toBe('Citește viața întreagă');
  });

  it('lists the calendar lines a page does not tell yet', () => {
    expect(
      uncoveredSaints({
        day: '01-01',
        saints: ['Tăierea-împrejur cea după trup a Domnului', 'Sfântul Ierarh Vasile cel Mare, Arhiepiscopul Cezareei Capadociei'],
      })
    ).toEqual(['Sfânta Emilia (mama Sfântului Vasile cel Mare)']);
    expect(uncoveredSaints({ day: '06-29', saints: ['Sfinții Apostoli Petru și Pavel'] })).toEqual([]);
    expect(uncoveredSaints({ day: '13-01', saints: [] })).toEqual([]);
  });

  it('lists the calendar lines a page tells with the section where each begins', () => {
    const s = { heading: 'H', paragraphs: ['P'] };
    expect(lifeContents({ saints: ['A', 'B'], saintStarts: [0, 2], sections: [s, s, s] })).toEqual([
      { saint: 'A', section: 0 },
      { saint: 'B', section: 2 },
    ]);
    // An older cached file without saintStarts (or a start past the last section) still names the lines, without a link
    expect(lifeContents({ saints: ['A', 'B'], sections: [s] })).toEqual([
      { saint: 'A', section: null },
      { saint: 'B', section: null },
    ]);
    expect(lifeContents({ saints: ['A', 'B'], saintStarts: [0, 5], sections: [s, s] })[1].section).toBeNull();
  });

  // Item 29: in these months every calendar line of each day is told, so the reader's „Tot în această zi” line never
  // shows there (July tells every line from the start; a later month that leaves a line out still names it)
  const ALL_LINES_TOLD_MONTHS = [1, 2, 3, 4, 5, 6, 7];
  it('tells every calendar line of each day of January to July', () => {
    for (const month of ALL_LINES_TOLD_MONTHS) {
      const file = path.resolve(process.cwd(), 'public/data/lives', `${String(month).padStart(2, '0')}.json`);
      const data = JSON.parse(fs.readFileSync(file, 'utf8')) as SaintLivesMonth;
      expect(data.lives.length, `month ${month}`).toBeGreaterThanOrEqual(28);
      for (const life of data.lives) expect(uncoveredSaints(life), life.day).toEqual([]);
    }
  });

  it('loads a month once, keeps it in memory and finds the day', async () => {
    const fetchImpl = mockFetch();
    const life = await loadSaintLife('01-17', fetchImpl as unknown as typeof fetch);
    await loadLivesMonth(1, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith('/data/lives/01.json');
    expect(life?.title).toBe('Sfântul Cuvios Antonie cel Mare');
    expect(await loadSaintLife('01-18', fetchImpl as unknown as typeof fetch)).toBeNull();
  });

  it('returns null without fetching for a month that has no lives, and fails on an HTTP error', async () => {
    const fetchImpl = mockFetch();
    expect(await loadSaintLife('12-31', fetchImpl as unknown as typeof fetch)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(loadLivesMonth(12, fetchImpl as unknown as typeof fetch)).rejects.toThrow();
    const failing = vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    await expect(loadLivesMonth(1, failing as unknown as typeof fetch)).rejects.toThrow('HTTP 404');
  });

  it('builds a prefilled GitHub issue with the day, the title and the version only', () => {
    const url = new URL(lifeReportUrl({ day: '01-17', title: 'Sfântul Cuvios Antonie cel Mare' }));
    expect(`${url.origin}${url.pathname}`).toBe('https://github.com/gdatcu/candela-app/issues/new');
    expect(url.searchParams.get('title')).toBe('Viața sfântului: greșeală la Sfântul Cuvios Antonie cel Mare (17.01)');
    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('Ziua: 17.01');
    expect(body).toContain(`Versiunea Candela: ${APP_VERSION}`);
    expect([...url.searchParams.keys()]).toEqual(['title', 'body']);
  });

  it('warms only a month that has lives, and not offline', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ ok: true, json: async () => january }) as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);
    expect(await warmLivesForDate(new Date(2027, 11, 31))).toBe(false);
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    expect(await warmLivesForDate(new Date(2027, 0, 7))).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    delete (navigator as { onLine?: boolean }).onLine;
    expect(await warmLivesForDate(new Date(2027, 0, 7))).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/data/lives/01.json');
  });
});
