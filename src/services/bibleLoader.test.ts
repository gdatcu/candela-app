import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bibleIndex from '../data/bible/index.json';
import {
  clearBibleMemoryCache,
  getBibleBookUrl,
  loadBibleBook,
  PRIORITY_BIBLE_BOOK_IDS,
  unpackCompactBibleBook,
  warmPriorityBibleBooks,
} from './bibleLoader';

describe('bibleLoader service', () => {
  beforeEach(() => {
    clearBibleMemoryCache();
  });

  it('unpacks compact Bible JSON into numbered BibleBook chapters and verses', () => {
    const unpacked = unpackCompactBibleBook({
      id: 'ioan',
      name: 'Sfânta Evanghelie după Ioan',
      testament: 'NT',
      chapters: [
        {
          n: 1,
          v: ['La început era Cuvântul.', 'Acesta era întru început la Dumnezeu.'],
        },
      ],
    });

    expect(unpacked.id).toBe('ioan');
    expect(unpacked.chapters).toHaveLength(1);
    expect(unpacked.chapters[0].number).toBe(1);
    expect(unpacked.chapters[0].verses).toEqual([
      { number: 1, text: 'La început era Cuvântul.' },
      { number: 2, text: 'Acesta era întru început la Dumnezeu.' },
    ]);
  });

  it('keeps a chapter heading (verse 0 of the source) apart from the numbered verses', () => {
    const unpacked = unpackCompactBibleBook({
      id: 'psalmi',
      name: 'Psalmii',
      testament: 'VT',
      chapters: [
        { n: 1, h: 'Psalmul lui David.', v: ['Fericit bărbatul, care n-a umblat în sfatul necredincioșilor.'] },
        { n: 2, v: ['Pentru ce s-au întărâtat neamurile?'] },
      ],
    });

    expect(unpacked.chapters[0].heading).toBe('Psalmul lui David.');
    expect(unpacked.chapters[0].verses).toEqual([
      { number: 1, text: 'Fericit bărbatul, care n-a umblat în sfatul necredincioșilor.' },
    ]);
    expect('heading' in unpacked.chapters[1]).toBe(false);
  });

  it('loads a book once and caches it in memory', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'rut',
        name: 'Cartea Rut',
        testament: 'VT',
        chapters: [{ n: 1, v: ['Și a fost în zilele când cârmuiau judecătorii.'] }],
      }),
    });

    const first = await loadBibleBook('rut', mockFetch as unknown as typeof fetch);
    const second = await loadBibleBook('rut', mockFetch as unknown as typeof fetch);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(getBibleBookUrl('rut'));
    expect(first).toBe(second);
    expect(first.chapters[0].verses[0].number).toBe(1);
  });
});

describe('warmPriorityBibleBooks', () => {
  const put = vi.fn();
  const fetchMock = vi.fn(async (_url: string) => ({ ok: true }) as Response);

  beforeEach(() => {
    put.mockReset();
    fetchMock.mockClear();
    vi.stubGlobal('caches', {
      open: vi.fn(async () => ({ match: vi.fn(async () => undefined), put })),
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the 4 Gospels and the Psalms, all real books', () => {
    const ids = new Set((bibleIndex as { id: string }[]).map((b) => b.id));
    expect(PRIORITY_BIBLE_BOOK_IDS).toEqual(['matei', 'marcu', 'luca', 'ioan', 'psalmi']);
    expect(PRIORITY_BIBLE_BOOK_IDS.every((id) => ids.has(id))).toBe(true);
  });

  it('caches exactly those 5 books', async () => {
    await expect(warmPriorityBibleBooks()).resolves.toBe(true);
    expect(fetchMock.mock.calls.map((c) => c[0]).sort()).toEqual(
      PRIORITY_BIBLE_BOOK_IDS.map((id) => getBibleBookUrl(id)).sort()
    );
    expect(put).toHaveBeenCalledTimes(5);
  });

  it('downloads nothing when offline or when the browser asks to save data', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    await expect(warmPriorityBibleBooks()).resolves.toBe(false);
    delete (navigator as { onLine?: boolean }).onLine;

    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true },
    });
    await expect(warmPriorityBibleBooks()).resolves.toBe(false);
    delete (navigator as Navigator & { connection?: unknown }).connection;

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
