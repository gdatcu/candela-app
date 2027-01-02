import { useMemo, useState } from 'react';
import {
  BookOpen,
  BookOpenText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Fish,
  Gift,
  Quote,
  RotateCcw,
  Share2,
  Sparkles,
  Utensils,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { getDailyLectionary } from '../../services/dailyLectionary';
import { lifeButtonLabel } from '../../services/livesLoader';
import { getUpcomingRedCrossFeast } from '../../services/liturgicalTools';
import { shareOrDownloadQuoteCard } from '../../services/shareCard';
import type { CalendarDay, FastingType, OnomasticaEntry } from '../../types/orthodox';
import { CrossBadge } from './CrossBadge';
import { HistoryOfDay } from './HistoryOfDay';

interface TodayCardProps {
  day: CalendarDay;
  onomastici?: OnomasticaEntry[];
  onPrevDay: () => void;
  onNextDay: () => void;
  onResetToday: () => void;
  onOpenBiblePassage?: (bookId: string, chapter: number) => void;
  /** Opens the full life of the day's saint; only passed when that day has one. */
  onOpenLife?: () => void;
}

const FASTING_STYLE: Record<
  FastingType,
  { pillClass: string; icon: 'fast' | 'oil_wine' | 'fish' | 'harti' | 'normal' }
> = {
  fast: {
    pillClass:
      'border-pergament-accent/30 bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-accent/40 dark:bg-nocturn-accent/15 dark:text-nocturn-accent',
    icon: 'fast',
  },
  oil_wine: {
    pillClass:
      'border-amber-700/30 bg-amber-700/10 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200',
    icon: 'oil_wine',
  },
  fish: {
    pillClass:
      'border-teal-700/30 bg-teal-700/10 text-teal-900 dark:border-teal-400/30 dark:bg-teal-400/15 dark:text-teal-200',
    icon: 'fish',
  },
  dairy_eggs: {
    pillClass:
      'border-pergament-gold/40 bg-pergament-gold/15 text-pergament-text dark:border-nocturn-gold/40 dark:bg-nocturn-gold/15 dark:text-nocturn-gold',
    icon: 'oil_wine',
  },
  harti: {
    pillClass:
      'border-emerald-700/30 bg-emerald-700/10 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-200',
    icon: 'harti',
  },
  normal: {
    pillClass:
      'border-pergament-border bg-pergament-surface text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted',
    icon: 'normal',
  },
};

function FastingIcon({ type }: { type: FastingType }) {
  const iconKind = FASTING_STYLE[type].icon;
  switch (iconKind) {
    case 'fast':
      return <UtensilsCrossed className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'oil_wine':
      return <Wine className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'fish':
      return <Fish className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'harti':
      return <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'normal':
    default:
      return <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function TodayCard({
  day,
  onomastici = [],
  onPrevDay,
  onNextDay,
  onResetToday,
  onOpenBiblePassage,
  onOpenLife,
}: TodayCardProps) {
  const [synaxarionOpen, setSynaxarionOpen] = useState(false);

  const isRedCross = day.cross === 'red';
  const fastingStyle = FASTING_STYLE[day.fasting.type];

  const todayOnomastici = useMemo(
    () => onomastici.filter((o) => o.monthDay === day.monthDayKey),
    [onomastici, day.monthDayKey]
  );

  const upcomingFeast = useMemo(
    () => getUpcomingRedCrossFeast(day.date),
    [day.date]
  );

  const lectionary = useMemo(() => getDailyLectionary(day), [day]);

  return (
    <div className="space-y-4">
      {/* Date Navigation Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onPrevDay}
          aria-label="Ziua anterioară"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center">
          <p
            className={`font-display text-lg font-semibold leading-snug ${
              isRedCross || day.dayOfWeek === 0
                ? 'text-pergament-accent dark:text-nocturn-accent'
                : 'text-pergament-text dark:text-nocturn-text'
            }`}
          >
            {/* The year only when browsing another year, so the date fits on one line */}
            {day.date.getFullYear() === new Date().getFullYear()
              ? day.formattedDate.replace(/ \d{4}$/, '')
              : day.formattedDate}
          </p>
          {!day.isToday && (
            <button
              type="button"
              onClick={onResetToday}
              className="mt-1 inline-flex min-h-[44px] items-center gap-1 rounded-full bg-pergament-surface px-3 py-0.5 text-xs font-medium text-pergament-accent transition-colors hover:bg-pergament-border/60 dark:bg-nocturn-elevated dark:text-nocturn-gold dark:hover:bg-nocturn-border/60"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Înapoi la Azi</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onNextDay}
          aria-label="Ziua următoare"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Liturgical Day Card */}
      <article className="overflow-hidden rounded-2xl border border-pergament-border bg-pergament-card shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        {/* Top ornamental accent bar */}
        <div
          className={`h-1 w-full ${
            isRedCross
              ? 'bg-pergament-accent dark:bg-nocturn-accent'
              : 'bg-pergament-gold/70 dark:bg-nocturn-gold/60'
          }`}
        />

        <div className="space-y-5 p-5">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            {day.isToday && (
              <span className="inline-flex items-center rounded-full bg-pergament-gold/20 px-3 py-1 text-xs font-semibold text-pergament-text dark:bg-nocturn-gold/20 dark:text-nocturn-gold">
                Astăzi
              </span>
            )}
            <CrossBadge level={day.cross} />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${fastingStyle.pillClass}`}
            >
              <FastingIcon type={day.fasting.type} />
              <span>{day.fasting.label}</span>
            </span>
          </div>

          {/* Movable feast headline if present */}
          {day.movableTitle && (
            <div className="rounded-xl border border-pergament-gold/30 bg-pergament-surface/70 px-4 py-3 dark:border-nocturn-gold/25 dark:bg-nocturn-elevated/80">
              <p className="font-display text-base font-semibold text-pergament-accent dark:text-nocturn-gold">
                {day.movableTitle}
              </p>
            </div>
          )}

          {/* Saints List */}
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
              Sfinții zilei
            </h2>
            <ul className="space-y-2.5">
              {day.saints.map((saint, index) => (
                <li
                  key={`${day.isoDate}-saint-${index}`}
                  className={`font-serif leading-relaxed ${
                    index === 0
                      ? isRedCross
                        ? 'text-xl font-semibold text-pergament-accent dark:text-nocturn-accent'
                        : 'text-xl font-semibold text-pergament-text dark:text-nocturn-text'
                      : 'text-base text-pergament-text/90 dark:text-nocturn-text/90'
                  }`}
                >
                  {saint}
                </li>
              ))}
            </ul>
            {onOpenLife && (
              <button
                type="button"
                onClick={onOpenLife}
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-gold/50 bg-pergament-surface/70 px-3.5 text-left text-sm font-semibold text-pergament-accent transition-colors hover:border-pergament-gold dark:border-nocturn-gold/40 dark:bg-nocturn-elevated/80 dark:text-nocturn-gold dark:hover:border-nocturn-gold"
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{lifeButtonLabel(day.monthDayKey)}</span>
              </button>
            )}
          </div>

          {/* Fasting detail note */}
          <div className="rounded-xl bg-pergament-surface/65 px-4 py-3 text-sm text-pergament-muted dark:bg-nocturn-elevated/70 dark:text-nocturn-muted">
            <span className="font-medium text-pergament-text dark:text-nocturn-text">
              Rânduiala postului:{' '}
            </span>
            {day.fasting.description}
          </div>

          {/* Expandable Sinaxar */}
          {day.synaxarion && (
            <div className="border-t border-pergament-border/80 pt-4 dark:border-nocturn-border/80">
              <button
                type="button"
                onClick={() => setSynaxarionOpen((prev) => !prev)}
                aria-expanded={synaxarionOpen}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-pergament-surface/70 dark:hover:bg-nocturn-elevated/70"
              >
                <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                  <BookOpenText
                    className="h-4 w-4 text-pergament-accent dark:text-nocturn-gold"
                    aria-hidden="true"
                  />
                  <span>Sinaxar</span>
                </span>
                {synaxarionOpen ? (
                  <ChevronUp className="h-5 w-5 text-pergament-muted dark:text-nocturn-muted" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-pergament-muted dark:text-nocturn-muted" aria-hidden="true" />
                )}
              </button>

              {synaxarionOpen && (
                <p className="mt-2 px-2 pb-1 font-serif text-base leading-relaxed text-pergament-text/90 dark:text-nocturn-text/90">
                  {day.synaxarion}
                </p>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Apostolul și Evanghelia zilei */}
      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
            <BookOpenText className="h-4 w-4" aria-hidden="true" />
            <span>Apostolul & Evanghelia zilei</span>
          </div>
          <span className="text-xs text-pergament-muted dark:text-nocturn-muted">
            {lectionary.occasion}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              onOpenBiblePassage?.(
                lectionary.apostle.bookId,
                lectionary.apostle.chapter
              )
            }
            className="flex min-h-[56px] flex-col items-start justify-center rounded-xl border border-pergament-border bg-pergament-surface/65 px-3.5 py-2.5 text-left transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated/80 dark:hover:border-nocturn-gold"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-pergament-muted dark:text-nocturn-muted">
              Apostol
            </span>
            <span className="mt-0.5 font-serif text-sm font-semibold text-pergament-text dark:text-nocturn-text">
              {lectionary.apostle.reference}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenBiblePassage?.(
                lectionary.gospel.bookId,
                lectionary.gospel.chapter
              )
            }
            className="flex min-h-[56px] flex-col items-start justify-center rounded-xl border border-pergament-border bg-pergament-surface/65 px-3.5 py-2.5 text-left transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated/80 dark:hover:border-nocturn-gold"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-pergament-muted dark:text-nocturn-muted">
              Evanghelie
            </span>
            <span className="mt-0.5 font-serif text-sm font-semibold text-pergament-text dark:text-nocturn-text">
              {lectionary.gospel.reference}
            </span>
          </button>
        </div>
      </section>

      {/* Pe această zi (2.6.49): one event from the history of the Church or of Romania */}
      <HistoryOfDay monthDayKey={day.monthDayKey} />

      {/* Daily Patristic Quote */}
      <aside className="rounded-2xl border border-pergament-gold/35 bg-pergament-surface/60 p-5 dark:border-nocturn-gold/25 dark:bg-nocturn-card">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
            <Quote className="h-4 w-4" aria-hidden="true" />
            <span>Cuvânt de folos</span>
          </div>
          <button
            type="button"
            onClick={() =>
              void shareOrDownloadQuoteCard({
                eyebrow: 'Cuvânt de folos',
                quote: day.patristicQuote.text,
                author: day.patristicQuote.author,
                theme: document.documentElement.classList.contains('dark')
                  ? 'nocturn'
                  : 'pergament',
              })
            }
            aria-label="Distribuie cuvântul de folos ca imagine"
            className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-pergament-border bg-pergament-card px-3 text-xs font-semibold text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Distribuie</span>
          </button>
        </div>
        <blockquote className="font-serif text-base italic leading-relaxed text-pergament-text dark:text-nocturn-text">
          „{day.patristicQuote.text}”
        </blockquote>
        <p className="mt-2.5 text-right text-sm font-medium text-pergament-muted dark:text-nocturn-muted">
          — {day.patristicQuote.author}
        </p>
      </aside>
      {/* Today's Saved Name Days */}
      {todayOnomastici.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-pergament-accent/30 bg-pergament-accent/10 p-4 dark:border-nocturn-gold/35 dark:bg-nocturn-gold/10">
          <Gift
            className="mt-0.5 h-5 w-5 shrink-0 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <div className="text-sm text-pergament-text dark:text-nocturn-text">
            <p className="font-semibold">La mulți ani de onomastică!</p>
            <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
              {todayOnomastici.map((o) => o.personName).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Upcoming Red Cross Feast Strip */}
      {upcomingFeast && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-pergament-border bg-pergament-card px-4 py-3 text-xs shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <div className="min-w-0">
            <span className="font-semibold text-pergament-accent dark:text-nocturn-accent">
              Următoarea cruce roșie:
            </span>{' '}
            <span className="font-medium text-pergament-text dark:text-nocturn-text">
              {upcomingFeast.title}
            </span>
          </div>
          <span className="shrink-0 rounded-full bg-pergament-surface px-2.5 py-0.5 font-semibold text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-gold">
            {upcomingFeast.daysUntil === 1
              ? 'mâine'
              : `peste ${upcomingFeast.daysUntil} zile`}
          </span>
        </div>
      )}
    </div>
  );
}
