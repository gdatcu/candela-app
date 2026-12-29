import type {
  AppTheme,
  ConfessionState,
  OnomasticaEntry,
  ParastasEntry,
  PomelnicEntry,
  PravilaState,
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
const ONOMASTICI_KEY = 'candela_onomastici_v1';
const PARASTAS_KEY = 'candela_parastas_v1';
const PRAVILA_KEY = 'candela_pravila_v1';
const LEGACY_THEME_KEY = 'candela_theme';

export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 28;

/**
 * Text size steps for the whole app, in percent of the root font size (100% = 16px).
 * Tailwind sizes are in rem, so text and spacing grow together; 44px tap targets stay at least 44px.
 * 150% is the largest step the layout is tested at (tests/e2e/accessibility.spec.ts).
 */
export const APP_TEXT_SCALES = [100, 112.5, 125, 137.5, 150] as const;
export const DEFAULT_APP_TEXT_SCALE = 100;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'pergament',
  fontSize: 18,
  appTextScale: DEFAULT_APP_TEXT_SCALE,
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

/** The allowed step closest to `scale`; anything that is not a finite number gives the default. */
export function clampAppTextScale(scale: unknown): number {
  if (typeof scale !== 'number' || !Number.isFinite(scale)) return DEFAULT_APP_TEXT_SCALE;
  return APP_TEXT_SCALES.reduce<number>(
    (best, step) => (Math.abs(step - scale) < Math.abs(best - scale) ? step : best),
    APP_TEXT_SCALES[0]
  );
}

/** One step up (`direction` 1) or down (-1) from `scale`, stopping at the smallest and largest steps. */
export function stepAppTextScale(scale: number, direction: 1 | -1): number {
  const steps: readonly number[] = APP_TEXT_SCALES;
  const index = steps.indexOf(clampAppTextScale(scale));
  return steps[Math.min(steps.length - 1, Math.max(0, index + direction))];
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
    appTextScale: clampAppTextScale(stored?.appTextScale ?? DEFAULT_APP_TEXT_SCALE),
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
    appTextScale: clampAppTextScale(prefs.appTextScale),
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

// --- Onomastici, Parastas & Pravila Zilnică ---

export function loadOnomastici(): OnomasticaEntry[] {
  const stored = safeRead<OnomasticaEntry[]>(ONOMASTICI_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.personName === 'string' &&
      typeof item.saintName === 'string' &&
      typeof item.monthDay === 'string'
  );
}

export function saveOnomastici(entries: OnomasticaEntry[]): void {
  safeWrite(ONOMASTICI_KEY, entries);
}

export function loadParastasEntries(): ParastasEntry[] {
  const stored = safeRead<ParastasEntry[]>(PARASTAS_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.personName === 'string' &&
      typeof item.passingDate === 'string'
  );
}

export function saveParastasEntries(entries: ParastasEntry[]): void {
  safeWrite(PARASTAS_KEY, entries);
}

export const DEFAULT_PRAVILA_STATE: PravilaState = {
  pinnedPrayerIds: [
    'rugaciunile-incepatoare',
    'rugaciune-dimineata-scurta',
    'psalmul-50',
    'rugaciune-seara-somn',
  ],
  completedDateIso: '',
  completedIds: [],
  psalterCompletedCatisme: [],
  ntCompletedDays: [],
};

export function loadPravilaState(): PravilaState {
  const stored = safeRead<Partial<PravilaState>>(PRAVILA_KEY);
  if (!stored) return { ...DEFAULT_PRAVILA_STATE };
  return {
    pinnedPrayerIds: Array.isArray(stored.pinnedPrayerIds)
      ? stored.pinnedPrayerIds.filter((id): id is string => typeof id === 'string')
      : [...DEFAULT_PRAVILA_STATE.pinnedPrayerIds],
    completedDateIso:
      typeof stored.completedDateIso === 'string' ? stored.completedDateIso : '',
    completedIds: Array.isArray(stored.completedIds)
      ? stored.completedIds.filter((id): id is string => typeof id === 'string')
      : [],
    psalterCompletedCatisme: Array.isArray(stored.psalterCompletedCatisme)
      ? stored.psalterCompletedCatisme.filter((n): n is number => typeof n === 'number')
      : [],
    ntCompletedDays: Array.isArray(stored.ntCompletedDays)
      ? stored.ntCompletedDays.filter((n): n is number => typeof n === 'number')
      : [],
  };
}

export function savePravilaState(state: PravilaState): void {
  safeWrite(PRAVILA_KEY, state);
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
  onomastici?: OnomasticaEntry[];
  parastas?: ParastasEntry[];
  pravila?: PravilaState;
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
    onomastici: loadOnomastici(),
    parastas: loadParastasEntries(),
    pravila: loadPravilaState(),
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
    if (Array.isArray(parsed.onomastici)) {
      saveOnomastici(parsed.onomastici);
    }
    if (Array.isArray(parsed.parastas)) {
      saveParastasEntries(parsed.parastas);
    }
    if (parsed.pravila) {
      savePravilaState({ ...DEFAULT_PRAVILA_STATE, ...parsed.pravila });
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
