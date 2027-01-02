export type CrossLevel = 'red' | 'black' | 'blue' | 'none';

export type FastingType =
  | 'fast'
  | 'oil_wine'
  | 'fish'
  | 'dairy_eggs'
  | 'harti'
  | 'normal';

export interface FastingRule {
  type: FastingType;
  label: string;
  description: string;
  periodName?: string;
}

export interface FixedCalendarEntry {
  saints: string[];
  cross: CrossLevel;
  fastingOverride?: FastingType;
  fastingNote?: string;
  synaxarion?: string;
}

export interface MovableCalendarEntry {
  easterOffset: number;
  title: string;
  saints?: string[];
  cross: CrossLevel;
  fastingOverride?: FastingType;
  fastingNote?: string;
  synaxarion?: string;
}

export interface PatristicQuote {
  id: string;
  text: string;
  author: string;
  source?: string;
}

export interface CalendarDay {
  date: Date;
  isoDate: string;
  monthDayKey: string;
  formattedDate: string;
  dayOfWeek: number;
  saints: string[];
  movableTitle?: string;
  cross: CrossLevel;
  fasting: FastingRule;
  synaxarion?: string;
  patristicQuote: PatristicQuote;
  easterOffset: number;
  isToday: boolean;
}

export type PrayerCategory =
  | 'dimineata'
  | 'seara'
  | 'impartasanie'
  | 'acatiste'
  | 'paraclise'
  | 'diverse';

export interface PrayerSection {
  heading?: string;
  rubric?: string;
  paragraphs: string[];
  audioPrayerId?: string;
}

/** One source of a saint's life (public/data/lives/MM.json). */
export interface SaintLifeSource {
  id: string;
  title: string;
  url: string;
  kind: string;
  /** Read for facts only, never for wording (doxologia.ro, basilica.ro, crestinortodox.ro, ziarullumina.ro, ...). */
  readOnly?: boolean;
  /** An old book whose edition was checked to be in the public domain (see note). */
  publicDomain?: boolean;
  note?: string;
}

/** A checkable claim of the text and the sources that support it (2 sites, or 1 when it is tradition). */
export interface SaintLifeFact {
  claim: string;
  sources: string[];
  tradition?: boolean;
}

export interface SaintLife {
  /** MM-DD, the key in calendar-fixed.json */
  day: string;
  /** The calendar lines the life covers, exactly as in calendar-fixed.json (the first is the day's first line). */
  saints: string[];
  /**
   * When the page tells more than one calendar line: for each line in `saints`, the index of the section where its
   * part begins (the first is 0). Read by the reader's „În această pagină” links; an older cached file may lack it.
   */
  saintStarts?: number[];
  title: string;
  /** Only years that two sources agree on; negative = before Christ. */
  years?: { born?: number; died?: number };
  sections: { heading: string; paragraphs: string[] }[];
  sources: SaintLifeSource[];
  facts: SaintLifeFact[];
}

export interface SaintLivesMonth {
  month: number;
  lives: SaintLife[];
}

/**
 * „Pe această zi” (2.6.49): one event that happened on this day and month, from the history of the Romanian
 * Orthodox Church ("bor") or of Romania ("ro"), in public/data/history/MM.json.
 */
export interface HistoryEvent {
  /** MM-DD */
  day: string;
  kind: 'bor' | 'ro';
  year: number;
  /** The date is the one remembered in Romania, in the Julian calendar of the time (before 1919). */
  oldStyle?: boolean;
  title: string;
  paragraphs: string[];
  sources: SaintLifeSource[];
  /** Exactly one fact has date: true (the event happened on this day and month of that year). */
  facts: (SaintLifeFact & { date?: boolean })[];
}

export interface HistoryMonth {
  month: number;
  events: HistoryEvent[];
}

export interface Prayer {
  id: string;
  title: string;
  category: PrayerCategory;
  subtitle?: string;
  sections: PrayerSection[];
  source?: string;
}

export interface PrayerIndexItem {
  id: string;
  title: string;
  category: PrayerCategory;
  subtitle?: string;
  keywords?: string[];
}

export interface PrayerCategoryMeta {
  id: PrayerCategory;
  label: string;
  description: string;
}

export type Testament = 'VT' | 'NT';

export interface BibleBookMeta {
  id: string;
  name: string;
  shortName: string;
  testament: Testament;
  chaptersCount: number;
}

export interface BibleVerse {
  number: number;
  text: string;
}

export interface BibleChapter {
  number: number;
  /**
   * Text printed before verse 1 (verse 0 in the source): a psalm title, or a longer opening such as
   * Estera 1. It is not a verse: no number, no bookmark.
   */
  heading?: string;
  verses: BibleVerse[];
}

export interface BibleBook {
  id: string;
  name: string;
  testament: Testament;
  chapters: BibleChapter[];
}

export interface ReadingProgress {
  bookId: string;
  bookName: string;
  chapter: number;
  updatedAt: string;
}

export interface VerseBookmark {
  id: string;
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  note?: string;
  createdAt: string;
}

export type PomelnicGroup = 'vii' | 'adormiti';
export type PomelnicListType = 'liturghie' | 'acatist' | 'parastas';

export interface PomelnicEntry {
  id: string;
  name: string;
  group: PomelnicGroup;
  listType?: PomelnicListType;
  note?: string;
  order: number;
}

export interface OnomasticaEntry {
  id: string;
  personName: string;
  saintName: string;
  monthDay: string; // MM-DD
}

export interface ParastasEntry {
  id: string;
  personName: string;
  passingDate: string; // YYYY-MM-DD
}

export interface PravilaState {
  pinnedPrayerIds: string[];
  completedDateIso: string;
  completedIds: string[];
  psalterCompletedCatisme: number[]; // 1..20
  ntCompletedDays: number[]; // 1..90
}

export interface ConfessionItem {
  id: string;
  category: string;
  text: string;
  checked: boolean;
}

export interface ConfessionState {
  checkedIds: string[];
  customNotes: string;
  pinHash?: string;
  updatedAt: string;
}

export type AppTheme = 'pergament' | 'nocturn';
export type ReadingFont = 'serif' | 'sans';
export type AppTab = 'azi' | 'rugaciuni' | 'biblie' | 'mai-multe';

export interface UserPreferences {
  theme: AppTheme;
  /** Reader text size in px (A− / A+ in the reader). */
  fontSize: number;
  /** Text size of the whole app, in percent of the browser's base size (one of APP_TEXT_SCALES). */
  appTextScale: number;
  readingFont: ReadingFont;
  lineHeight: number;
  dailyNotificationEnabled: boolean;
  dailyNotificationTime: string;
  favoritePrayerIds: string[];
}
