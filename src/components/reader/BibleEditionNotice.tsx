import { BookMarked, X } from 'lucide-react';

export interface BibleEditionNoticeProps {
  /** How many bookmarks from the 1988 text now point at another verse (at least 1). */
  count: number;
  onOpenBookmarks: () => void;
  onClose: () => void;
}

function countText(count: number): string {
  if (count === 1) return '1 semn de carte salvat înainte poate arăta acum alt verset';
  const lastTwo = count % 100;
  const de = lastTwo === 0 || lastTwo >= 20 ? 'de ' : '';
  return `${count} ${de}semne de carte salvate înainte pot arăta acum alt verset`;
}

/** One-time notice on the Biblie screen for bookmarks saved on the 1988 text (before 2.6.24). */
export function BibleEditionNotice({ count, onOpenBookmarks, onClose }: BibleEditionNoticeProps) {
  return (
    <section
      aria-labelledby="bible-edition-notice-title"
      className="rounded-2xl border border-pergament-gold/50 bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <BookMarked
            className="mt-0.5 h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3
              id="bible-edition-notice-title"
              className="text-sm font-semibold text-pergament-text dark:text-nocturn-text"
            >
              Semne de carte din ediția anterioară
            </h3>
            <p className="mt-1 break-words text-sm text-pergament-text dark:text-nocturn-text">
              Din versiunea 2.6.24, Biblia din Candela este ediția Sfântului Sinod din 1914. În unele
              capitole versetele sunt numerotate altfel, așa că {countText(count)}. Textul salvat a rămas
              neschimbat, iar la fiecare semn vezi unde se află probabil acum versetul.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Închide anunțul despre semnele de carte"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        onClick={onOpenBookmarks}
        className="mt-2 inline-flex min-h-[44px] items-center rounded-xl border border-pergament-border px-3.5 text-sm font-semibold text-pergament-accent hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-gold dark:hover:bg-nocturn-elevated"
      >
        Vezi semnele de carte
      </button>
    </section>
  );
}
