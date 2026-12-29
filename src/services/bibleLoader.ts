import { Capacitor } from '@capacitor/core';
import type { BibleBook, Testament } from '../types/orthodox';

// v2 since 2.6.24 (1914 Synodal text): the old cache held the 1988 text and is deleted at start (main.tsx).
export const BIBLE_CACHE_NAME = 'candela-bible-v2';

interface CompactBibleChapter {
  n: number;
  /** Optional chapter heading (verse 0 in the source), kept apart from the numbered verses. */
  h?: string;
  v: string[];
}

interface CompactBibleBook {
  id: string;
  name: string;
  testament: Testament;
  chapters: CompactBibleChapter[];
}

const memoryCache = new Map<string, BibleBook>();

export function unpackCompactBibleBook(raw: CompactBibleBook): BibleBook {
  return {
    id: raw.id,
    name: raw.name,
    testament: raw.testament,
    chapters: raw.chapters.map((ch) => ({
      number: ch.n,
      ...(ch.h ? { heading: ch.h } : {}),
      verses: ch.v.map((text, idx) => ({
        number: idx + 1,
        text,
      })),
    })),
  };
}

export function getBibleBookUrl(bookId: string): string {
  return `/data/bible/${encodeURIComponent(bookId)}.json`;
}

export async function loadBibleBook(
  bookId: string,
  fetchImpl: typeof fetch = fetch
): Promise<BibleBook> {
  const cached = memoryCache.get(bookId);
  if (cached) return cached;

  const url = getBibleBookUrl(bookId);
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} loading ${bookId}`);
  }

  const compact = (await response.json()) as CompactBibleBook;
  const unpacked = unpackCompactBibleBook(compact);
  memoryCache.set(bookId, unpacked);
  return unpacked;
}

export function clearBibleMemoryCache(): void {
  memoryCache.clear();
}

export interface OfflineBibleStats {
  cachedCount: number;
  totalCount: number;
  isBundledNative: boolean;
}

export async function getOfflineBibleCacheStats(
  bookIds: string[]
): Promise<OfflineBibleStats> {
  if (Capacitor.isNativePlatform()) {
    return {
      cachedCount: bookIds.length,
      totalCount: bookIds.length,
      isBundledNative: true,
    };
  }

  if (typeof caches === 'undefined') {
    return {
      cachedCount: 0,
      totalCount: bookIds.length,
      isBundledNative: false,
    };
  }

  try {
    const cache = await caches.open(BIBLE_CACHE_NAME);
    const keys = await cache.keys();
    const cachedPaths = new Set(
      keys.map((req) => {
        try {
          return new URL(req.url).pathname;
        } catch {
          return req.url;
        }
      })
    );

    let cachedCount = 0;
    for (const id of bookIds) {
      if (cachedPaths.has(getBibleBookUrl(id))) {
        cachedCount++;
      }
    }

    return {
      cachedCount,
      totalCount: bookIds.length,
      isBundledNative: false,
    };
  } catch {
    return {
      cachedCount: 0,
      totalCount: bookIds.length,
      isBundledNative: false,
    };
  }
}

export async function downloadAllBibleBooksOffline(
  bookIds: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<{ ok: boolean; downloaded: number; total: number }> {
  if (Capacitor.isNativePlatform()) {
    onProgress?.(bookIds.length, bookIds.length);
    return { ok: true, downloaded: bookIds.length, total: bookIds.length };
  }

  if (typeof caches === 'undefined') {
    return { ok: false, downloaded: 0, total: bookIds.length };
  }

  try {
    const cache = await caches.open(BIBLE_CACHE_NAME);
    const batchSize = 6;
    let completed = 0;

    for (let i = 0; i < bookIds.length; i += batchSize) {
      const batch = bookIds.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (id) => {
          const url = getBibleBookUrl(id);
          const existing = await cache.match(url);
          if (!existing) {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`Failed to fetch ${url}`);
            await cache.put(url, res);
          }
          completed++;
          onProgress?.(completed, bookIds.length);
        })
      );
    }

    return { ok: true, downloaded: completed, total: bookIds.length };
  } catch {
    return { ok: false, downloaded: 0, total: bookIds.length };
  }
}

/** The books opened most often: the 4 Gospels and the Psalms (about 670 KB before compression). */
export const PRIORITY_BIBLE_BOOK_IDS = ['matei', 'marcu', 'luca', 'ioan', 'psalmi'];

/**
 * Puts the Gospels and the Psalms in the offline Bible cache in the background, so the first tap on
 * them is instant and works without internet. Skipped when offline or when the user asked the
 * browser to save data; the Android app already has the whole Bible bundled.
 */
export async function warmPriorityBibleBooks(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof navigator !== 'undefined') {
    if (navigator.onLine === false) return false;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return false;
  }
  const result = await downloadAllBibleBooksOffline(PRIORITY_BIBLE_BOOK_IDS);
  return result.ok;
}

export async function clearOfflineBibleCache(): Promise<void> {
  memoryCache.clear();
  if (typeof caches !== 'undefined') {
    await caches.delete(BIBLE_CACHE_NAME);
  }
}
