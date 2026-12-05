import { useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarDays } from 'lucide-react';
import { MonthGrid } from './components/calendar/MonthGrid';
import { TodayCard } from './components/calendar/TodayCard';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { BibleView } from './components/reader/BibleView';
import { PrayersView } from './components/reader/PrayersView';
import { MoreView } from './components/tools/MoreView';
import {
  clampFontSize,
  loadBookmarks,
  loadConfessionState,
  loadPomelnic,
  loadPreferences,
  loadReadingProgress,
  removeBookmark,
  saveConfessionState,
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

  const [activeTab, setActiveTab] = useState<AppTab>('azi');
  const [calendarView, setCalendarView] = useState<'day' | 'month'>('day');

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [gridYear, setGridYear] = useState<number>(() => new Date().getFullYear());
  const [gridMonth, setGridMonth] = useState<number>(() => new Date().getMonth());

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'nocturn') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(preferences);
  }, [preferences]);

  const currentCalendarDay = useMemo(
    () => getCalendarDay(selectedDate),
    [selectedDate]
  );

  const handleToggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'pergament' ? 'nocturn' : 'pergament',
    }));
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

  return (
    <div className="min-h-[100dvh] bg-pergament-bg text-pergament-text transition-colors dark:bg-nocturn-bg dark:text-nocturn-text">
      <Header
        activeTab={activeTab}
        theme={preferences.theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        {activeTab === 'azi' && (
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
                onPrevDay={() => handleShiftDay(-1)}
                onNextDay={() => handleShiftDay(1)}
                onResetToday={handleResetToday}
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
            onToggleTheme={handleToggleTheme}
            onToggleFavoritePrayer={handleToggleFavoritePrayer}
          />
        )}

        {activeTab === 'biblie' && (
          <BibleView
            preferences={preferences}
            bookmarks={bookmarks}
            readingProgress={readingProgress}
            onChangeFontSize={handleChangeFontSize}
            onToggleReadingFont={handleToggleReadingFont}
            onToggleTheme={handleToggleTheme}
            onSaveProgress={handleSaveProgress}
            onUpsertBookmark={handleUpsertBookmark}
            onRemoveBookmark={handleRemoveBookmark}
          />
        )}

        {activeTab === 'mai-multe' && (
          <MoreView
            preferences={preferences}
            pomelnic={pomelnic}
            confession={confession}
            onUpdatePreferences={setPreferences}
            onChangePomelnic={handleChangePomelnic}
            onChangeConfession={handleChangeConfession}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default App;
