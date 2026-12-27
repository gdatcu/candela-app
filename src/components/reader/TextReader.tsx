import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ChevronsDown,
  Eye,
  Headphones,
  Heart,
  Moon,
  Square,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../services/localStore';
import {
  isSpeechSynthesisSupported,
  isWakeLockSupported,
  requestScreenWakeLock,
  speakRomanianText,
  stopSpeaking,
  type WakeLockController,
} from '../../services/readerFeatures';
import type { PrayerSection, UserPreferences } from '../../types/orthodox';
import {
  hasAudioForPrayer,
  InlinePrayerAudioBar,
} from './InlinePrayerAudioBar';

interface TextReaderProps {
  title: string;
  subtitle?: string;
  sections?: PrayerSection[];
  children?: ReactNode;
  headerExtra?: ReactNode;
  hideTtsButton?: boolean;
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
  headerExtra,
  hideTtsButton = false,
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

  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockController | null>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const speakableText = useMemo(() => {
    if (!sections || sections.length === 0) return '';
    return [
      title,
      ...sections.flatMap((s) => [s.heading ?? '', ...s.paragraphs]),
    ]
      .filter(Boolean)
      .join('. ');
  }, [title, sections]);

  // Clean up Wake Lock & TTS on unmount or title change
  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    setAutoScrolling(false);
    return () => {
      stopSpeaking();
      void wakeLockRef.current?.release();
      wakeLockRef.current = null;
    };
  }, [title]);

  // Gentle Auto-Scroll loop (~28px/sec)
  useEffect(() => {
    if (!autoScrolling) return;
    const intervalId = window.setInterval(() => {
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atBottom) {
        setAutoScrolling(false);
        return;
      }
      window.scrollBy({ top: 1, behavior: 'auto' });
    }, 36);
    return () => window.clearInterval(intervalId);
  }, [autoScrolling]);

  const handleToggleWakeLock = async () => {
    if (wakeLockActive) {
      await wakeLockRef.current?.release();
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }
    const ctrl = await requestScreenWakeLock();
    if (ctrl) {
      wakeLockRef.current = ctrl;
      setWakeLockActive(true);
    }
  };

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const started = speakRomanianText(
      speakableText,
      () => setSpeaking(false),
      () => setSpeaking(false)
    );
    if (started) setSpeaking(true);
  };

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

        <div className="flex flex-wrap items-center gap-1">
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
            className="min-w-[44px] text-center text-xs font-medium text-pergament-muted dark:text-nocturn-muted"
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
            onClick={() => setAutoScrolling((prev) => !prev)}
            aria-label={autoScrolling ? 'Oprește derularea automată' : 'Pornește derularea automată'}
            aria-pressed={autoScrolling}
            title="Derulare automată text"
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              autoScrolling
                ? 'border-pergament-accent/40 bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold/40 dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                : 'border-pergament-border/80 text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
            }`}
          >
            {autoScrolling ? (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <ChevronsDown className="h-4 w-4" aria-hidden="true" />
                <span>Auto</span>
              </>
            )}
          </button>

          {isWakeLockSupported() && (
            <button
              type="button"
              onClick={() => void handleToggleWakeLock()}
              aria-label={wakeLockActive ? 'Dezactivează ecran aprins' : 'Menține ecranul aprins'}
              aria-pressed={wakeLockActive}
              title="Menține ecranul aprins"
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
                wakeLockActive
                  ? 'bg-pergament-accent/15 text-pergament-accent dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                  : 'text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
              }`}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {!hideTtsButton && isSpeechSynthesisSupported() && speakableText && (
            <button
              type="button"
              onClick={handleToggleSpeak}
              aria-label={speaking ? 'Oprește citirea vocală' : 'Ascultă rugăciunea (voce offline)'}
              aria-pressed={speaking}
              title="Citire vocală offline"
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
                speaking
                  ? 'bg-pergament-accent/15 text-pergament-accent dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                  : 'text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
              }`}
            >
              {speaking ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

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
          {headerExtra}

          {sections &&
            sections.filter((s) => Boolean(s.heading)).length >= 5 && (
              <details className="mt-4 rounded-xl border border-pergament-border bg-pergament-surface/65 p-3 text-left dark:border-nocturn-border dark:bg-nocturn-elevated/70">
                <summary className="min-h-[44px] cursor-pointer select-none py-3 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
                  Cuprins rânduială ({sections.filter((s) => Boolean(s.heading)).length} pași)
                </summary>
                <ol className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {sections.map((sec, idx) =>
                    sec.heading ? (
                      <li key={`toc-${idx}`}>
                        <a
                          href={`#reader-sec-${idx}`}
                          className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-pergament-text transition-colors hover:bg-pergament-card hover:text-pergament-accent dark:text-nocturn-text dark:hover:bg-nocturn-card dark:hover:text-nocturn-gold"
                        >
                          <span className="min-w-0 break-words">{sec.heading}</span>
                          {sec.audioPrayerId && hasAudioForPrayer(sec.audioPrayerId) && (
                            <Headphones
                              className="h-3.5 w-3.5 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                              aria-label="Are audio"
                            />
                          )}
                        </a>
                      </li>
                    ) : null
                  )}
                </ol>
              </details>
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
              <section key={idx} id={`reader-sec-${idx}`} className="scroll-mt-24 space-y-3">
                {section.heading && (
                  <h3 className="font-display text-[1.05em] font-semibold text-pergament-accent dark:text-nocturn-accent">
                    {section.heading}
                  </h3>
                )}
                {section.audioPrayerId && hasAudioForPrayer(section.audioPrayerId) && (
                  <InlinePrayerAudioBar prayerId={section.audioPrayerId} compact />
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
