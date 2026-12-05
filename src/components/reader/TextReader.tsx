import { ArrowLeft, Heart, Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../services/localStore';
import type { PrayerSection, UserPreferences } from '../../types/orthodox';

interface TextReaderProps {
  title: string;
  subtitle?: string;
  sections?: PrayerSection[];
  children?: ReactNode;
  preferences: UserPreferences;
  onBack: () => void;
  onChangeFontSize: (delta: number) => void;
  onToggleReadingFont: () => void;
  onToggleTheme: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  footer?: ReactNode;
}

export function TextReader({
  title,
  subtitle,
  sections,
  children,
  preferences,
  onBack,
  onChangeFontSize,
  onToggleReadingFont,
  onToggleTheme,
  isFavorite,
  onToggleFavorite,
  footer,
}: TextReaderProps) {
  const isDark = preferences.theme === 'nocturn';
  const fontClass =
    preferences.readingFont === 'serif' ? 'font-serif' : 'font-sans';

  return (
    <div className="space-y-4">
      {/* Sticky Minimal Reader Toolbar */}
      <div className="sticky top-[68px] z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card/95 p-1.5 shadow-sm backdrop-blur-sm dark:border-nocturn-border dark:bg-nocturn-card/95">
        <button
          type="button"
          onClick={onBack}
          aria-label="Înapoi la listă"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeFontSize(-2)}
            disabled={preferences.fontSize <= MIN_FONT_SIZE}
            aria-label="Micșorează textul"
            title="Micșorează textul"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface disabled:opacity-35 dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            A-
          </button>

          <span
            aria-label={`Dimensiune font ${preferences.fontSize} pixeli`}
            className="min-w-[30px] text-center text-xs font-medium text-pergament-muted dark:text-nocturn-muted"
          >
            {preferences.fontSize}
          </span>

          <button
            type="button"
            onClick={() => onChangeFontSize(2)}
            disabled={preferences.fontSize >= MAX_FONT_SIZE}
            aria-label="Mărește textul"
            title="Mărește textul"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-base font-semibold text-pergament-text transition-colors hover:bg-pergament-surface disabled:opacity-35 dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            A+
          </button>

          <button
            type="button"
            onClick={onToggleReadingFont}
            aria-label={
              preferences.readingFont === 'serif'
                ? 'Schimbă la font fără serife (Inter)'
                : 'Schimbă la font cu serife (Lora)'
            }
            title="Serif / Sans"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border/80 px-2.5 text-xs font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            {preferences.readingFont === 'serif' ? 'Serif' : 'Sans'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Tema Pergament' : 'Tema Nocturn'}
            title={isDark ? 'Tema Pergament' : 'Tema Nocturn'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-nocturn-gold" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-pergament-accent" aria-hidden="true" />
            )}
          </button>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={
                isFavorite ? 'Elimină de la favorite' : 'Adaugă la favorite'
              }
              aria-pressed={isFavorite}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors hover:bg-pergament-surface dark:hover:bg-nocturn-elevated"
            >
              <Heart
                className={`h-5 w-5 ${
                  isFavorite
                    ? 'fill-pergament-accent text-pergament-accent dark:fill-nocturn-accent dark:text-nocturn-accent'
                    : 'text-pergament-muted dark:text-nocturn-muted'
                }`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* Reading Surface */}
      <article className="rounded-2xl border border-pergament-border bg-pergament-card px-5 py-6 shadow-sm sm:px-8 sm:py-8 dark:border-nocturn-border dark:bg-nocturn-card">
        <header className="mb-6 border-b border-pergament-border/80 pb-5 text-center dark:border-nocturn-border/80">
          <div
            className="mb-2 font-serif text-base text-pergament-accent dark:text-nocturn-accent"
            aria-hidden="true"
          >
            ✝
          </div>
          <h2 className="font-display text-2xl font-semibold leading-snug text-pergament-accent dark:text-nocturn-gold">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-2 text-sm text-pergament-muted dark:text-nocturn-muted">
              {subtitle}
            </p>
          )}
        </header>

        <div
          className={`${fontClass} space-y-6 text-pergament-text dark:text-nocturn-text`}
          style={{
            fontSize: `${preferences.fontSize}px`,
            lineHeight: preferences.lineHeight,
          }}
        >
          {sections &&
            sections.map((section, idx) => (
              <section key={idx} className="space-y-3">
                {section.heading && (
                  <h3 className="font-display text-[1.05em] font-semibold text-pergament-accent dark:text-nocturn-accent">
                    {section.heading}
                  </h3>
                )}
                {section.rubric && (
                  <p className="text-[0.82em] italic leading-relaxed text-pergament-accent/90 dark:text-nocturn-accent/90">
                    {section.rubric}
                  </p>
                )}
                {section.paragraphs.map((paragraph, pIdx) => (
                  <p key={pIdx} className="text-pretty">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}

          {children}
        </div>

        {footer && (
          <div className="mt-8 border-t border-pergament-border/80 pt-5 dark:border-nocturn-border/80">
            {footer}
          </div>
        )}
      </article>
    </div>
  );
}
