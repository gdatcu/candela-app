import { useMemo, useState } from 'react';
import { ArrowLeft, BookA } from 'lucide-react';
import dictionaryRaw from '../../data/orthodox-dictionary.json';
import { matchesRomanianQuery } from '../../services/textSearch';
import { SearchBar } from '../reader/SearchBar';

interface DictionaryEntry {
  term: string;
  definition: string;
}

const DICTIONARY = dictionaryRaw as DictionaryEntry[];

interface OrthodoxDictionaryViewProps {
  onBack: () => void;
}

export function OrthodoxDictionaryView({ onBack }: OrthodoxDictionaryViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return DICTIONARY;
    return DICTIONARY.filter((item) =>
      matchesRomanianQuery(`${item.term} ${item.definition}`, query)
    );
  }, [query]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi</span>
        </button>
        <span className="pr-3 text-xs font-semibold text-pergament-muted dark:text-nocturn-muted">
          {filtered.length} termeni
        </span>
      </div>

      <div className="flex items-center gap-2.5 px-1">
        <BookA className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold" />
        <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
          Dicționar Ortodox
        </h2>
      </div>

      <SearchBar
        value={query}
        onChange={setQuery}
        placeholder="Caută un termen"
        ariaLabel="Caută în dicționarul ortodox"
        hint="De exemplu: catisma, tropar, heruvic, Harți."
      />

      <div className="space-y-2.5">
        {filtered.map((item) => (
          <article
            key={item.term}
            className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
          >
            <h3 className="font-display text-base font-semibold text-pergament-accent dark:text-nocturn-gold">
              {item.term}
            </h3>
            <p className="mt-1.5 font-serif text-sm leading-relaxed text-pergament-text/90 dark:text-nocturn-text/90">
              {item.definition}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
