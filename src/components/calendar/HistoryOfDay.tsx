import { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink, Landmark } from 'lucide-react';
import { historyKindLabel, loadHistoryEvent } from '../../services/historyLoader';
import type { HistoryEvent } from '../../types/orthodox';

const MONTHS = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];

export function formatHistoryDate(event: Pick<HistoryEvent, 'day' | 'year'>): string {
  const [mm, dd] = event.day.split('-').map(Number);
  return `${dd} ${MONTHS[mm - 1] ?? ''} ${event.year}`;
}

/**
 * „Pe această zi” on Azi (2.6.49): one event of this day and month, from the history of the Romanian Orthodox
 * Church or of Romania, with its sources. Shows nothing while loading, offline before the first visit, or when
 * the day has no event.
 */
export function HistoryOfDay({ monthDayKey }: { monthDayKey: string }) {
  const [event, setEvent] = useState<HistoryEvent | null>(null);

  useEffect(() => {
    let active = true;
    setEvent(null);
    loadHistoryEvent(monthDayKey).then((found) => {
      if (active) setEvent(found);
    });
    return () => {
      active = false;
    };
  }, [monthDayKey]);

  if (!event) return null;
  const titleId = `history-of-day-${event.day}`;

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
          <Landmark className="h-4 w-4" aria-hidden="true" />
          <span>Pe această zi</span>
        </h2>
        <span className="text-xs text-pergament-muted dark:text-nocturn-muted">{historyKindLabel(event.kind)}</span>
      </div>
      <h3
        id={titleId}
        className="font-display text-lg font-semibold leading-snug text-pergament-text dark:text-nocturn-text"
      >
        {event.title}
      </h3>
      <p className="mt-0.5 text-sm text-pergament-muted dark:text-nocturn-muted">
        {formatHistoryDate(event)}
        {event.oldStyle ? ' (după calendarul de atunci)' : ''}
      </p>
      <div className="mt-3 space-y-2 font-serif text-base leading-relaxed text-pergament-text/90 dark:text-nocturn-text/90">
        {event.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <details className="group mt-3 text-sm text-pergament-muted dark:text-nocturn-muted">
        {/* A flex summary hides the browser's disclosure triangle: the chevron shows it opens (PR #52 review) */}
        <summary className="flex min-h-[44px] cursor-pointer select-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
          <span>Surse ({event.sources.length})</span>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <ul className="space-y-0.5">
          {event.sources.map((source) => (
            <li key={source.id}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 py-1 text-pergament-text underline decoration-pergament-muted/60 underline-offset-2 hover:text-pergament-accent dark:text-nocturn-text dark:decoration-nocturn-muted/60 dark:hover:text-nocturn-gold"
              >
                <span className="min-w-0 break-words">{source.title}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
