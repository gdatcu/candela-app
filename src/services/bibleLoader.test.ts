import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearBibleMemoryCache,
  getBibleBookUrl,
  loadBibleBook,
  unpackCompactBibleBook,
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
