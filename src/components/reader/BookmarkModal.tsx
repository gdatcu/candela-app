import { useState } from 'react';
import { Bookmark, X } from 'lucide-react';

interface BookmarkModalProps {
  reference: string;
  verseText: string;
  initialNote?: string;
  onSave: (note: string) => void;
  onClose: () => void;
}

export function BookmarkModal({
  reference,
  verseText,
  initialNote = '',
  onSave,
  onClose,
}: BookmarkModalProps) {
  const [note, setNote] = useState(initialNote);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-xl dark:border-nocturn-border dark:bg-nocturn-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark
              className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold"
              aria-hidden="true"
            />
            <h3
              id="bookmark-modal-title"
              className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text"
            >
              Notiță personală — {reference}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface hover:text-pergament-text dark:text-nocturn-muted dark:hover:bg-nocturn-elevated dark:hover:text-nocturn-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <blockquote className="mt-3 rounded-xl border-l-2 border-pergament-gold bg-pergament-surface/70 px-3.5 py-2.5 font-serif text-sm italic leading-relaxed text-pergament-text/90 dark:border-nocturn-gold dark:bg-nocturn-elevated/80 dark:text-nocturn-text/90">
          „{verseText}”
        </blockquote>

        <label
          htmlFor="verse-note-textarea"
          className="mt-4 block text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted"
        >
          Notița ta (salvată strict pe acest dispozitiv)
        </label>
        <textarea
          id="verse-note-textarea"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Scrie un gând, o rugăciune sau o legătură cu alt pasaj..."
          className="mt-1.5 w-full rounded-xl border border-pergament-border bg-pergament-bg p-3 text-base text-pergament-text placeholder:text-pergament-muted/70 focus:border-pergament-gold focus:outline-none focus:ring-2 focus:ring-pergament-gold/25 dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text dark:placeholder:text-nocturn-muted/70 dark:focus:border-nocturn-gold"
        />

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={() => onSave(note.trim())}
            className="min-h-[44px] rounded-xl bg-pergament-accent px-5 text-sm font-semibold text-white transition-colors hover:opacity-95 dark:bg-nocturn-gold dark:text-nocturn-bg"
          >
            Salvează
          </button>
        </div>
      </div>
    </div>
  );
}
