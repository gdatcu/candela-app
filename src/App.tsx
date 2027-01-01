import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CalendarDays, Church, Download, Pause, Play, Radio, X } from 'lucide-react';
import { MonthGrid } from './components/calendar/MonthGrid';
import { SaintLifeView } from './components/calendar/SaintLifeView';
import { TodayCard } from './components/calendar/TodayCard';
import { BottomNav } from './components/layout/BottomNav';
import {
  GlobalSearchModal,
  type GlobalSearchAction,
} from './components/layout/GlobalSearchModal';
import { Header } from './components/layout/Header';
import { WhatsNewCard } from './components/layout/WhatsNewCard';
import { BibleView, type BibleDeepLink } from './components/reader/BibleView';
import { PrayersView } from './components/reader/PrayersView';
import { MoreView, type MoreDeepLink } from './components/tools/MoreView';
import {
  checkForAppUpdate,
  isNativeAndroid,
  openApkDownload,
  type RemoteApkManifest,
} from './services/appUpdater';
import {
  formatCountdown,
  radioPlayer,
  type RadioPlayerState,
} from './services/radioPlayer';
import {
  requestScreenWakeLock,
  type WakeLockController,
} from './services/readerFeatures';
import { warmPriorityBibleBooks } from './services/bibleLoader';
import { hasSaintLife, warmLivesForDate } from './services/livesLoader';
import { applyThemeColor } from './services/themeColors';
import { syncAndroidHomeWidget } from './services/widgetBridge';
import {
  saveLastSeenVersion,
  whatsNewOnStart,
  type WhatsNewNote,
} from './services/whatsNew';
import {
  clampAppTextScale,
  clampFontSize,
  DEFAULT_APP_TEXT_SCALE,
  loadBookmarks,
  loadConfessionState,
  loadOnomastici,
  loadPomelnic,
  loadPreferences,
  loadReadingProgress,
  removeBookmark,
  saveConfessionState,
  saveOnomastici,
  savePomelnic,
  savePreferences,
  saveReadingProgress,
  toggleFavoritePrayer,
  upsertBookmark,
} from './services/localStore';
import { getCalendarDay } from './services/orthodoxCalendar';
import type {
  AppTab,
  ConfessionState,
  OnomasticaEntry,
  PomelnicEntry,
  ReadingProgress,
  UserPreferences,
  VerseBookmark,
} from './types/orthodox';

export function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [bookmarks, setBookmarks] = useState<VerseBookmark[]>(loadBookmarks);
  const [readingProgress, setReadingProgress] = useState<ReadingProgress | null>(
    loadReadingProgress
  );
  const [pomelnic, setPomelnic] = useState<PomelnicEntry[]>(loadPomelnic);
  const [confession, setConfession] =
    useState<ConfessionState>(loadConfessionState);
  const [onomastici, setOnomastici] = useState<OnomasticaEntry[]>(loadOnomastici);

  const [activeTab, setActiveTab] = useState<AppTab>('azi');
  const [calendarView, setCalendarView] = useState<'day' | 'month'>('day');
  // MM-DD of the saint's life open in the reader on Azi, or null for the day card
  const [lifeDay, setLifeDay] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [gridYear, setGridYear] = useState<number>(() => new Date().getFullYear());
  const [gridMonth, setGridMonth] = useState<number>(() => new Date().getMonth());
  const [availableUpdate, setAvailableUpdate] = useState<RemoteApkManifest | null>(null);
  const [churchMode, setChurchMode] = useState(false);
  const churchWakeLockRef = useRef<WakeLockController | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bibleTarget, setBibleTarget] = useState<BibleDeepLink | null>(null);
  const [moreTarget, setMoreTarget] = useState<MoreDeepLink | null>(null);
  const [radioState, setRadioState] = useState<RadioPlayerState>(() =>
    radioPlayer.getState()
  );
  // "Ce este nou" after a silent web update. Read during the first render, before the effect below
  // saves the preferences (which would make a new install look like an earlier one). The Android
  // app already shows the note in its update banner, before the new version is installed.
  const [whatsNewStart] = useState(() => (isNativeAndroid() ? null : whatsNewOnStart()));
  const [whatsNew, setWhatsNew] = useState<WhatsNewNote | null>(
    () => whatsNewStart?.show ?? null
  );

  useEffect(() => {
    if (whatsNewStart?.remember) saveLastSeenVersion(whatsNewStart.remember);
  }, [whatsNewStart]);

  useEffect(() => {
    return radioPlayer.subscribe(setRadioState);
  }, []);

  useEffect(() => {
    // Cache the 4 Gospels and the Psalms in the background once the first screen has settled,
    // so opening them later is instant and works offline (UI/UX review, finding 10)
    // and this month's saints' lives (one small file), so the day's life also opens offline
    const timer = window.setTimeout(() => {
      void warmPriorityBibleBooks();
      void warmLivesForDate();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'nocturn') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    applyThemeColor(preferences.theme);
    // A−/A+ for the whole app: every Tailwind size is in rem, so the root font size scales text and spacing.
    // 100% leaves the browser's own base size (and the user's system setting) untouched.
    const appScale = clampAppTextScale(preferences.appTextScale);
    root.style.fontSize = appScale === DEFAULT_APP_TEXT_SCALE ? '' : `${appScale}%`;
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    return () => {
      void churchWakeLockRef.current?.release();
      churchWakeLockRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    void syncAndroidHomeWidget(getCalendarDay(new Date()));
    let active = true;
    void checkForAppUpdate().then((result) => {
      if (active && result.status === 'available' && result.manifest) {
        setAvailableUpdate(result.manifest);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const currentCalendarDay = useMemo(
    () => getCalendarDay(selectedDate),
    [selectedDate]
  );

  const handleCloseWhatsNew = () => {
    if (whatsNew) saveLastSeenVersion(whatsNew.version);
    setWhatsNew(null);
  };

  const handleToggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'pergament' ? 'nocturn' : 'pergament',
    }));
  };

  const handleToggleChurchMode = async () => {
    if (churchMode) {
      await churchWakeLockRef.current?.release();
      churchWakeLockRef.current = null;
      setChurchMode(false);
      return;
    }

    setPreferences((prev) => ({
      ...prev,
      theme: 'nocturn',
    }));
    const controller = await requestScreenWakeLock();
    churchWakeLockRef.current = controller;
    setChurchMode(true);
  };

  const handleChangeFontSize = (delta: number) => {
    setPreferences((prev) => ({
      ...prev,
      fontSize: clampFontSize(prev.fontSize + delta),
    }));
  };

  const handleToggleReadingFont = () => {
    setPreferences((prev) => ({
      ...prev,
      readingFont: prev.readingFont === 'serif' ? 'sans' : 'serif',
    }));
  };

  const handleToggleFavoritePrayer = (prayerId: string) => {
    setPreferences((prev) => toggleFavoritePrayer(prev, prayerId));
  };

  const handleSaveProgress = (progress: ReadingProgress) => {
    setReadingProgress(progress);
    saveReadingProgress(progress);
  };

  const handleUpsertBookmark = (
    bookmark: Omit<VerseBookmark, 'id' | 'createdAt'>
  ) => {
    setBookmarks((prev) => upsertBookmark(prev, bookmark));
  };

  const handleRemoveBookmark = (bookmarkId: string) => {
    setBookmarks((prev) => removeBookmark(prev, bookmarkId));
  };

  const handleChangePomelnic = (next: PomelnicEntry[]) => {
    setPomelnic(next);
    savePomelnic(next);
  };

  const handleChangeConfession = (next: ConfessionState) => {
    setConfession(next);
    saveConfessionState(next);
  };

  const handleRestoreBackup = (restored: {
    preferences?: UserPreferences;
    bookmarks?: VerseBookmark[];
    readingProgress?: ReadingProgress | null;
    pomelnic?: PomelnicEntry[];
  }) => {
    if (restored.preferences) setPreferences(restored.preferences);
    if (restored.bookmarks) setBookmarks(restored.bookmarks);
    if (restored.readingProgress !== undefined) {
      setReadingProgress(restored.readingProgress);
    }
    if (restored.pomelnic) setPomelnic(restored.pomelnic);
  };

  const handleShiftDay = (delta: number) => {
    setSelectedDate((prev) => {
      const next = new Date(
        prev.getFullYear(),
        prev.getMonth(),
        prev.getDate() + delta
      );
      setGridYear(next.getFullYear());
      setGridMonth(next.getMonth());
      return next;
    });
  };

  const handleResetToday = () => {
    const now = new Date();
    setSelectedDate(now);
    setGridYear(now.getFullYear());
    setGridMonth(now.getMonth());
  };

  const handleShiftMonth = (delta: number) => {
    const target = new Date(gridYear, gridMonth + delta, 1);
    setGridYear(target.getFullYear());
    setGridMonth(target.getMonth());
  };

  const handleOpenDayDetail = (date: Date) => {
    setSelectedDate(date);
    setCalendarView('day');
  };

  const handleOpenBiblePassage = (bookId: string, chapter: number) => {
    setBibleTarget({ bookId, chapter, nonce: Date.now() });
    setActiveTab('biblie');
  };

  const handleSelectTab = (tab: AppTab) => {
    // The bottom bar always opens a tab at its start, never at a screen opened from elsewhere.
    // Mai multe gets an explicit "menu" target, so tapping it while already inside Setări
    // (same tab, MoreView stays mounted) still goes back to the list.
    setMoreTarget(tab === 'mai-multe' ? { section: 'menu', nonce: Date.now() } : null);
    setLifeDay(null);
    setActiveTab(tab);
  };

  // The logo and the app's name in the header: Azi, day view, today's date, at the top.
  const handleGoHome = () => {
    handleSelectTab('azi');
    setCalendarView('day');
    handleResetToday();
    window.scrollTo({ top: 0 });
  };

  const handleOpenMoreSection = (section: MoreDeepLink['section']) => {
    setMoreTarget({ section, nonce: Date.now() });
    setActiveTab('mai-multe');
    window.scrollTo({ top: 0 });
  };

  const handleGlobalSearchSelect = (action: GlobalSearchAction) => {
    switch (action.type) {
      case 'date': {
        const year = selectedDate.getFullYear();
        const target = new Date(year, action.month, action.day);
        setSelectedDate(target);
        setGridYear(year);
        setGridMonth(action.month);
        setCalendarView('day');
        setLifeDay(null);
        setActiveTab('azi');
        break;
      }
      case 'bible':
        handleOpenBiblePassage(action.bookId, action.chapter);
        break;
      case 'prayers':
        setActiveTab('rugaciuni');
        break;
      case 'more':
        if (action.section) {
          handleOpenMoreSection(action.section);
        } else {
          handleSelectTab('mai-multe');
        }
        break;
    }
  };

  return (
    <div className="min-h-[100dvh] bg-pergament-bg text-pergament-text transition-colors dark:bg-nocturn-bg dark:text-nocturn-text">
      <Header
        activeTab={activeTab}
        theme={preferences.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSettings={() => handleOpenMoreSection('setari')}
        onGoHome={handleGoHome}
      />

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        {churchMode && (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-nocturn-gold/40 bg-nocturn-card px-3.5 py-2.5 text-nocturn-text shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-nocturn-gold">
              <Church className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Mod „În Biserică” activ · ecran treaz</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('rugaciuni')}
                className="min-h-[44px] rounded-xl border border-nocturn-border bg-nocturn-elevated px-3 text-xs font-semibold text-nocturn-text transition-colors hover:border-nocturn-gold"
              >
                Rugăciuni
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('biblie')}
                className="min-h-[44px] rounded-xl border border-nocturn-border bg-nocturn-elevated px-3 text-xs font-semibold text-nocturn-text transition-colors hover:border-nocturn-gold"
              >
                Biblie
              </button>
              <button
                type="button"
                onClick={() => void handleToggleChurchMode()}
                aria-label="Ieși din modul În Biserică"
                className="min-h-[44px] rounded-xl border border-nocturn-accent/50 bg-nocturn-accent/15 px-3 text-xs font-semibold text-nocturn-accent transition-colors hover:bg-nocturn-accent/25"
              >
                Ieși
              </button>
            </div>
          </div>
        )}

        {whatsNew && (
          <WhatsNewCard
            version={whatsNew.version}
            note={whatsNew.note}
            onClose={handleCloseWhatsNew}
          />
        )}

        {availableUpdate && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-pergament-gold/50 bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-pergament-text dark:text-nocturn-text">
                Actualizare Candela disponibilă (v{availableUpdate.version})
              </p>
              <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
                Descarcă și instalează cea mai nouă versiune Android (build #{availableUpdate.buildNumber}).
              </p>
              {availableUpdate.notes && (
                <p className="mt-1.5 text-sm text-pergament-text dark:text-nocturn-text">
                  <span className="font-semibold">Ce este nou:</span> {availableUpdate.notes}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => openApkDownload(availableUpdate.apkUrl)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pergament-accent px-3.5 text-xs font-semibold text-white transition-colors hover:bg-pergament-accent/90 dark:bg-nocturn-accent"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Actualizează</span>
              </button>
              <button
                type="button"
                onClick={() => setAvailableUpdate(null)}
                aria-label="Închide notificarea de actualizare"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'azi' && lifeDay && (
          <SaintLifeView
            monthDayKey={lifeDay}
            preferences={preferences}
            onBack={() => {
              setLifeDay(null);
              window.scrollTo({ top: 0 });
            }}
            onChangeFontSize={handleChangeFontSize}
            onToggleReadingFont={handleToggleReadingFont}
          />
        )}

        {activeTab === 'azi' && !lifeDay && (
          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="Mod de vizualizare calendar"
              className="grid grid-cols-2 rounded-2xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-card"
            >
              <button
                type="button"
                role="tab"
                aria-selected={calendarView === 'day'}
                onClick={() => setCalendarView('day')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
                  calendarView === 'day'
                    ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
                    : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
                }`}
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>Ziua</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={calendarView === 'month'}
                onClick={() => {
                  setGridYear(selectedDate.getFullYear());
                  setGridMonth(selectedDate.getMonth());
                  setCalendarView('month');
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
                  calendarView === 'month'
                    ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
                    : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
                }`}
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span>Calendar lunar</span>
              </button>
            </div>

            {calendarView === 'day' ? (
              <TodayCard
                day={currentCalendarDay}
                onomastici={onomastici}
                onPrevDay={() => handleShiftDay(-1)}
                onNextDay={() => handleShiftDay(1)}
                onResetToday={handleResetToday}
                onOpenBiblePassage={handleOpenBiblePassage}
                onOpenLife={
                  hasSaintLife(currentCalendarDay.monthDayKey)
                    ? () => {
                        setLifeDay(currentCalendarDay.monthDayKey);
                        window.scrollTo({ top: 0 });
                      }
                    : undefined
                }
              />
            ) : (
              <MonthGrid
                year={gridYear}
                monthIndex={gridMonth}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onOpenDayDetail={handleOpenDayDetail}
                onPrevMonth={() => handleShiftMonth(-1)}
                onNextMonth={() => handleShiftMonth(1)}
                onResetToday={handleResetToday}
              />
            )}
          </div>
        )}

        {activeTab === 'rugaciuni' && (
          <PrayersView
            preferences={preferences}
            onChangeFontSize={handleChangeFontSize}
            onToggleReadingFont={handleToggleReadingFont}
            onToggleFavoritePrayer={handleToggleFavoritePrayer}
          />
        )}

        {activeTab === 'biblie' && (
          <BibleView
            preferences={preferences}
            bookmarks={bookmarks}
            readingProgress={readingProgress}
            initialTarget={bibleTarget}
            onChangeFontSize={handleChangeFontSize}
            onToggleReadingFont={handleToggleReadingFont}
            onSaveProgress={handleSaveProgress}
            onUpsertBookmark={handleUpsertBookmark}
            onRemoveBookmark={handleRemoveBookmark}
          />
        )}

        {activeTab === 'mai-multe' && (
          <MoreView
            openTarget={moreTarget}
            preferences={preferences}
            pomelnic={pomelnic}
            confession={confession}
            onomastici={onomastici}
            churchMode={churchMode}
            onToggleChurchMode={() => void handleToggleChurchMode()}
            onUpdatePreferences={setPreferences}
            onChangePomelnic={handleChangePomelnic}
            onChangeConfession={handleChangeConfession}
            onChangeOnomastici={(next) => {
              setOnomastici(next);
              saveOnomastici(next);
            }}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </main>

      {radioState.station && (
        <div
          role="region"
          aria-label="Player Radio Ortodox"
          className="fixed bottom-[4.5rem] left-0 right-0 z-30 mx-auto max-w-2xl px-4"
        >
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-pergament-gold/50 bg-pergament-card/95 px-3.5 py-2 shadow-lg backdrop-blur dark:border-nocturn-gold/40 dark:bg-nocturn-card/95">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Radio
                className="h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-pergament-text dark:text-nocturn-text">
                  {radioState.station.name}
                </p>
                <p className="truncate text-xs text-pergament-muted dark:text-nocturn-muted">
                  {radioState.status === 'playing'
                    ? 'În direct'
                    : radioState.status === 'loading'
                      ? 'Se conectează...'
                      : 'În pauză'}
                  {radioState.sleepRemainingSeconds !== null
                    ? ` · Oprire în ${formatCountdown(radioState.sleepRemainingSeconds)}`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  radioState.status === 'playing'
                    ? radioPlayer.pause()
                    : void radioPlayer.resume()
                }
                aria-label={
                  radioState.status === 'playing' ? 'Pauză radio' : 'Redă radio'
                }
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-pergament-accent text-white dark:bg-nocturn-accent"
              >
                {radioState.status === 'playing' ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => radioPlayer.stop()}
                aria-label="Închide player radio"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {searchOpen && (
        <GlobalSearchModal
          onClose={() => setSearchOpen(false)}
          onSelect={handleGlobalSearchSelect}
        />
      )}
    </div>
  );
}

export default App;
