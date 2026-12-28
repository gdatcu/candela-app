import { useId } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  // Examples go here, below the box: a long placeholder is cut off on a phone.
  hint?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  ariaLabel,
  hint,
}: SearchBarProps) {
  const hintId = useId();
  return (
    <div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pergament-muted dark:text-nocturn-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-describedby={hint ? hintId : undefined}
          className="min-h-[48px] w-full rounded-2xl border border-pergament-border bg-pergament-card pl-10 pr-10 text-base text-pergament-text placeholder:text-pergament-muted/80 focus:border-pergament-gold focus:outline-none focus:ring-2 focus:ring-pergament-gold/25 dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:placeholder:text-nocturn-muted/80 dark:focus:border-nocturn-gold dark:focus:ring-nocturn-gold/25"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Șterge căutarea"
            className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface hover:text-pergament-text dark:text-nocturn-muted dark:hover:bg-nocturn-elevated dark:hover:text-nocturn-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 px-1 text-xs text-pergament-muted dark:text-nocturn-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
