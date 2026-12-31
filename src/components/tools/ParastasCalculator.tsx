import { useState } from 'react';
import { ArrowLeft, CalendarClock, Check, Copy, Plus, Trash2 } from 'lucide-react';
import { calculateParastasDates } from '../../services/liturgicalTools';
import { loadParastasEntries, saveParastasEntries } from '../../services/localStore';
import type { ParastasEntry } from '../../types/orthodox';

interface ParastasCalculatorProps {
  onBack: () => void;
}

export function ParastasCalculator({ onBack }: ParastasCalculatorProps) {
  const [entries, setEntries] = useState<ParastasEntry[]>(loadParastasEntries);
  const [personName, setPersonName] = useState('');
  const [passingDate, setPassingDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => loadParastasEntries()[0]?.id ?? null
  );
  const [copied, setCopied] = useState(false);

  const selectedEntry = entries.find((e) => e.id === selectedId) ?? entries[0] ?? null;
  const milestones = selectedEntry
    ? calculateParastasDates(selectedEntry.passingDate)
    : calculateParastasDates(passingDate);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = personName.trim();
    if (!trimmed || !passingDate) return;
    const created: ParastasEntry = {
      id: `par-${Date.now()}`,
      personName: trimmed,
      passingDate,
    };
    const next = [created, ...entries];
    setEntries(next);
    saveParastasEntries(next);
    setSelectedId(created.id);
    setPersonName('');
  };

  const handleRemove = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    saveParastasEntries(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
  };

  const handleCopySchedule = async () => {
    const title = selectedEntry
      ? `Pomeniri (Parastase) — ${selectedEntry.personName}`
      : `Pomeniri (Parastase) — data trecerii: ${passingDate}`;
    const lines = [
      title,
      '',
      ...milestones.map((m) => `• ${m.label}: ${m.formattedDate}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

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
        <button
          type="button"
          onClick={() => void handleCopySchedule()}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-pergament-accent hover:bg-pergament-surface dark:text-nocturn-gold dark:hover:bg-nocturn-elevated"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copied ? 'Copiat' : 'Copiază lista'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold" />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Calculator Parastas & Pomeniri
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
          Calculează soroacele ortodoxe (3, 9, 40 zile, 3/6/9 luni, 1 an și 7 ani).
          Datele rămân salvate strict pe dispozitivul tău.
        </p>

        <form onSubmit={handleAdd} className="mt-4 space-y-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Numele celui adormit (ex: Ion)"
              aria-label="Numele celui adormit"
              className="min-h-[46px] rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
            />
            <input
              type="date"
              value={passingDate}
              onChange={(e) => setPassingDate(e.target.value)}
              aria-label="Data trecerii la Domnul"
              className="min-h-[46px] rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
            />
          </div>
          <button
            type="submit"
            disabled={!personName.trim()}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-pergament-accent/90 disabled:opacity-50 dark:bg-nocturn-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Salvează persoana</span>
          </button>
        </form>

        {entries.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {entries.map((entry) => {
              const active = selectedEntry?.id === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`inline-flex items-center gap-1 rounded-full border pl-3 pr-0 text-xs font-semibold ${
                    active
                      ? 'border-pergament-accent bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                      : 'border-pergament-border bg-pergament-surface text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className="min-h-[44px] min-w-[44px] py-1"
                  >
                    {entry.personName}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(entry.id)}
                    aria-label={`Șterge ${entry.personName}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-pergament-border/50 dark:hover:bg-nocturn-border"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {milestones.map((m) => {
          const badge =
            m.daysFromToday === 0
              ? 'Astăzi'
              : m.daysFromToday > 0
                ? `peste ${m.daysFromToday} ${m.daysFromToday === 1 ? 'zi' : 'zile'}`
                : `acum ${Math.abs(m.daysFromToday)} zile`;
          return (
            <div
              key={m.id}
              className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                  {m.label}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    m.daysFromToday >= 0
                      ? 'bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold'
                      : 'bg-pergament-surface/60 text-pergament-muted dark:bg-nocturn-elevated/60 dark:text-nocturn-muted'
                  }`}
                >
                  {badge}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-pergament-text/90 dark:text-nocturn-text/90">
                {m.formattedDate}
              </p>
              <p className="mt-1 text-xs text-pergament-muted dark:text-nocturn-muted">
                {m.note}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
