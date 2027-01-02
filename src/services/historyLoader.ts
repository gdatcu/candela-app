import type { HistoryEvent, HistoryMonth } from '../types/orthodox';

// „Pe această zi” (2.6.49): one event per day, one file per month in public/data/history/ (MM.json). Loaded when
// Azi shows the day, kept in memory, and cached for offline use by the Service Worker (vite.config.ts,
// StaleWhileRevalidate), like the saints' lives. The server sends Cache-Control: no-cache for these files.
export const HISTORY_CACHE_NAME = 'candela-history-v1';

/**
 * Months that have a file (tests/security/historyDataIntegrity.test.ts). A day without an event shows no card: 2.6.49
 * ships the first 195 of the 366 days, September not yet; the others follow in later versions.
 */
export const HISTORY_MONTHS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12];

const memoryCache = new Map<number, HistoryMonth>();

export function getHistoryMonthUrl(month: number): string {
  return `/data/history/${String(month).padStart(2, '0')}.json`;
}

export function historyKindLabel(kind: HistoryEvent['kind']): string {
  return kind === 'bor' ? 'Din istoria Bisericii' : 'Din istoria României';
}

export async function loadHistoryMonth(month: number, fetchImpl: typeof fetch = fetch): Promise<HistoryMonth> {
  if (!HISTORY_MONTHS.includes(month)) throw new Error(`No history for month ${month}`);
  const cached = memoryCache.get(month);
  if (cached) return cached;
  const response = await fetchImpl(getHistoryMonthUrl(month));
  if (!response.ok) throw new Error(`HTTP ${response.status} loading history for month ${month}`);
  const data = (await response.json()) as HistoryMonth;
  if (!data || !Array.isArray(data.events)) throw new Error(`Not a history file for month ${month}`);
  memoryCache.set(month, data);
  return data;
}

/** The event of one day (MM-DD), or null when there is none (or the month cannot be loaded). */
export async function loadHistoryEvent(
  monthDayKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<HistoryEvent | null> {
  if (!/^\d{2}-\d{2}$/.test(monthDayKey)) return null;
  const month = Number(monthDayKey.slice(0, 2));
  if (!HISTORY_MONTHS.includes(month)) return null;
  try {
    const data = await loadHistoryMonth(month, fetchImpl);
    return data.events.find((event) => event.day === monthDayKey) ?? null;
  } catch {
    return null;
  }
}

export function clearHistoryMemoryCache(): void {
  memoryCache.clear();
}
