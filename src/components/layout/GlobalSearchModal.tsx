import { useMemo, useState } from 'react';
import {
  BookA,
  BookOpen,
  Calendar,
  Compass,
  ScrollText,
  Search,
  X,
} from 'lucide-react';
import {
  searchEverything,
  type GlobalSearchAction,
  type GlobalSearchCategory,
} from '../../services/globalSearch';

export type { GlobalSearchAction } from '../../services/globalSearch';

interface GlobalSearchModalProps {
  onClose: () => void;
  onSelect: (action: GlobalSearchAction) => void;
}

const GROUP_IDS: Record<GlobalSearchCategory, string> = {
  Sfinți: 'global-search-sfinti',
  Rugăciuni: 'global-search-rugaciuni',
  Biblie: 'global-search-biblie',
  Mănăstiri: 'global-search-manastiri',
  Dicționar: 'global-search-dictionar',
};

/** Romanian puts "de" after 20 and up (and after round hundreds): "3 rezultate", "20 de rezultate". */
function needsDe(n: number): boolean {
  const lastTwo = n % 100;
  return n >= 20 && (lastTwo === 0 || lastTwo >= 20);
}

export function GlobalSearchModal({ onClose, onSelect }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  const groups = useMemo(() => searchEverything(query), [query]);
  const resultCount = groups.reduce((sum, group) => sum + group.hits.length, 0);

  const iconFor = (cat: GlobalSearchCategory) => {
    switch (cat) {
      case 'Sfinți':
        return Calendar;
      case 'Rugăciuni':
        return ScrollText;
      case 'Biblie':
        return BookOpen;
      case 'Mănăstiri':
        return Compass;
      case 'Dicționar':
        return BookA;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Căutare globală în Candela"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-14 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-pergament-border bg-pergament-card shadow-2xl dark:border-nocturn-border dark:bg-nocturn-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-pergament-border px-3.5 py-2.5 dark:border-nocturn-border">
          <Search
            className="h-5 w-5 shrink-0 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută în toată aplicația"
            aria-label="Căutare globală"
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-pergament-text outline-none dark:text-nocturn-text"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide căutarea"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <p className="py-8 text-center text-xs text-pergament-muted dark:text-nocturn-muted">
              Caută sfinți, rugăciuni, cărți din Biblie, mănăstiri și termeni din dicționar. Scrie cel puțin 2 litere; diacriticele nu sunt obligatorii. De exemplu: „Nicolae”, „Psaltire”, „Putna”, „Tropar”.
            </p>
          ) : groups.length === 0 ? (
            <p className="py-8 text-center text-xs text-pergament-muted dark:text-nocturn-muted">
              Niciun rezultat pentru „{query}”.
            </p>
          ) : (
            <div className="space-y-3">
              {groups.map((group) => {
                const Icon = iconFor(group.category);
                const headingId = GROUP_IDS[group.category];
                return (
                  <section key={group.category} aria-labelledby={headingId}>
                    <h2
                      id={headingId}
                      className="flex items-center gap-2 px-3 pb-1 text-xs font-semibold text-pergament-muted dark:text-nocturn-muted"
                    >
                      <Icon
                        className="h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                        aria-hidden="true"
                      />
                      <span>
                        {group.category} ({group.hits.length})
                      </span>
                    </h2>
                    <ul className="space-y-1">
                      {group.hits.map((hit) => (
                        <li key={hit.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(hit.action);
                              onClose();
                            }}
                            className="flex min-h-[56px] w-full flex-col justify-center rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-pergament-surface dark:hover:bg-nocturn-elevated"
                          >
                            <span className="block text-sm font-semibold text-pergament-text dark:text-nocturn-text">
                              {hit.title}
                            </span>
                            <span className="block max-w-full truncate text-xs text-pergament-muted dark:text-nocturn-muted">
                              {hit.subtitle}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {query.trim().length < 2
              ? ''
              : resultCount === 1
                ? 'Un rezultat'
                : `${resultCount}${needsDe(resultCount) ? ' de' : ''} rezultate`}
          </p>
        </div>
      </div>
    </div>
  );
}
