import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Lock,
  NotebookPen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  exportJournalAsMarkdown,
  JOURNAL_TAGS,
  loadJournalEntries,
  saveJournalEntries,
  type JournalEntry,
  type JournalTag,
} from '../../services/journalStore';
import { matchesRomanianQuery } from '../../services/textSearch';

interface JournalViewProps {
  onBack: () => void;
}

export function JournalView({ onBack }: JournalViewProps) {
  const [entries, setEntries] = useState<JournalEntry[]>(loadJournalEntries);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState<JournalTag>('Recunoștință');
  const [filterTag, setFilterTag] = useState<string>('Toate');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filterTag !== 'Toate' && e.tag !== filterTag) return false;
      if (query.trim()) {
        return matchesRomanianQuery(`${e.title} ${e.content} ${e.tag} ${e.dateLabel}`, query);
      }
      return true;
    });
  }, [entries, filterTag, query]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    const now = new Date();
    const dateLabel = now.toLocaleDateString('ro-RO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const newEntry: JournalEntry = {
      id: `journal-${Date.now()}`,
      createdAt: now.toISOString(),
      dateLabel,
      tag,
      title: title.trim() || tag,
      content: trimmed,
    };

    const next = [newEntry, ...entries];
    setEntries(next);
    saveJournalEntries(next);
    setTitle('');
    setContent('');
  };

  const handleDelete = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    saveJournalEntries(next);
  };

  const handleExport = () => {
    const md = exportJournalAsMarkdown(entries);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candela-jurnal-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border bg-pergament-card px-3.5 text-sm font-medium text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi</span>
        </button>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-card px-3 text-xs font-semibold text-pergament-accent dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-gold"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Exportă .md</span>
          </button>
        )}
      </div>

      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <NotebookPen className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-[9rem] flex-1">
            <h2 className="font-display text-2xl font-semibold text-pergament-text dark:text-nocturn-text">
              Jurnal Duhovnicesc
            </h2>
            <p className="flex items-center gap-1 text-xs text-pergament-muted dark:text-nocturn-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>100% privat, salvat exclusiv pe dispozitivul tău.</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {JOURNAL_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(t)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  tag === t
                    ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                    : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titlu opțional (ex: Gând după Sfânta Liturghie)"
            aria-label="Titlu însemnare"
            className="min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
          />

          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Scrie aici gânduri de recunoștință, rugăciuni personale sau impresii de pelerinaj..."
            aria-label="Text însemnare"
            className="w-full rounded-xl border border-pergament-border bg-pergament-bg p-3.5 text-sm leading-relaxed text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
          />

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-pergament-accent/90 dark:bg-nocturn-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Salvează însemnarea</span>
          </button>
        </form>
      </section>

      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pergament-muted dark:text-nocturn-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Caută în jurnal..."
              aria-label="Caută în jurnal"
              className="min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-card pl-10 pr-3 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['Toate', ...JOURNAL_TAGS].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTag(t)}
                className={`min-h-[44px] rounded-xl border px-2.5 text-xs font-semibold ${
                  filterTag === t
                    ? 'border-pergament-gold bg-pergament-gold/15 text-pergament-text dark:border-nocturn-gold dark:text-nocturn-gold'
                    : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-pergament-surface px-2.5 py-0.5 text-xs font-semibold text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                    {entry.tag}
                  </span>
                  <h3 className="mt-1 font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                    {entry.title}
                  </h3>
                  <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                    {entry.dateLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  aria-label={`Șterge ${entry.title}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:text-pergament-accent dark:text-nocturn-muted"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-line font-serif text-sm leading-relaxed text-pergament-text/90 dark:text-nocturn-text/90">
                {entry.content}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
