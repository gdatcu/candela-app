import { useState } from 'react';
import { ArrowLeft, BookOpenCheck, Check, CheckSquare, Square } from 'lucide-react';
import prayersIndexRaw from '../../data/prayers-index.json';
import { loadPravilaState, savePravilaState } from '../../services/localStore';
import type { PrayerIndexItem, PravilaState } from '../../types/orthodox';

interface PravilaViewProps {
  onBack: () => void;
}

const ALL_PRAYERS = (prayersIndexRaw as { prayers: PrayerIndexItem[] }).prayers;

export function PravilaView({ onBack }: PravilaViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [state, setState] = useState<PravilaState>(() => {
    const loaded = loadPravilaState();
    if (loaded.completedDateIso !== todayIso) {
      return { ...loaded, completedDateIso: todayIso, completedIds: [] };
    }
    return loaded;
  });
  const [tab, setTab] = useState<'pravila' | 'planuri'>('pravila');

  const updateState = (next: PravilaState) => {
    setState(next);
    savePravilaState(next);
  };

  const toggleCompletedToday = (id: string) => {
    const exists = state.completedIds.includes(id);
    const completedIds = exists
      ? state.completedIds.filter((x) => x !== id)
      : [...state.completedIds, id];
    updateState({ ...state, completedDateIso: todayIso, completedIds });
  };

  const togglePinned = (id: string) => {
    const exists = state.pinnedPrayerIds.includes(id);
    const pinnedPrayerIds = exists
      ? state.pinnedPrayerIds.filter((x) => x !== id)
      : [...state.pinnedPrayerIds, id];
    updateState({ ...state, pinnedPrayerIds });
  };

  const toggleCatisma = (num: number) => {
    const exists = state.psalterCompletedCatisme.includes(num);
    const psalterCompletedCatisme = exists
      ? state.psalterCompletedCatisme.filter((n) => n !== num)
      : [...state.psalterCompletedCatisme, num].sort((a, b) => a - b);
    updateState({ ...state, psalterCompletedCatisme });
  };

  const toggleNtDay = (day: number) => {
    const exists = state.ntCompletedDays.includes(day);
    const ntCompletedDays = exists
      ? state.ntCompletedDays.filter((n) => n !== day)
      : [...state.ntCompletedDays, day].sort((a, b) => a - b);
    updateState({ ...state, ntCompletedDays });
  };

  const pinnedPrayers = ALL_PRAYERS.filter((p) =>
    state.pinnedPrayerIds.includes(p.id)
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
        <span className="pr-3 text-xs font-semibold text-pergament-accent dark:text-nocturn-gold">
          {state.completedIds.length}/{pinnedPrayers.length} azi
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Pravilă și Planuri"
        className="grid grid-cols-2 rounded-2xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-card"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pravila'}
          onClick={() => setTab('pravila')}
          className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
            tab === 'pravila'
              ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
              : 'text-pergament-muted dark:text-nocturn-muted'
          }`}
        >
          Pravila Zilnică
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'planuri'}
          onClick={() => setTab('planuri')}
          className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
            tab === 'planuri'
              ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
              : 'text-pergament-muted dark:text-nocturn-muted'
          }`}
        >
          Planuri de Lectură
        </button>
      </div>

      {tab === 'pravila' ? (
        <div className="space-y-4">
          <div className="space-y-2.5 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
            <div className="flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold" />
              <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
                Rânduiala mea de astăzi
              </h2>
            </div>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              Bifează liniștit rugăciunile parcurse astăzi (se resetează automat în
              fiecare dimineață).
            </p>

            <div className="space-y-2 pt-1">
              {pinnedPrayers.map((p) => {
                const done = state.completedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleCompletedToday(p.id)}
                    className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-pergament-border bg-pergament-bg/60 px-3.5 py-2.5 text-left transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-elevated/60"
                  >
                    {done ? (
                      <CheckSquare className="h-5 w-5 shrink-0 text-pergament-accent dark:text-nocturn-gold" />
                    ) : (
                      <Square className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        done
                          ? 'text-pergament-muted line-through dark:text-nocturn-muted'
                          : 'text-pergament-text dark:text-nocturn-text'
                      }`}
                    >
                      {p.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <details className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
            <summary className="min-h-[44px] cursor-pointer py-2.5 font-display text-sm font-semibold text-pergament-text dark:text-nocturn-text">
              Personalizează rugăciunile din Pravilă ({state.pinnedPrayerIds.length} alese)
            </summary>
            <div className="mt-3 space-y-1.5">
              {ALL_PRAYERS.slice(0, 16).map((p) => {
                const pinned = state.pinnedPrayerIds.includes(p.id);
                return (
                  <button
                    key={`pin-${p.id}`}
                    type="button"
                    onClick={() => togglePinned(p.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-pergament-surface dark:hover:bg-nocturn-elevated"
                  >
                    <span className="text-pergament-text dark:text-nocturn-text">
                      {p.title}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        pinned
                          ? 'bg-pergament-accent text-white dark:bg-nocturn-accent'
                          : 'bg-pergament-surface text-pergament-muted dark:bg-nocturn-elevated dark:text-nocturn-muted'
                      }`}
                    >
                      {pinned ? 'Inclusă' : 'Adaugă'}
                    </span>
                  </button>
                );
              })}
            </div>
          </details>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Plan 1: Psaltirea in 20 de zile */}
          <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                Psaltirea în 20 de zile (1 Catismă/zi)
              </h2>
              <span className="text-xs font-semibold text-pergament-accent dark:text-nocturn-gold">
                {state.psalterCompletedCatisme.length}/20
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => {
                const done = state.psalterCompletedCatisme.includes(num);
                return (
                  <button
                    key={`cat-${num}`}
                    type="button"
                    onClick={() => toggleCatisma(num)}
                    className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors ${
                      done
                        ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                        : 'border-pergament-border bg-pergament-surface text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5" />}
                    <span>C.{num}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Plan 2: Noul Testament in 90 de zile */}
          <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                Noul Testament în 90 de zile (~3 cap./zi)
              </h2>
              <span className="text-xs font-semibold text-pergament-accent dark:text-nocturn-gold">
                {state.ntCompletedDays.length}/90
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
              {Array.from({ length: 90 }, (_, i) => i + 1).map((day) => {
                const done = state.ntCompletedDays.includes(day);
                return (
                  <button
                    key={`nt-${day}`}
                    type="button"
                    onClick={() => toggleNtDay(day)}
                    className={`flex min-h-[44px] items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                      done
                        ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                        : 'border-pergament-border bg-pergament-surface text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
