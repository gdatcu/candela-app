import { Search, Settings } from 'lucide-react';
import type { AppTab, AppTheme } from '../../types/orthodox';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  activeTab: AppTab;
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenSearch?: () => void;
  onOpenSettings?: () => void;
  /** The logo and the app's name: back to Azi, on today's date. */
  onGoHome: () => void;
}

const TAB_SUBTITLES: Record<AppTab, string> = {
  azi: 'Calendar Ortodox',
  rugaciuni: 'Carte de Rugăciuni',
  biblie: 'Biblie și Psaltire',
  'mai-multe': 'Utile și Setări',
};

export function Header({
  activeTab,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenSettings,
  onGoHome,
}: HeaderProps) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-pergament-border/80 bg-pergament-bg/95 backdrop-blur-sm dark:border-nocturn-border/80 dark:bg-nocturn-bg/95">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <h1 className="min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="-mx-1 flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-xl px-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pergament-gold dark:focus-visible:outline-nocturn-gold"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-pergament-gold/45 bg-pergament-surface dark:border-nocturn-gold/35 dark:bg-nocturn-card">
              <svg
                viewBox="0 0 64 64"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <g
                  className="stroke-pergament-gold dark:stroke-nocturn-gold"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                >
                  <line x1="32" y1="8" x2="32" y2="27" />
                  <line x1="24" y1="15" x2="40" y2="15" />
                </g>
                <path
                  d="M11 26 C18 24 26 25 32 29 L32 50 C26 46 18 45 11 47 Z"
                  className="fill-pergament-bg stroke-pergament-gold dark:fill-nocturn-bg dark:stroke-nocturn-gold"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M53 26 C46 24 38 25 32 29 L32 50 C38 46 46 45 53 47 Z"
                  className="fill-pergament-bg stroke-pergament-gold dark:fill-nocturn-bg dark:stroke-nocturn-gold"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M39 25 L45 24.5 L45 56 L42 52.5 L39 56 Z"
                  className="fill-pergament-accent dark:fill-nocturn-accent"
                />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl font-semibold leading-tight tracking-tight text-pergament-text dark:text-nocturn-text">
                Candela
              </span>
              <span className="block truncate text-xs font-normal text-pergament-muted dark:text-nocturn-muted">
                {TAB_SUBTITLES[activeTab]}
              </span>
              <span className="sr-only">, mergi la ziua de azi</span>
            </span>
          </button>
        </h1>

        <div className="flex shrink-0 items-center gap-1.5">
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
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Setări"
              title="Setări"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-card text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:hover:border-nocturn-gold"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
