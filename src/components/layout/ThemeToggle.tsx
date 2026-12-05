import { Moon, Sun } from 'lucide-react';
import type { AppTheme } from '../../types/orthodox';

interface ThemeToggleProps {
  theme: AppTheme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'nocturn';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Comută la tema Pergament (luminos)' : 'Comută la tema Nocturn (întunecat)'}
      title={isDark ? 'Tema Pergament' : 'Tema Nocturn'}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-pergament-border bg-pergament-surface/80 px-3 text-sm font-medium text-pergament-text transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text dark:hover:bg-nocturn-border/60"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-nocturn-gold" aria-hidden="true" />
          <span className="hidden sm:inline">Pergament</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-pergament-accent" aria-hidden="true" />
          <span className="hidden sm:inline">Nocturn</span>
        </>
      )}
    </button>
  );
}
