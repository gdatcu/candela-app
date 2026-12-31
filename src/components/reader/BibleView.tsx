import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  NotebookPen,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import bibleIndexRaw from '../../data/bible/index.json';
import catismeRaw from '../../data/bible/catisme.json';
import { loadBibleBook } from '../../services/bibleLoader';
import { adjacentChapter, type ChapterTarget } from '../../services/bibleNavigation';
import {
  findShiftedBookmarks,
  loadBible1914NoticeClosed,
  saveBible1914NoticeClosed,
  type VerseRef,
} from '../../services/bibleEditionNotice';
import { matchesRomanianQuery } from '../../services/textSearch';
import type {
  BibleBook,
  BibleBookMeta,
  BibleVerse,
  ReadingProgress,
  Testament,
  UserPreferences,
  VerseBookmark,
} from '../../types/orthodox';
import { BibleEditionNotice } from './BibleEditionNotice';
import { BookmarkModal } from './BookmarkModal';
import { SearchBar } from './SearchBar';
import { TextReader } from './TextReader';

interface CatismaEntry {
  number: number;
  title: string;
  range: string;
  stari: [number, number][];
}

const bibleIndex = bibleIndexRaw as BibleBookMeta[];
const catismeList = catismeRaw as CatismaEntry[];

/**
 * Chapter headings up to this length (every psalm title, Plângerile 1) show as a small heading;
 * longer openings (Estera 1) as an unnumbered paragraph in the reading type.
 */
const SHORT_HEADING_MAX_CHARS = 300;

/** Shown while a book file loads (1–2 s on a slow connection), so a tap never looks ignored. */
function BookLoading({ bookName }: { bookName: string }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 py-10 text-center font-sans text-sm text-pergament-muted dark:text-nocturn-muted"
    >
      <Loader2
        className="h-7 w-7 text-pergament-accent motion-safe:animate-spin dark:text-nocturn-gold"
        aria-hidden="true"
      />
      <span>Se încarcă {bookName}…</span>
    </div>
  );
}

function BookLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-pergament-surface/75 p-5 text-center font-sans text-sm leading-relaxed text-pergament-muted dark:bg-nocturn-elevated/70 dark:text-nocturn-muted"
    >
      <p className="font-semibold text-pergament-text dark:text-nocturn-text">
        Cartea nu s-a putut încărca.
      </p>
      <p className="mt-1">
        Verifică legătura la internet și încearcă din nou. Pentru citire fără internet, descarcă
        Biblia din Setări.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border bg-pergament-card px-4 text-sm font-semibold text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:hover:border-nocturn-gold"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>Încearcă din nou</span>
      </button>
    </div>
  );
}

type BibleScreen = 'books' | 'chapters' | 'reader' | 'bookmarks';
type BibleDirectoryTab = Testament | 'CATISME';

export interface BibleDeepLink {
  bookId: string;
  chapter: number;
  nonce: number;
}

interface BibleViewProps {
  preferences: UserPreferences;
  bookmarks: VerseBookmark[];
  readingProgress: ReadingProgress | null;
  initialTarget?: BibleDeepLink | null;
  onChangeFontSize: (delta: number) => void;
  onToggleReadingFont: () => void;
  onSaveProgress: (progress: ReadingProgress) => void;
  onUpsertBookmark: (bookmark: Omit<VerseBookmark, 'id' | 'createdAt'>) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
}

export function BibleView({
  preferences,
  bookmarks,
  readingProgress,
  initialTarget,
  onChangeFontSize,
  onToggleReadingFont,
  onSaveProgress,
  onUpsertBookmark,
  onRemoveBookmark,
}: BibleViewProps) {
  const [screen, setScreen] = useState<BibleScreen>('books');
  const [directoryTab, setDirectoryTab] = useState<BibleDirectoryTab>('NT');
  const [bookQuery, setBookQuery] = useState('');
  const [expandedCatisma, setExpandedCatisma] = useState<number | null>(1);

  const [selectedBookMeta, setSelectedBookMeta] = useState<BibleBookMeta | null>(
    null
  );
  const [loadedBook, setLoadedBook] = useState<BibleBook | null>(null);
  const [loadedBookId, setLoadedBookId] = useState<string | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // Only the latest request may update the screen (a quick Back + another book must not show the first one)
  const loadRequestRef = useRef(0);
  const [selectedChapterNum, setSelectedChapterNum] = useState<number>(1);
  // Opened from the Psaltire (20 Catisme): the chapter buttons stay inside the psalms there
  const [inPsaltire, setInPsaltire] = useState(false);

  const [selectedVerseNum, setSelectedVerseNum] = useState<number | null>(null);
  const [copiedVerseKey, setCopiedVerseKey] = useState<string | null>(null);
  const [noteModalVerse, setNoteModalVerse] = useState<BibleVerse | null>(null);

  const bookmarkMap = useMemo(
    () => new Map<string, VerseBookmark>(bookmarks.map((b) => [b.id, b])),
    [bookmarks]
  );

  // Bookmarks saved on the 1988 text whose verse has another number in the 1914 text (since 2.6.24)
  const shiftedBookmarks = useMemo(() => findShiftedBookmarks(bookmarks), [bookmarks]);
  const shiftedById = useMemo(
    () => new Map<string, VerseRef>(shiftedBookmarks.map((s) => [s.bookmark.id, s.now])),
    [shiftedBookmarks]
  );
  const [editionNoticeClosed, setEditionNoticeClosed] = useState(loadBible1914NoticeClosed);
  const closeEditionNotice = () => {
    saveBible1914NoticeClosed();
    setEditionNoticeClosed(true);
  };

  const filteredBooks = useMemo(() => {
    return bibleIndex.filter((book) => {
      if (!bookQuery.trim() && directoryTab !== 'CATISME' && book.testament !== directoryTab) {
        return false;
      }
      if (bookQuery.trim()) {
        return matchesRomanianQuery(`${book.name} ${book.shortName}`, bookQuery);
      }
      return true;
    });
  }, [directoryTab, bookQuery]);

  const loadBookData = async (meta: BibleBookMeta): Promise<BibleBook | null> => {
    const request = ++loadRequestRef.current;
    setLoadFailed(false);
    if (loadedBook && loadedBookId === meta.id) {
      setLoadingBook(false);
      return loadedBook;
    }
    setLoadingBook(true);
    try {
      const book = await loadBibleBook(meta.id);
      if (request !== loadRequestRef.current) return null;
      setLoadedBook(book);
      setLoadedBookId(meta.id);
      return book;
    } catch {
      if (request !== loadRequestRef.current) return null;
      setLoadedBook(null);
      setLoadedBookId(null);
      setLoadFailed(true);
      return null;
    } finally {
      if (request === loadRequestRef.current) setLoadingBook(false);
    }
  };

  useEffect(() => {
    if (!initialTarget) return;
    const meta = bibleIndex.find((b) => b.id === initialTarget.bookId);
    if (!meta) return;
    setSelectedBookMeta(meta);
    setSelectedChapterNum(Math.max(1, Math.min(meta.chaptersCount, initialTarget.chapter)));
    setSelectedVerseNum(null);
    setInPsaltire(false);
    // Open the reader at once; it shows the loading state until the book arrives
    setScreen('reader');
    void loadBookData(meta);
    // Runs once per deep link: each one carries a new nonce
  }, [initialTarget]);

  const handleOpenBook = (meta: BibleBookMeta) => {
    setSelectedBookMeta(meta);
    setSelectedVerseNum(null);
    setInPsaltire(false);
    // Switch screens first so the tap answers at once; the chapter list shows the loading state
    setScreen('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void loadBookData(meta);
  };

  const handleOpenChapter = (meta: BibleBookMeta, chapterNum: number) => {
    setSelectedBookMeta(meta);
    setSelectedChapterNum(chapterNum);
    setSelectedVerseNum(null);
    onSaveProgress({
      bookId: meta.id,
      bookName: meta.name,
      chapter: chapterNum,
      updatedAt: new Date().toISOString(),
    });
    setScreen('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToChapter = async (bookId: string, chapterNum: number, fromPsaltire = false) => {
    const meta = bibleIndex.find((b) => b.id === bookId);
    if (!meta) return;
    setInPsaltire(fromPsaltire);
    const loading = loadBookData(meta);
    handleOpenChapter(meta, chapterNum);
    await loading;
  };

  const handleCopyVerse = async (reference: string, text: string, key: string) => {
    const formatted = `${text} (${reference})`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedVerseKey(key);
      window.setTimeout(() => setCopiedVerseKey(null), 1800);
    } catch {
      // Fallback if clipboard API is unavailable
    }
  };

  // --- SCREEN 4: BOOKMARKS & NOTES ---
  if (screen === 'bookmarks') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <button
            type="button"
            onClick={() => setScreen('books')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Înapoi la Biblie</span>
          </button>
          <span className="pr-3 text-xs font-semibold text-pergament-muted dark:text-nocturn-muted">
            {bookmarks.length} salvate
          </span>
        </div>

        <h2 className="px-1 font-display text-xl font-semibold text-pergament-text dark:text-nocturn-text">
          Semne de carte și Notițe
        </h2>

        {bookmarks.length === 0 ? (
          <div className="rounded-2xl border border-pergament-border bg-pergament-card p-6 text-center text-sm text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
            Nu ai salvat încă niciun verset. În timpul lecturii, atinge orice verset
            pentru a-l salva la favorite sau pentru a adăuga o notiță personală.
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((bm) => {
              const ref = `${bm.bookName} ${bm.chapter}:${bm.verse}`;
              const now = shiftedById.get(bm.id);
              const nowRef = now ? `${bm.bookName} ${now.chapter}:${now.verse}` : '';
              return (
                <article
                  key={bm.id}
                  className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToChapter(bm.bookId, bm.chapter)}
                      className="min-h-[44px] min-w-0 break-words text-left font-display text-base font-semibold text-pergament-accent hover:underline dark:text-nocturn-gold"
                    >
                      {ref}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopyVerse(ref, bm.text, bm.id)}
                        aria-label={`Copiază ${ref}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface hover:text-pergament-text dark:text-nocturn-muted dark:hover:bg-nocturn-elevated dark:hover:text-nocturn-text"
                      >
                        {copiedVerseKey === bm.id ? (
                          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.id)}
                        aria-label={`Șterge ${ref}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-accent/10 hover:text-pergament-accent dark:text-nocturn-muted dark:hover:bg-nocturn-accent/15 dark:hover:text-nocturn-accent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 font-serif text-base leading-relaxed text-pergament-text dark:text-nocturn-text">
                    „{bm.text}”
                  </p>

                  {now && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-pergament-gold/50 px-3.5 py-2 text-sm text-pergament-text dark:border-nocturn-gold/40 dark:text-nocturn-text">
                      <p className="min-w-[7rem] flex-1 break-words">
                        Salvat din ediția 1988. În ediția 1914, versetul este probabil {nowRef}.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleJumpToChapter(bm.bookId, now.chapter)}
                        aria-label={`Deschide ${nowRef}`}
                        className="ml-auto inline-flex min-h-[44px] shrink-0 items-center rounded-xl px-3 font-semibold text-pergament-accent hover:bg-pergament-surface dark:text-nocturn-gold dark:hover:bg-nocturn-elevated"
                      >
                        Deschide
                      </button>
                    </div>
                  )}

                  {bm.note && (
                    <div className="mt-3 rounded-xl bg-pergament-surface/75 px-3.5 py-2.5 text-sm text-pergament-text/90 dark:bg-nocturn-elevated/80 dark:text-nocturn-text/90">
                      {/* Bordeaux, not gold, in Pergament: gold on this surface is only 3.45:1 */}
                      <span className="font-semibold text-pergament-accent dark:text-nocturn-gold">
                        Notiță:{' '}
                      </span>
                      {bm.note}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- SCREEN 3: CHAPTER VERSE READER ---
  if (screen === 'reader' && selectedBookMeta) {
    const bookReady = loadedBook !== null && loadedBookId === selectedBookMeta.id;
    const chapterData = bookReady
      ? loadedBook.chapters.find((c) => c.number === selectedChapterNum)
      : undefined;
    // On a book's first/last chapter the buttons continue into the previous/next book (canon order
    // of index.json); nothing before Facerea 1 or after the last book; the Psaltire keeps its ends
    const prevTarget = adjacentChapter(bibleIndex, selectedBookMeta.id, selectedChapterNum, -1, {
      withinBook: inPsaltire,
    });
    const nextTarget = adjacentChapter(bibleIndex, selectedBookMeta.id, selectedChapterNum, 1, {
      withinBook: inPsaltire,
    });
    const openTarget = (target: ChapterTarget) => {
      if (target.otherBook) void handleJumpToChapter(target.book.id, target.chapter);
      else handleOpenChapter(selectedBookMeta, target.chapter);
    };
    // Same book: "Cap. 5". Another book: its short name ("Mc. 1"), with the full name for screen readers
    const targetLabel = (target: ChapterTarget, direction: string) =>
      target.otherBook ? (
        <>
          <span className="sr-only">{`${direction}: ${target.book.name}, `}</span>
          <span>{`${target.book.shortName} ${target.chapter}`}</span>
        </>
      ) : (
        <span>Cap. {target.chapter}</span>
      );

    return (
      <>
        <TextReader
          title={`${selectedBookMeta.name}`}
          subtitle={`Capitolul ${selectedChapterNum}`}
          preferences={preferences}
          onBack={() => setScreen('chapters')}
          onChangeFontSize={onChangeFontSize}
          onToggleReadingFont={onToggleReadingFont}
          footer={
            // Only chapters that exist: no "Cap. 0" on Facerea 1 and nothing after the last book.
            // Wraps: at 125-150% text on a 360 px phone two buttons don't fit side by side, so the next
            // one goes to a second row, kept on the right by ml-auto (measured on 2.6.29: 5-18 px too wide);
            // ml-auto also keeps it on the right on Facerea 1, where there is no previous button
            prevTarget || nextTarget ? (
              <nav aria-label="Alte capitole" className="flex flex-wrap items-center justify-between gap-2">
                {prevTarget ? (
                  <button
                    type="button"
                    onClick={() => openTarget(prevTarget)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border px-3.5 text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
                  >
                    <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {targetLabel(prevTarget, 'Cartea anterioară')}
                  </button>
                ) : null}

                {nextTarget ? (
                  <button
                    type="button"
                    onClick={() => openTarget(nextTarget)}
                    className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border px-3.5 text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
                  >
                    {targetLabel(nextTarget, 'Cartea următoare')}
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : null}
              </nav>
            ) : undefined
          }
        >
          {!bookReady && loadFailed ? (
            <BookLoadError onRetry={() => void loadBookData(selectedBookMeta)} />
          ) : !bookReady ? (
            <BookLoading bookName={selectedBookMeta.name} />
          ) : !chapterData ? (
            <div className="rounded-xl bg-pergament-surface/75 p-5 text-center font-sans text-sm leading-relaxed text-pergament-muted dark:bg-nocturn-elevated/70 dark:text-nocturn-muted">
              <p className="font-semibold text-pergament-text dark:text-nocturn-text">
                Capitolul {selectedChapterNum} nu a fost importat încă în ediția offline.
              </p>
              <p className="mt-2">
                În această versiune sunt disponibile pentru lectură imediată capitolele:
                <strong className="text-pergament-text dark:text-nocturn-text">
                  {' '}
                  Matei 5–7, Ioan 1 și Psalmii 1, 22, 50, 90
                </strong>
                . Structura JSON este pregătită pentru importul complet al Bibliei.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-sans text-xs text-pergament-muted dark:text-nocturn-muted">
                Atinge orice verset pentru a-l copia, salva la favorite sau adăuga o notiță.
              </p>

              {chapterData.heading &&
                (chapterData.heading.length <= SHORT_HEADING_MAX_CHARS ? (
                  <h3 className="px-2.5 font-display text-[0.92em] font-semibold italic leading-snug text-pergament-accent dark:text-nocturn-accent">
                    {chapterData.heading}
                  </h3>
                ) : (
                  <p className="px-2.5 text-pretty">{chapterData.heading}</p>
                ))}

              {chapterData.verses.map((verse) => {
                const verseId = `${selectedBookMeta.id}:${selectedChapterNum}:${verse.number}`;
                const existingBookmark = bookmarkMap.get(verseId);
                const isSelected = selectedVerseNum === verse.number;
                const refLabel = `${selectedBookMeta.shortName} ${selectedChapterNum}:${verse.number}`;

                return (
                  <div
                    key={verse.number}
                    className={`rounded-xl px-2.5 py-2 transition-colors ${
                      isSelected
                        ? 'bg-pergament-gold/15 ring-1 ring-pergament-gold/50 dark:bg-nocturn-gold/15 dark:ring-nocturn-gold/40'
                        : existingBookmark
                          ? 'bg-pergament-surface/70 dark:bg-nocturn-elevated/50'
                          : 'hover:bg-pergament-surface/40 dark:hover:bg-nocturn-elevated/35'
                    }`}
                  >
                    {/* The row's padding is part of the tap target (-my-2 keeps the layout as it was): with the padding
                        on the row only, a one-line verse was a 32 px target on desktop at 150% (2.6.32) */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedVerseNum((prev) =>
                          prev === verse.number ? null : verse.number
                        )
                      }
                      className="-my-2 block min-h-[44px] w-full py-2 text-left"
                    >
                      <sup className="mr-1.5 font-sans text-[0.68em] font-bold text-pergament-accent dark:text-nocturn-gold">
                        {verse.number}
                      </sup>
                      <span>{verse.text}</span>
                      {existingBookmark && (
                        <Bookmark
                          className="ml-1.5 inline h-3.5 w-3.5 fill-pergament-gold text-pergament-gold dark:fill-nocturn-gold dark:text-nocturn-gold"
                          aria-label="Verset salvat"
                        />
                      )}
                    </button>

                    {existingBookmark?.note && (
                      <p className="mt-1.5 font-sans text-xs italic text-pergament-muted dark:text-nocturn-muted">
                        Notiță: {existingBookmark.note}
                      </p>
                    )}

                    {/* Subtle Inline Verse Action Bar */}
                    {isSelected && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-pergament-border/70 pt-2.5 font-sans dark:border-nocturn-border/70">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyVerse(refLabel, verse.text, verseId)
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pergament-card px-3 text-xs font-semibold text-pergament-text shadow-sm hover:bg-pergament-surface dark:bg-nocturn-elevated dark:text-nocturn-text dark:hover:bg-nocturn-border"
                        >
                          {copiedVerseKey === verseId ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Copiat!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copiază versetul</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (existingBookmark) {
                              onRemoveBookmark(verseId);
                            } else {
                              onUpsertBookmark({
                                bookId: selectedBookMeta.id,
                                bookName: selectedBookMeta.name,
                                chapter: selectedChapterNum,
                                verse: verse.number,
                                text: verse.text,
                              });
                            }
                          }}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold shadow-sm transition-colors ${
                            existingBookmark
                              ? 'bg-pergament-accent text-white dark:bg-nocturn-accent dark:text-white'
                              : 'bg-pergament-card text-pergament-text hover:bg-pergament-surface dark:bg-nocturn-elevated dark:text-nocturn-text dark:hover:bg-nocturn-border'
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${
                              existingBookmark ? 'fill-current' : ''
                            }`}
                          />
                          <span>
                            {existingBookmark ? 'Salvat' : 'Salvează la favorite'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setNoteModalVerse(verse)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pergament-card px-3 text-xs font-semibold text-pergament-text shadow-sm hover:bg-pergament-surface dark:bg-nocturn-elevated dark:text-nocturn-text dark:hover:bg-nocturn-border"
                        >
                          <NotebookPen className="h-3.5 w-3.5" />
                          <span>
                            {existingBookmark?.note
                              ? 'Editează notița'
                              : 'Adaugă notiță'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </TextReader>

        {noteModalVerse && (
          <BookmarkModal
            reference={`${selectedBookMeta.shortName} ${selectedChapterNum}:${noteModalVerse.number}`}
            verseText={noteModalVerse.text}
            initialNote={
              bookmarkMap.get(
                `${selectedBookMeta.id}:${selectedChapterNum}:${noteModalVerse.number}`
              )?.note
            }
            onSave={(note) => {
              onUpsertBookmark({
                bookId: selectedBookMeta.id,
                bookName: selectedBookMeta.name,
                chapter: selectedChapterNum,
                verse: noteModalVerse.number,
                text: noteModalVerse.text,
                note: note || undefined,
              });
              setNoteModalVerse(null);
            }}
            onClose={() => setNoteModalVerse(null)}
          />
        )}
      </>
    );
  }

  // --- SCREEN 2: CHAPTER GRID ---
  if (screen === 'chapters' && selectedBookMeta) {
    const bookReady = loadedBook !== null && loadedBookId === selectedBookMeta.id;
    const importedChapterNums = new Set(
      bookReady ? loadedBook.chapters.map((c) => c.number) : []
    );

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <button
            type="button"
            onClick={() => setScreen('books')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Cărți</span>
          </button>
          <span className="pr-3 text-xs font-medium text-pergament-muted dark:text-nocturn-muted">
            {selectedBookMeta.chaptersCount} capitole
          </span>
        </div>

        <div className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <h2 className="font-display text-xl font-semibold text-pergament-text dark:text-nocturn-text">
            {selectedBookMeta.name}
          </h2>
          {bookReady && (
            <p className="mt-1 text-xs text-pergament-muted dark:text-nocturn-muted">
              {importedChapterNums.size > 0
                ? `Capitole evidențiate sunt disponibile integral offline (${Array.from(importedChapterNums).join(', ')}).`
                : 'Alege un capitol. Textul acestei cărți va fi importat în pachetul complet offline.'}
            </p>
          )}

          {!bookReady && loadFailed ? (
            <div className="mt-4">
              <BookLoadError onRetry={() => void loadBookData(selectedBookMeta)} />
            </div>
          ) : !bookReady || loadingBook ? (
            <BookLoading bookName={selectedBookMeta.name} />
          ) : (
            <div className="mt-4 grid grid-cols-5 gap-x-[6px] gap-y-2 sm:grid-cols-7 sm:gap-x-2">
              {/* On phones the column gap is in px, so it doesn't grow with the app text size: with 0.5rem a chapter
                  button was 43 px wide at 137,5% and 41 px at 150% on a 360 px screen (now 47 / 45 px) */}
              {Array.from(
                { length: selectedBookMeta.chaptersCount },
                (_, i) => i + 1
              ).map((chNum) => {
                const isImported = importedChapterNums.has(chNum);
                return (
                  <button
                    key={chNum}
                    type="button"
                    onClick={() => {
                      // The chapter list is the whole book, also after a psalm from the Psaltire
                      setInPsaltire(false);
                      handleOpenChapter(selectedBookMeta, chNum);
                    }}
                    className={`flex min-h-[46px] items-center justify-center rounded-xl border text-sm font-semibold transition-colors ${
                      isImported
                        ? 'border-pergament-gold bg-pergament-gold/15 text-pergament-accent hover:bg-pergament-gold/25 dark:border-nocturn-gold/70 dark:bg-nocturn-gold/15 dark:text-nocturn-gold dark:hover:bg-nocturn-gold/25'
                        : 'border-pergament-border/70 bg-pergament-surface/50 text-pergament-muted hover:bg-pergament-surface hover:text-pergament-text dark:border-nocturn-border/70 dark:bg-nocturn-elevated/40 dark:text-nocturn-muted dark:hover:bg-nocturn-elevated dark:hover:text-nocturn-text'
                    }`}
                  >
                    {chNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- SCREEN 1: BOOKS DIRECTORY ---
  return (
    <div className="space-y-4">
      {/* Top Action Row: Bookmarks Drawer Button */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
          Sfânta Scriptură
        </h2>
        <button
          type="button"
          onClick={() => setScreen('bookmarks')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-pergament-border bg-pergament-card px-3.5 text-xs font-semibold text-pergament-text shadow-sm transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <Bookmark className="h-4 w-4 text-pergament-gold dark:text-nocturn-gold" />
          <span>Semne de carte ({bookmarks.length})</span>
        </button>
      </div>

      {/* Once, for bookmarks saved on the 1988 text that now point at another verse */}
      {shiftedBookmarks.length > 0 && !editionNoticeClosed && (
        <BibleEditionNotice
          count={shiftedBookmarks.length}
          onOpenBookmarks={() => {
            closeEditionNotice();
            setScreen('bookmarks');
          }}
          onClose={closeEditionNotice}
        />
      )}

      {/* Continue Reading Card */}
      {readingProgress && (
        <button
          type="button"
          onClick={() =>
            handleJumpToChapter(readingProgress.bookId, readingProgress.chapter)
          }
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-pergament-gold/50 bg-pergament-surface/80 p-4 text-left shadow-sm transition-colors hover:bg-pergament-surface dark:border-nocturn-gold/35 dark:bg-nocturn-card dark:hover:bg-nocturn-elevated"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pergament-accent/10 text-pergament-accent dark:bg-nocturn-gold/15 dark:text-nocturn-gold">
              <BookMarked className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
                Continuă lectura
              </p>
              <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                {readingProgress.bookName}, Capitolul {readingProgress.chapter}
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
        </button>
      )}

      {/* Search Book */}
      <SearchBar
        value={bookQuery}
        onChange={setBookQuery}
        placeholder="Caută o carte"
        ariaLabel="Caută cărțile Bibliei"
        hint="De exemplu: Psalmi, Matei, Ioan, Facerea."
      />

      {/* Testament & Catisme Switcher */}
      {!bookQuery.trim() && (
        <div
          role="tablist"
          aria-label="Secțiune Biblie"
          className="grid grid-cols-3 rounded-2xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-card"
        >
          <button
            type="button"
            role="tab"
            aria-selected={directoryTab === 'VT'}
            onClick={() => setDirectoryTab('VT')}
            className={`min-h-[44px] rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm ${
              directoryTab === 'VT'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
                : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
            }`}
          >
            Vechiul Testament
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={directoryTab === 'NT'}
            onClick={() => setDirectoryTab('NT')}
            className={`min-h-[44px] rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm ${
              directoryTab === 'NT'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
                : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
            }`}
          >
            Noul Testament
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={directoryTab === 'CATISME'}
            onClick={() => setDirectoryTab('CATISME')}
            className={`min-h-[44px] rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm ${
              directoryTab === 'CATISME'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
                : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
            }`}
          >
            Psaltire (20 Catisme)
          </button>
        </div>
      )}

      {/* Psaltirea pe 20 Catisme View */}
      {!bookQuery.trim() && directoryTab === 'CATISME' ? (
        <div className="space-y-2.5">
          {catismeList.map((catisma) => {
            const isOpen = expandedCatisma === catisma.number;
            return (
              <div
                key={catisma.number}
                className="overflow-hidden rounded-2xl border border-pergament-border bg-pergament-card shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCatisma(isOpen ? null : catisma.number)
                  }
                  aria-expanded={isOpen}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-pergament-surface/60 dark:hover:bg-nocturn-elevated/60"
                >
                  <div>
                    <span className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                      {catisma.title}
                    </span>
                    <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                      {catisma.range}
                    </p>
                  </div>
                  <ChevronRight
                    className={`h-5 w-5 shrink-0 text-pergament-muted transition-transform dark:text-nocturn-muted ${
                      isOpen ? 'rotate-90' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="space-y-3 border-t border-pergament-border/70 px-4 py-3.5 dark:border-nocturn-border/70">
                    {catisma.stari.map(([start, end], stIdx) => {
                      const psalms = Array.from(
                        { length: end - start + 1 },
                        (_, i) => start + i
                      );
                      return (
                        <div key={`${catisma.number}-st-${stIdx}`} className="space-y-1.5">
                          <p className="text-xs font-semibold text-pergament-muted dark:text-nocturn-muted">
                            Starea {stIdx + 1}{' '}
                            <span className="font-normal">
                              (Slavă Tatălui... Și acum...)
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {psalms.map((psNum) => (
                              <button
                                key={psNum}
                                type="button"
                                onClick={() => handleJumpToChapter('psalmi', psNum, true)}
                                className="inline-flex min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-surface px-3 text-xs font-semibold text-pergament-text transition-colors hover:border-pergament-gold hover:bg-pergament-card dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text dark:hover:border-nocturn-gold"
                              >
                                Ps. {psNum}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Books List (All 80 Orthodox Bible books) */
        <div className="space-y-2">
          {filteredBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => handleOpenBook(book)}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-pergament-border bg-pergament-card px-4 py-3 text-left shadow-sm transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40"
            >
              <div className="min-w-0">
                <span className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                  {book.name}
                </span>
                <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                  {book.chaptersCount}{' '}
                  {book.chaptersCount === 1 ? 'capitol' : 'capitole'}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
