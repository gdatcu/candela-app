import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  formatIsoDate,
  getMonthCalendarDays,
  ROMANIAN_MONTHS_CAPITALIZED,
  ROMANIAN_WEEKDAYS_SHORT,
} from '../../services/orthodoxCalendar';
import type { CalendarDay, FastingType } from '../../types/orthodox';
import { CrossBadge } from './CrossBadge';

interface MonthGridProps {
  year: number;
  monthIndex: number;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onOpenDayDetail: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onResetToday: () => void;
}

function getFastingDotClass(type: FastingType): string | null {
  switch (type) {
    case 'fast':
      return 'bg-pergament-accent dark:bg-nocturn-accent';
    case 'oil_wine':
    case 'dairy_eggs':
      return 'bg-amber-600 dark:bg-amber-400';
    case 'fish':
      return 'bg-teal-600 dark:bg-teal-400';
    case 'harti':
      return 'bg-emerald-600 dark:bg-emerald-400';
    case 'normal':
    default:
      return null;
  }
}

export function MonthGrid({
  year,
  monthIndex,
  selectedDate,
  onSelectDate,
  onOpenDayDetail,
  onPrevMonth,
  onNextMonth,
  onResetToday,
}: MonthGridProps) {
  const days = getMonthCalendarDays(year, monthIndex);
  const selectedIso = formatIsoDate(selectedDate);

  // Convert JS getDay() (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
  const firstWeekdayOffset = (days[0].dayOfWeek + 6) % 7;
  const selectedDay: CalendarDay | undefined = days.find(
    (d) => d.isoDate === selectedIso
  );

  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() === monthIndex;

  return (
    <div className="space-y-4">
      {/* Month / Year Navigation */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Luna anterioară"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center">
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            {ROMANIAN_MONTHS_CAPITALIZED[monthIndex]} {year}
          </h2>
          {!isCurrentMonth && (
            // The whole 44 x 44 px box is the target and the pill inside keeps its small look;
            // the -6 px margins keep the month header only 6 px taller than with the bare pill
            <button
              type="button"
              onClick={onResetToday}
              className="group -my-[6px] inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-1"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-pergament-surface px-2.5 py-0.5 text-xs font-medium text-pergament-accent transition-colors group-hover:bg-pergament-border/60 dark:bg-nocturn-elevated dark:text-nocturn-gold dark:group-hover:bg-nocturn-border/60">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Azi</span>
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Luna următoare"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Calendar Grid. On phones the side padding is 3 px and there is no gap between columns,
          so neither grows with the app text size and a day cell stays >= 44 px wide on a 360 px
          screen at 100% and 137,5% (45.8 / 44.1 px; 48 / 46.2 px on 375 px). At 150% it is 43.5 px
          on 360 px, accepted (George, 29 Dec 2026). Wider screens keep the roomier grid. */}
      <div className="rounded-2xl border border-pergament-border bg-pergament-card px-[3px] py-3 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card sm:p-3">
        <div className="mb-2 grid grid-cols-7 text-center sm:gap-x-1">
          {ROMANIAN_WEEKDAYS_SHORT.map((label, idx) => (
            <div
              key={label}
              className={`py-1.5 text-xs font-semibold uppercase tracking-wide ${
                idx === 6
                  ? 'text-pergament-accent dark:text-nocturn-accent'
                  : 'text-pergament-muted dark:text-nocturn-muted'
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-x-0 gap-y-1 sm:gap-x-1">
          {Array.from({ length: firstWeekdayOffset }).map((_, i) => (
            <div key={`empty-${i}`} aria-hidden="true" />
          ))}

          {days.map((day) => {
            const isSelected = day.isoDate === selectedIso;
            const isRed = day.cross === 'red' || day.dayOfWeek === 0;
            const dotClass = getFastingDotClass(day.fasting.type);

            return (
              <button
                key={day.isoDate}
                type="button"
                onClick={() => onSelectDate(day.date)}
                aria-label={`${day.formattedDate}, ${day.saints[0]}, ${day.fasting.label}`}
                aria-pressed={isSelected}
                className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-1 transition-colors ${
                  isSelected
                    ? 'border-pergament-accent bg-pergament-accent/10 dark:border-nocturn-gold dark:bg-nocturn-gold/15'
                    : day.isToday
                      ? 'border-pergament-gold bg-pergament-surface/80 dark:border-nocturn-gold/60 dark:bg-nocturn-elevated'
                      : 'border-transparent hover:bg-pergament-surface/60 dark:hover:bg-nocturn-elevated/60'
                }`}
              >
                <span
                  className={`text-sm font-semibold leading-none ${
                    isRed
                      ? 'text-pergament-accent dark:text-nocturn-accent'
                      : 'text-pergament-text dark:text-nocturn-text'
                  }`}
                >
                  {day.date.getDate()}
                </span>

                <div className="mt-1 flex h-3 items-center gap-1">
                  {day.cross !== 'none' && (
                    <CrossBadge level={day.cross} compact />
                  )}
                  {dotClass && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${dotClass}`}
                      title={day.fasting.label}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-pergament-border/70 pt-3 text-xs text-pergament-muted dark:border-nocturn-border/70 dark:text-nocturn-muted">
          <span className="inline-flex items-center gap-1">
            <span className="font-serif font-bold text-pergament-accent dark:text-nocturn-accent">
              ✝
            </span>
            Cruce Roșie
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="font-serif font-bold text-pergament-text dark:text-nocturn-text">
              ✝
            </span>
            Cruce Neagră
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-pergament-accent dark:bg-nocturn-accent" />
            Post
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
            Pește
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400" />
            Ulei și vin
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            Harți
          </span>
        </div>
      </div>

      {/* Selected Day Preview Card */}
      {selectedDay && (
        <div className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-pergament-muted dark:text-nocturn-muted">
                {selectedDay.formattedDate}
              </p>
              {selectedDay.movableTitle && (
                <p className="font-display text-sm font-semibold text-pergament-accent dark:text-nocturn-gold">
                  {selectedDay.movableTitle}
                </p>
              )}
              <p className="font-serif text-base font-medium text-pergament-text dark:text-nocturn-text">
                {selectedDay.saints[0]}
              </p>
              <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                {selectedDay.fasting.label}
              </p>
            </div>
            <CrossBadge level={selectedDay.cross} compact />
          </div>

          <button
            type="button"
            onClick={() => onOpenDayDetail(selectedDay.date)}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-pergament-surface px-4 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-border/60 dark:bg-nocturn-elevated dark:text-nocturn-gold dark:hover:bg-nocturn-border/60"
          >
            Vezi rânduiala completă a zilei
          </button>
        </div>
      )}
    </div>
  );
}
