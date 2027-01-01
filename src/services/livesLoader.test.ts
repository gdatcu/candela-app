import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_VERSION } from './appUpdater';
import {
  clearLivesMemoryCache,
  getLivesMonthUrl,
  hasSaintLife,
  lifeReportUrl,
  LIVES_MONTHS,
  loadLivesMonth,
  loadSaintLife,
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

  it('has January to June and knows which days have a life', () => {
    expect(LIVES_MONTHS).toEqual([1, 2, 3, 4, 5, 6]);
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
    expect(hasSaintLife('07-01')).toBe(false);
    expect(hasSaintLife('12-31')).toBe(false);
    expect(hasSaintLife('1-17')).toBe(false);
    expect(getLivesMonthUrl(1)).toBe('/data/lives/01.json');
    expect(getLivesMonthUrl(2)).toBe('/data/lives/02.json');
    expect(getLivesMonthUrl(3)).toBe('/data/lives/03.json');
    expect(getLivesMonthUrl(4)).toBe('/data/lives/04.json');
    expect(getLivesMonthUrl(5)).toBe('/data/lives/05.json');
    expect(getLivesMonthUrl(6)).toBe('/data/lives/06.json');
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
