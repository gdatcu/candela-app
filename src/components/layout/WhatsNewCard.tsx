import { Sparkles, X } from 'lucide-react';

export interface WhatsNewCardProps {
  version: string;
  note: string;
  onClose: () => void;
}

/** One-time card after a silent web update: the new version's Romanian note and a close button. */
export function WhatsNewCard({ version, note, onClose }: WhatsNewCardProps) {
  return (
    <div
      role="status"
      aria-labelledby="whats-new-title"
      className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-pergament-gold/50 bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Sparkles
          className="mt-0.5 h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p
            id="whats-new-title"
            className="text-sm font-semibold text-pergament-text dark:text-nocturn-text"
          >
            Ce este nou în versiunea {version}
          </p>
          <p className="mt-1 break-words text-sm text-pergament-text dark:text-nocturn-text">
            {note}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Închide anunțul Ce este nou"
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
