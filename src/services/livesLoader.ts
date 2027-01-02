import { Capacitor } from '@capacitor/core';
import calendarFixedRaw from '../data/calendar-fixed.json';
import type { FixedCalendarEntry, SaintLife, SaintLivesMonth } from '../types/orthodox';
import { APP_VERSION } from './appUpdater';

// Full saints' lives, one file per month in public/data/lives/ (MM.json). Loaded only when a life is
// opened, kept in memory, and cached for offline use by the Service Worker (vite.config.ts,
// StaleWhileRevalidate: an offline start reads the cache, an online one also fetches corrections).
export const LIVES_CACHE_NAME = 'candela-lives-v1';

/** Months that have a file. Every day of a listed month has a life (tests/security/livesDataIntegrity.test.ts). */
export const LIVES_MONTHS: readonly number[] = [1, 2, 3, 4, 5, 6, 7];

export const LIVES_REPORT_ISSUE_URL = 'https://github.com/gdatcu/candela-app/issues/new';

const calendarFixed = calendarFixedRaw as Record<string, FixedCalendarEntry>;

/**
 * What a day's page tells, read from the day's first calendar line: a feast (of the Lord, of the
 * Mother of God, of the Cross, of St John the Baptist, a synaxis, the feast of Sts Peter and Paul that
 * ends the Apostles' Fast), a commemoration (relics found or brought, the chain of St Peter, ...) or a
 * saint's life.
 */
export type LifeKind = 'feast' | 'commemoration' | 'saint';

const FEAST_LINE =
  /^(Tăierea-împrejur|Botezul Domnului|Ajunul|Întâmpinarea|Înainteprăznuirea|Buna Vestire|Arătarea semnului|Nașterea|Soborul|Scoaterea Sfintei Cruci|Schimbarea la Față|Adormirea Maicii Domnului|Înălțarea|Intrarea|Acoperământul|Zămislirea|Începutul Anului|Târnosirea|Tăierea Capului|Pomenirea minunii|Sfinții Apostoli Petru și Pavel)/;
const SAINT_LINE = /^(Sfân|Sfin|Cuvio|Ferici|Adormirea Sfintei|Mutarea la Domnul)/;
const SAINTS_LINE = /^(Sfinții|Sfintele)\b/;

export function lifeKind(firstLine: string): LifeKind {
  if (FEAST_LINE.test(firstLine)) return 'feast';
  if (SAINT_LINE.test(firstLine)) return 'saint';
  return 'commemoration';
}

/** The day's first line in calendar-fixed.json (MM-DD), or an empty string. */
export function firstCalendarLine(monthDayKey: string): string {
  return calendarFixed[monthDayKey]?.saints?.[0] ?? '';
}

/**
 * The label of the Azi button: a feast is not a „viață”, and a day whose page tells more than one calendar line
 * says so („viețile sfinților”).
 */
export function lifeButtonLabel(monthDayKey: string): string {
  const line = firstCalendarLine(monthDayKey);
  if (!line) return 'Citește viața întreagă';
  switch (lifeKind(line)) {
    case 'feast':
      return 'Citește despre praznic';
    case 'commemoration':
      return 'Citește istoria zilei';
    default:
      return SAINTS_LINE.test(line) || (calendarFixed[monthDayKey]?.saints?.length ?? 0) > 1
        ? 'Citește viețile sfinților'
        : 'Citește viața întreagă';
  }
}

/** The day's calendar lines that the page does not tell yet (shown in the reader, so nothing seems told that is not). */
export function uncoveredSaints(life: Pick<SaintLife, 'day' | 'saints'>): string[] {
  return (calendarFixed[life.day]?.saints ?? []).filter((line) => !life.saints.includes(line));
}

/**
 * The calendar lines a page tells, each with the section where its part begins (`section` is null when the file has
 * no valid start for it, e.g. an older cached copy): the reader lists them under the title as „În această pagină”.
 */
export function lifeContents(
  life: Pick<SaintLife, 'saints' | 'saintStarts' | 'sections'>
): { saint: string; section: number | null }[] {
  return life.saints.map((saint, i) => {
    const start = life.saintStarts?.[i];
    return {
      saint,
      section:
        typeof start === 'number' && Number.isInteger(start) && start >= 0 && start < life.sections.length ? start : null,
    };
  });
}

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
