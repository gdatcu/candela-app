import { useState } from 'react';
import { ArrowLeft, Gift, Plus, Trash2 } from 'lucide-react';
import {
  getDaysUntilMonthDay,
  POPULAR_ONOMASTICI,
} from '../../services/liturgicalTools';
import type { OnomasticaEntry } from '../../types/orthodox';

interface OnomasticiManagerProps {
  entries: OnomasticaEntry[];
  onChangeEntries: (next: OnomasticaEntry[]) => void;
  onBack: () => void;
}

export function OnomasticiManager({
  entries,
  onChangeEntries,
  onBack,
}: OnomasticiManagerProps) {
  const [personName, setPersonName] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState(POPULAR_ONOMASTICI[0].id);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = personName.trim();
    const preset = POPULAR_ONOMASTICI.find((p) => p.id === selectedPresetId);
    if (!trimmed || !preset) return;

    const created: OnomasticaEntry = {
      id: `ono-${Date.now()}`,
      personName: trimmed,
      saintName: preset.saintName,
      monthDay: preset.monthDay,
    };
    onChangeEntries([...entries, created]);
    setPersonName('');
  };

  const handleRemove = (id: string) => {
    onChangeEntries(entries.filter((e) => e.id !== id));
  };

  const sorted = [...entries].sort(
    (a, b) => getDaysUntilMonthDay(a.monthDay) - getDaysUntilMonthDay(b.monthDay)
  );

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
          {entries.length} salvate
        </span>
      </div>

      <div className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <Gift className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold" />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Onomastici (Zile de Nume)
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
          Adaugă cei dragi și sfântul ocrotitor — în ziua sărbătorii vei vedea un
          memento discret direct pe ecranul Azi.
        </p>

        <form onSubmit={handleAdd} className="mt-4 space-y-2.5">
          <input
            type="text"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Numele persoanei (ex: Mama Elena, Nicu)"
            aria-label="Numele persoanei"
            className="min-h-[46px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          />

          <select
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            aria-label="Alege sfântul ocrotitor"
            className="min-h-[46px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            {POPULAR_ONOMASTICI.map((p) => (
              <option key={p.id} value={p.id}>
                {p.monthDay.split('-').reverse().join('.')} — {p.saintName} ({p.commonNames})
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={!personName.trim()}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-pergament-accent/90 disabled:opacity-50 dark:bg-nocturn-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Adaugă onomastică</span>
          </button>
        </form>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-pergament-border bg-pergament-card p-6 text-center text-sm text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
          Nu ai adăugat încă nicio onomastică. Adaugă familia și prietenii pentru a
          vedea din timp când își serbează ziua de nume.
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((item) => {
            const days = getDaysUntilMonthDay(item.monthDay);
            const badge =
              days === 0
                ? 'Astăzi! La mulți ani!'
                : days === 1
                  ? 'Mâine'
                  : `peste ${days} zile`;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
              >
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                    {item.personName}
                  </p>
                  <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                    {item.saintName} ({item.monthDay.split('-').reverse().join('.')})
                  </p>
                  <span className="mt-1.5 inline-block rounded-full bg-pergament-surface px-2.5 py-0.5 text-xs font-semibold text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                    {badge}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Șterge ${item.personName}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:bg-pergament-surface hover:text-pergament-accent dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
