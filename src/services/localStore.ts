import type {
  AppTheme,
  ConfessionState,
  PomelnicEntry,
  ReadingFont,
  ReadingProgress,
  UserPreferences,
  VerseBookmark,
} from '../types/orthodox';

const STORAGE_VERSION = 1;
const PREFS_KEY = 'candela_preferences_v1';
const BOOKMARKS_KEY = 'candela_bible_bookmarks_v1';
const PROGRESS_KEY = 'candela_bible_progress_v1';
const POMELNIC_KEY = 'candela_pomelnic_v1';
const CONFESSION_KEY = 'candela_confession_v1';
const LEGACY_THEME_KEY = 'candela_theme';

export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 28;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'pergament',
  fontSize: 18,
  readingFont: 'serif',
  lineHeight: 1.75,
  dailyNotificationEnabled: false,
  dailyNotificationTime: '07:30',
  favoritePrayerIds: [],
};

interface VersionedEnvelope<T> {
  version: number;
  data: T;
}

function safeRead<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VersionedEnvelope<T>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.version === STORAGE_VERSION &&
      'data' in parsed
    ) {
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

function safeWrite<T>(key: string, data: T): void {
  try {
    const envelope: VersionedEnvelope<T> = {
      version: STORAGE_VERSION,
      data,
    };
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Gracefully ignore storage quota / private mode errors
  }
}

export function clampFontSize(size: number): number {
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)));
}

export function loadPreferences(): UserPreferences {
  const stored = safeRead<Partial<UserPreferences>>(PREFS_KEY);
  let fallbackTheme: AppTheme = DEFAULT_PREFERENCES.theme;

  if (!stored) {
    try {
      const legacyTheme = localStorage.getItem(LEGACY_THEME_KEY);
      if (legacyTheme === 'nocturn' || legacyTheme === 'pergament') {
        fallbackTheme = legacyTheme;
      }
    } catch {
      // Ignore
    }
  }

  const theme: AppTheme =
    stored?.theme === 'nocturn' || stored?.theme === 'pergament'
      ? stored.theme
      : fallbackTheme;

  const readingFont: ReadingFont =
    stored?.readingFont === 'sans' || stored?.readingFont === 'serif'
      ? stored.readingFont
      : DEFAULT_PREFERENCES.readingFont;

  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    theme,
    readingFont,
    fontSize: clampFontSize(stored?.fontSize ?? DEFAULT_PREFERENCES.fontSize),
    lineHeight:
      typeof stored?.lineHeight === 'number' &&
      stored.lineHeight >= 1.4 &&
      stored.lineHeight <= 2.2
        ? stored.lineHeight
        : DEFAULT_PREFERENCES.lineHeight,
    favoritePrayerIds: Array.isArray(stored?.favoritePrayerIds)
      ? stored.favoritePrayerIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

export function savePreferences(prefs: UserPreferences): void {
  const sanitized: UserPreferences = {
    ...prefs,
    fontSize: clampFontSize(prefs.fontSize),
  };
  safeWrite(PREFS_KEY, sanitized);
  try {
    localStorage.setItem(LEGACY_THEME_KEY, sanitized.theme);
  } catch {
    // Ignore
  }
}

export function toggleFavoritePrayer(
  prefs: UserPreferences,
  prayerId: string
): UserPreferences {
  const exists = prefs.favoritePrayerIds.includes(prayerId);
  const favoritePrayerIds = exists
    ? prefs.favoritePrayerIds.filter((id) => id !== prayerId)
    : [...prefs.favoritePrayerIds, prayerId];

  const updated = { ...prefs, favoritePrayerIds };
  savePreferences(updated);
  return updated;
}

export function loadBookmarks(): VerseBookmark[] {
  const stored = safeRead<VerseBookmark[]>(BOOKMARKS_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (b) =>
      b &&
      typeof b.id === 'string' &&
      typeof b.bookId === 'string' &&
      typeof b.chapter === 'number' &&
      typeof b.verse === 'number' &&
      typeof b.text === 'string'
  );
}

export function saveBookmarks(bookmarks: VerseBookmark[]): void {
  safeWrite(BOOKMARKS_KEY, bookmarks);
}

export function upsertBookmark(
  bookmarks: VerseBookmark[],
  bookmark: Omit<VerseBookmark, 'id' | 'createdAt'>
): VerseBookmark[] {
  const id = `${bookmark.bookId}:${bookmark.chapter}:${bookmark.verse}`;
  const existing = bookmarks.find((b) => b.id === id);
  const entry: VerseBookmark = {
    ...bookmark,
    id,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  const next = existing
    ? bookmarks.map((b) => (b.id === id ? entry : b))
    : [entry, ...bookmarks];
  saveBookmarks(next);
  return next;
}

export function removeBookmark(
  bookmarks: VerseBookmark[],
  bookmarkId: string
): VerseBookmark[] {
  const next = bookmarks.filter((b) => b.id !== bookmarkId);
  saveBookmarks(next);
  return next;
}

export function loadReadingProgress(): ReadingProgress | null {
  const stored = safeRead<ReadingProgress>(PROGRESS_KEY);
  if (
    stored &&
    typeof stored.bookId === 'string' &&
    typeof stored.bookName === 'string' &&
    typeof stored.chapter === 'number'
  ) {
    return stored;
  }
  return null;
}

export function saveReadingProgress(progress: ReadingProgress): void {
  safeWrite(PROGRESS_KEY, progress);
}

// --- Pomelnic ---

export function loadPomelnic(): PomelnicEntry[] {
  const stored = safeRead<PomelnicEntry[]>(POMELNIC_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      (item.group === 'vii' || item.group === 'adormiti') &&
      typeof item.order === 'number'
  );
}

export function savePomelnic(entries: PomelnicEntry[]): void {
  safeWrite(POMELNIC_KEY, entries);
}

// --- Confession Guide ---

export const DEFAULT_CONFESSION_STATE: ConfessionState = {
  checkedIds: [],
  customNotes: '',
  updatedAt: '',
};

export function loadConfessionState(): ConfessionState {
  const stored = safeRead<Partial<ConfessionState>>(CONFESSION_KEY);
  if (!stored) return { ...DEFAULT_CONFESSION_STATE };
  return {
    checkedIds: Array.isArray(stored.checkedIds)
      ? stored.checkedIds.filter((id): id is string => typeof id === 'string')
      : [],
    customNotes: typeof stored.customNotes === 'string' ? stored.customNotes : '',
    pinHash: typeof stored.pinHash === 'string' ? stored.pinHash : undefined,
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : '',
  };
}

export function saveConfessionState(state: ConfessionState): void {
  safeWrite(CONFESSION_KEY, {
    ...state,
    updatedAt: new Date().toISOString(),
  });
}

export async function hashLocalPin(pin: string): Promise<string> {
  const salted = `candela-pin-v1:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash for non-secure HTTP contexts
  let hash = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

// --- Local JSON Backup & Restore ---

export interface CandelaBackupPayload {
  app: 'Candela';
  version: number;
  exportedAt: string;
  preferences: UserPreferences;
  bookmarks: VerseBookmark[];
  readingProgress: ReadingProgress | null;
  pomelnic: PomelnicEntry[];
}

export function exportAllCandelaData(): string {
  const payload: CandelaBackupPayload = {
    app: 'Candela',
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    preferences: loadPreferences(),
    bookmarks: loadBookmarks(),
    readingProgress: loadReadingProgress(),
    pomelnic: loadPomelnic(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllCandelaData(rawJson: string): {
  ok: boolean;
  message: string;
  preferences?: UserPreferences;
  bookmarks?: VerseBookmark[];
  readingProgress?: ReadingProgress | null;
  pomelnic?: PomelnicEntry[];
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<CandelaBackupPayload>;
    if (!parsed || parsed.app !== 'Candela') {
      return {
        ok: false,
        message: 'Fișierul selectat nu este o copie de siguranță validă Candela.',
      };
    }

    if (parsed.preferences) {
      savePreferences({ ...DEFAULT_PREFERENCES, ...parsed.preferences });
    }
    if (Array.isArray(parsed.bookmarks)) {
      saveBookmarks(parsed.bookmarks);
    }
    if (parsed.readingProgress) {
      saveReadingProgress(parsed.readingProgress);
    }
    if (Array.isArray(parsed.pomelnic)) {
      savePomelnic(parsed.pomelnic);
    }

    return {
      ok: true,
      message: 'Datele au fost restaurate cu succes pe acest dispozitiv.',
      preferences: loadPreferences(),
      bookmarks: loadBookmarks(),
      readingProgress: loadReadingProgress(),
      pomelnic: loadPomelnic(),
    };
  } catch {
    return {
      ok: false,
      message: 'Fișierul JSON nu a putut fi citit. Verifică dacă nu este deteriorat.',
    };
  }
}
