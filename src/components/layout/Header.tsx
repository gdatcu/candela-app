import { Flame, Search } from 'lucide-react';
import type { AppTab, AppTheme } from '../../types/orthodox';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  activeTab: AppTab;
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenSearch?: () => void;
}

const TAB_SUBTITLES: Record<AppTab, string> = {
  azi: 'Calendar Ortodox',
  rugaciuni: 'Carte de Rugăciuni',
  biblie: 'Sfânta Scriptură',
  'mai-multe': 'Utile și Setări',
};

export function Header({
  activeTab,
  theme,
  onToggleTheme,
  onOpenSearch,
}: HeaderProps) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-pergament-border/80 bg-pergament-bg/95 backdrop-blur-sm dark:border-nocturn-border/80 dark:bg-nocturn-bg/95">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-pergament-gold/40 bg-pergament-surface text-pergament-accent dark:border-nocturn-gold/30 dark:bg-nocturn-card dark:text-nocturn-gold">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold leading-tight tracking-tight text-pergament-text dark:text-nocturn-text">
              Candela
            </h1>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              {TAB_SUBTITLES[activeTab]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Căutare globală"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-card text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:hover:border-nocturn-gold"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
