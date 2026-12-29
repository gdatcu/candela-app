import { useState } from 'react';
import { ArrowLeft, CalendarHeart, CheckCircle2, XCircle } from 'lucide-react';
import {
  getWeddingProhibitionPeriods,
  isWeddingAllowed,
} from '../../services/liturgicalTools';

interface WeddingCalendarViewProps {
  onBack: () => void;
}

export function WeddingCalendarView({ onBack }: WeddingCalendarViewProps) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [checkDate, setCheckDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const periods = getWeddingProhibitionPeriods(year);
  const checkResult = isWeddingAllowed(checkDate);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi</span>
        </button>
        <div className="flex items-center gap-1.5 pr-2">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            className="min-h-[44px] rounded-lg border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
          >
            {year - 1}
          </button>
          <span className="px-2 font-display text-sm font-semibold text-pergament-accent dark:text-nocturn-gold">
            {year}
          </span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            className="min-h-[44px] rounded-lg border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
          >
            {year + 1}
          </button>
        </div>
      </div>

      {/* Quick Date Checker */}
      <div className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <CalendarHeart className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold" />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Zile în care nu se fac nunți
          </h2>
        </div>

        <label className="block text-xs font-medium text-pergament-muted dark:text-nocturn-muted">
          Verifică rapid o dată anume:
          <input
            type="date"
            value={checkDate}
            onChange={(e) => setCheckDate(e.target.value)}
            className="mt-1.5 block min-h-[46px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          />
        </label>

        <div
          className={`flex items-start gap-2.5 rounded-xl p-3.5 text-xs font-medium ${
            checkResult.allowed
              ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'bg-pergament-accent/10 text-pergament-accent dark:bg-nocturn-accent/15 dark:text-nocturn-accent'
          }`}
        >
          {checkResult.allowed ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{checkResult.reason}</span>
        </div>
      </div>

      {/* Annual Prohibited Periods */}
      <div className="space-y-2.5">
        <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
          Perioade oprite în {year}
        </h3>
        {periods.map((p) => (
          <div
            key={`${year}-${p.startIso}`}
            className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
          >
            <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
              {p.label}
            </p>
            <p className="mt-1 text-xs font-semibold text-pergament-accent dark:text-nocturn-gold">
              {p.formattedRange}
            </p>
          </div>
        ))}
        <p className="px-1 text-xs text-pergament-muted dark:text-nocturn-muted">
          De asemenea, nu se oficiază cununii religioase în toate zilele de miercuri
          și vineri de peste an, precum și în ajunul și zilele Praznicelor Împărătești.
        </p>
      </div>
    </div>
  );
}
