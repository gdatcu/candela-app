import type { CrossLevel } from '../../types/orthodox';

interface CrossBadgeProps {
  level: CrossLevel;
  compact?: boolean;
}

const CROSS_META: Record<
  Exclude<CrossLevel, 'none'>,
  { label: string; badgeClass: string; symbolClass: string }
> = {
  red: {
    label: 'Cruce Roșie',
    badgeClass:
      'border-pergament-accent/30 bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-accent/40 dark:bg-nocturn-accent/15 dark:text-nocturn-accent',
    symbolClass: 'text-pergament-accent dark:text-nocturn-accent',
  },
  black: {
    label: 'Cruce Neagră',
    badgeClass:
      'border-pergament-text/20 bg-pergament-surface text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text',
    symbolClass: 'text-pergament-text dark:text-nocturn-text',
  },
  blue: {
    label: 'Cruce Albastră',
    badgeClass:
      'border-sky-700/25 bg-sky-700/10 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300',
    symbolClass: 'text-sky-800 dark:text-sky-300',
  },
};

export function CrossBadge({ level, compact = false }: CrossBadgeProps) {
  if (level === 'none') {
    return null;
  }

  const meta = CROSS_META[level];

  if (compact) {
    return (
      <span
        className={`inline-block font-serif text-sm font-bold leading-none ${meta.symbolClass}`}
        aria-label={meta.label}
        title={meta.label}
      >
        ✝
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${meta.badgeClass}`}
    >
      <span className="font-serif text-sm leading-none" aria-hidden="true">
        ✝
      </span>
      <span>{meta.label}</span>
    </span>
  );
}
