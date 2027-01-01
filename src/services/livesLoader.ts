import { Capacitor } from '@capacitor/core';
import type { SaintLife, SaintLivesMonth } from '../types/orthodox';
import { APP_VERSION } from './appUpdater';

// Full saints' lives, one file per month in public/data/lives/ (MM.json). Loaded only when a life is
// opened, kept in memory, and cached for offline use by the Service Worker (vite.config.ts,
// StaleWhileRevalidate: an offline start reads the cache, an online one also fetches corrections).
export const LIVES_CACHE_NAME = 'candela-lives-v1';

/** Months that have a file. Every day of a listed month has a life (tests/security/livesDataIntegrity.test.ts). */
export const LIVES_MONTHS: readonly number[] = [1, 2, 3, 4, 5, 6];

export const LIVES_REPORT_ISSUE_URL = 'https://github.com/gdatcu/candela-app/issues/new';

const memoryCache = new Map<number, SaintLivesMonth>();

function monthOf(monthDayKey: string): number {
  return Number(monthDayKey.slice(0, 2));
}

export function hasSaintLife(monthDayKey: string): boolean {
  return /^\d{2}-\d{2}$/.test(monthDayKey) && LIVES_MONTHS.includes(monthOf(monthDayKey));
}

export function getLivesMonthUrl(month: number): string {
  return `/data/lives/${String(month).padStart(2, '0')}.json`;
}

export async function loadLivesMonth(
  month: number,
  fetchImpl: typeof fetch = fetch
): Promise<SaintLivesMonth> {
  if (!LIVES_MONTHS.includes(month)) throw new Error(`No lives for month ${month}`);
  const cached = memoryCache.get(month);
  if (cached) return cached;
  const response = await fetchImpl(getLivesMonthUrl(month));
  if (!response.ok) throw new Error(`HTTP ${response.status} loading lives for month ${month}`);
  const data = (await response.json()) as SaintLivesMonth;
  memoryCache.set(month, data);
  return data;
}

/** The life for one day (MM-DD), or null when that month has no lives yet. */
export async function loadSaintLife(
  monthDayKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<SaintLife | null> {
  if (!hasSaintLife(monthDayKey)) return null;
  const data = await loadLivesMonth(monthOf(monthDayKey), fetchImpl);
  return data.lives.find((life) => life.day === monthDayKey) ?? null;
}

export function clearLivesMemoryCache(): void {
  memoryCache.clear();
}

/**
 * A prefilled GitHub issue for "Semnalează o greșeală": the reader (a priest, a careful reader) writes
 * what is wrong and, if possible, a source. Only the day, the title and the app version go in the link.
 */
export function lifeReportUrl(life: Pick<SaintLife, 'day' | 'title'>): string {
  const [mm, dd] = life.day.split('-');
  const title = `Viața sfântului: greșeală la ${life.title} (${dd}.${mm})`;
  const body = [
    `Ziua: ${dd}.${mm}`,
    `Viața: ${life.title}`,
    `Versiunea Candela: ${APP_VERSION}`,
    '',
    'Ce este greșit (copiați fraza, dacă se poate):',
    '',
    '',
    'Cum ar trebui să fie și de unde știți (o sursă, dacă aveți):',
    '',
  ].join('\n');
  return `${LIVES_REPORT_ISSUE_URL}?${new URLSearchParams({ title, body }).toString()}`;
}

/**
 * Fetches the current month's lives in the background, so a day opened later works offline too.
 * Skipped on Android (the files are in the app), offline, or when the browser asks to save data.
 */
export async function warmLivesForDate(date: Date = new Date()): Promise<boolean> {
  if (Capacitor.isNativePlatform()) return true;
  const month = date.getMonth() + 1;
  if (!LIVES_MONTHS.includes(month)) return false;
  if (typeof navigator !== 'undefined') {
    if (navigator.onLine === false) return false;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return false;
  }
  try {
    await loadLivesMonth(month);
    return true;
  } catch {
    return false;
  }
}
