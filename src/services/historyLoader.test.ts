import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearHistoryMemoryCache,
  getHistoryMonthUrl,
  HISTORY_MONTHS,
  historyKindLabel,
  loadHistoryEvent,
  loadHistoryMonth,
} from './historyLoader';

const january = {
  month: 1,
  events: [
    {
      day: '01-24',
      kind: 'ro',
      year: 1859,
      title: 'Unirea Principatelor Române',
      paragraphs: ['Text.'],
      sources: [],
      facts: [],
    },
  ],
};

const serve = (data: unknown, ok = true) => vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 404, json: async () => data });

describe('historyLoader service', () => {
  beforeEach(() => clearHistoryMemoryCache());

  it('lists the months that have a file (September not yet) and one URL per month', () => {
    expect(HISTORY_MONTHS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]);
    expect(getHistoryMonthUrl(1)).toBe('/data/history/01.json');
    expect(getHistoryMonthUrl(12)).toBe('/data/history/12.json');
    expect(historyKindLabel('bor')).toBe('Din istoria Bisericii');
    expect(historyKindLabel('ro')).toBe('Din istoria României');
  });

  it('loads a month once, keeps it in memory and finds the day', async () => {
    const fetchImpl = serve(january);
    const event = await loadHistoryEvent('01-24', fetchImpl as unknown as typeof fetch);
    await loadHistoryMonth(1, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith('/data/history/01.json');
    expect(event?.title).toBe('Unirea Principatelor Române');
    expect(await loadHistoryEvent('01-25', fetchImpl as unknown as typeof fetch)).toBeNull();
  });

  it('returns null (shows nothing) offline, on an HTTP error, for a wrong file or a wrong day', async () => {
    const offline = vi.fn().mockRejectedValue(new TypeError('offline'));
    expect(await loadHistoryEvent('01-24', offline as unknown as typeof fetch)).toBeNull();
    expect(await loadHistoryEvent('01-24', serve({}, false) as unknown as typeof fetch)).toBeNull();
    // A file without events (e.g. another JSON answered for this URL) is not kept
    const wrong = serve({ month: 1, lives: [] });
    expect(await loadHistoryEvent('01-24', wrong as unknown as typeof fetch)).toBeNull();
    await expect(loadHistoryMonth(1, wrong as unknown as typeof fetch)).rejects.toThrow('Not a history file');
    expect(await loadHistoryEvent('13-01', serve(january) as unknown as typeof fetch)).toBeNull();
    // A month without a file is not fetched at all
    const none = serve(january);
    expect(await loadHistoryEvent('09-14', none as unknown as typeof fetch)).toBeNull();
    expect(none).not.toHaveBeenCalled();
    expect(await loadHistoryEvent('1-24', serve(january) as unknown as typeof fetch)).toBeNull();
  });
});
