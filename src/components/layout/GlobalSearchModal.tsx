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
import bibleIndexRaw from '../../data/bible/index.json';
import calendarFixedRaw from '../../data/calendar-fixed.json';
import orthodoxDictionaryRaw from '../../data/orthodox-dictionary.json';
import prayersIndexRaw from '../../data/prayers-index.json';
import { MONASTERIES } from '../../services/pilgrimageStore';
import { matchesRomanianQuery } from '../../services/textSearch';
import type { BibleBookMeta, FixedCalendarEntry } from '../../types/orthodox';

export type GlobalSearchAction =
  | { type: 'date'; month: number; day: number }
  | { type: 'bible'; bookId: string; chapter: number }
  | { type: 'prayers' }
  | { type: 'more' };

interface GlobalSearchModalProps {
  onClose: () => void;
  onSelect: (action: GlobalSearchAction) => void;
}

interface SearchHit {
  id: string;
  category: 'Calendar' | 'Rugăciuni' | 'Biblie' | 'Dicționar' | 'Mănăstiri';
  title: string;
  subtitle: string;
  action: GlobalSearchAction;
}

const bibleBooks = bibleIndexRaw as BibleBookMeta[];
const fixedCalendar = calendarFixedRaw as Record<string, FixedCalendarEntry>;
const prayersIndex = prayersIndexRaw as {
  prayers: { id: string; title: string; category: string }[];
};
const dictionary = orthodoxDictionaryRaw as { term: string; definition: string }[];

const MONTHS_RO = [
  'ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.',
  'iul.', 'aug.', 'sep.', 'oct.', 'nov.', 'dec.',
];

export function GlobalSearchModal({ onClose, onSelect }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    const hits: SearchHit[] = [];

    for (const [key, entry] of Object.entries(fixedCalendar)) {
      if (hits.length >= 6) break;
      const joined = entry.saints.join(' ');
      if (matchesRomanianQuery(joined, q)) {
        const [mm, dd] = key.split('-').map(Number);
        hits.push({
          id: `cal-${key}`,
          category: 'Calendar',
          title: entry.saints[0],
          subtitle: `${dd} ${MONTHS_RO[mm - 1]}`,
          action: { type: 'date', month: mm - 1, day: dd },
        });
      }
    }

    let prayerCount = 0;
    for (const p of prayersIndex.prayers) {
      if (prayerCount >= 5) break;
      if (matchesRomanianQuery(p.title, q)) {
        prayerCount += 1;
        hits.push({
          id: `prayer-${p.id}`,
          category: 'Rugăciuni',
          title: p.title,
          subtitle: 'Carte de Rugăciuni',
          action: { type: 'prayers' },
        });
      }
    }

    let bibleCount = 0;
    for (const b of bibleBooks) {
      if (bibleCount >= 5) break;
      if (matchesRomanianQuery(`${b.name} ${b.shortName}`, q)) {
        bibleCount += 1;
        hits.push({
          id: `bible-${b.id}`,
          category: 'Biblie',
          title: b.name,
          subtitle: `${b.testament === 'VT' ? 'Vechiul' : 'Noul'} Testament · ${b.chaptersCount} cap.`,
          action: { type: 'bible', bookId: b.id, chapter: 1 },
        });
      }
    }

    let monCount = 0;
    for (const m of MONASTERIES) {
      if (monCount >= 4) break;
      if (matchesRomanianQuery(`${m.name} ${m.county} ${m.patronSaint}`, q)) {
        monCount += 1;
        hits.push({
          id: `mon-${m.id}`,
          category: 'Mănăstiri',
          title: m.name,
          subtitle: `${m.county} · Hram: ${m.patronSaint}`,
          action: { type: 'more' },
        });
      }
    }

    let dictCount = 0;
    for (const d of dictionary) {
      if (dictCount >= 4) break;
      if (matchesRomanianQuery(`${d.term} ${d.definition}`, q)) {
        dictCount += 1;
        hits.push({
          id: `dict-${d.term}`,
          category: 'Dicționar',
          title: d.term,
          subtitle: d.definition.slice(0, 90) + (d.definition.length > 90 ? '…' : ''),
          action: { type: 'more' },
        });
      }
    }

    return hits;
  }, [query]);

  const iconFor = (cat: SearchHit['category']) => {
    switch (cat) {
      case 'Calendar':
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
            className="min-h-[44px] flex-1 bg-transparent text-sm text-pergament-text outline-none dark:text-nocturn-text"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide căutarea"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <p className="py-8 text-center text-xs text-pergament-muted dark:text-nocturn-muted">
              Caută sfinți, rugăciuni, cărți din Biblie, mănăstiri și termeni din dicționar. Scrie cel puțin 2 litere; diacriticele nu sunt obligatorii. De exemplu: „Nicolae”, „Psaltire”, „Putna”, „Tropar”.
            </p>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-xs text-pergament-muted dark:text-nocturn-muted">
              Niciun rezultat pentru „{query}”.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {results.map((hit) => {
                const Icon = iconFor(hit.category);
                return (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(hit.action);
                        onClose();
                      }}
                      className="flex min-h-[56px] w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-pergament-surface dark:hover:bg-nocturn-elevated"
                    >
                      <Icon
                        className="mt-0.5 h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-pergament-text dark:text-nocturn-text">
                            {hit.title}
                          </span>
                          <span className="shrink-0 rounded-full bg-pergament-surface px-2 py-0.5 text-xs font-semibold text-pergament-muted dark:bg-nocturn-bg dark:text-nocturn-muted">
                            {hit.category}
                          </span>
                        </div>
                        <p className="truncate text-xs text-pergament-muted dark:text-nocturn-muted">
                          {hit.subtitle}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
