import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ChevronsDown,
  Eye,
  Headphones,
  Heart,
  Moon,
  SlidersHorizontal,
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

interface OptionRowProps {
  icon: ReactNode;
  label: string;
  state?: string;
  pressed?: boolean;
  onClick: () => void;
}

// One full-width row in the Opțiuni panel: icon, plain-language label, and the
// current state in words (Pornită / Oprită), so nothing relies on an icon alone.
function OptionRow({ icon, label, state, pressed, onClick }: OptionRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-base font-medium transition-colors ${
        pressed
          ? 'bg-pergament-accent/10 text-pergament-accent dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
          : 'text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
      }`}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {state && (
        <span
          className={`shrink-0 text-sm font-semibold ${
            pressed ? '' : 'text-pergament-muted dark:text-nocturn-muted'
          }`}
          aria-hidden="true"
        >
          {state}
        </span>
      )}
    </button>
  );
}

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
  const [optionsOpen, setOptionsOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const optionsButtonRef = useRef<HTMLButtonElement | null>(null);
  const isSerif = preferences.readingFont === 'serif';

  const speakableText = useMemo(() => {
    if (!sections || sections.length === 0) return '';
    return [
      title,
      ...sections.flatMap((s) => [s.heading ?? '', ...s.paragraphs]),
    ]
      .filter(Boolean)
      .join('. ');
  }, [title, sections]);

  const showTts =
    !hideTtsButton && isSpeechSynthesisSupported() && Boolean(speakableText);

  // Clean up Wake Lock & TTS on unmount or title change
  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    setAutoScrolling(false);
    setOptionsOpen(false);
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

  // Close the Opțiuni panel on Escape (focus back to its button) or a tap outside the toolbar
  useEffect(() => {
    if (!optionsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOptionsOpen(false);
        optionsButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(event.target as Node)) {
        setOptionsOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [optionsOpen]);

  const handleToggleAutoScroll = () => {
    if (autoScrolling) {
      setAutoScrolling(false);
      return;
    }
    setAutoScrolling(true);
    // Close the panel so the text is visible while it scrolls
    setOptionsOpen(false);
  };

  const handleChooseFont = (font: 'serif' | 'sans') => {
    if (preferences.readingFont !== font) onToggleReadingFont();
  };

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
    if (started) {
      setSpeaking(true);
      setOptionsOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sticky reader toolbar: one row (Înapoi, A−, A+, Opțiuni); everything else in the Opțiuni panel */}
      <div
        ref={toolbarRef}
        className="sticky top-[68px] z-20 rounded-2xl border border-pergament-border bg-pergament-card/95 p-1.5 shadow-sm backdrop-blur-sm dark:border-nocturn-border dark:bg-nocturn-card/95"
      >
        <div
          role="group"
          aria-label="Unelte de citire"
          className="flex flex-wrap items-center justify-between gap-1"
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Înapoi la listă"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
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
              A−
            </button>

            <button
              type="button"
              onClick={() => onChangeFontSize(2)}
              disabled={preferences.fontSize >= MAX_FONT_SIZE}
              aria-label="Mărește textul"
              title="Mărește textul"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-lg font-semibold text-pergament-text transition-colors hover:bg-pergament-surface disabled:opacity-35 dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
            >
              A+
            </button>

            <button
              ref={optionsButtonRef}
              type="button"
              onClick={() => setOptionsOpen((prev) => !prev)}
              aria-expanded={optionsOpen}
              aria-controls="reader-options"
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                optionsOpen
                  ? 'border-pergament-accent/40 bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold/40 dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                  : 'border-pergament-border/80 text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Opțiuni</span>
            </button>
          </div>
        </div>

        {/* While auto-scroll or the voice runs, a visible stop button stays on screen */}
        {(autoScrolling || speaking) && (
          <div className="mt-1.5 flex flex-wrap gap-1.5 border-t border-pergament-border/70 pt-1.5 dark:border-nocturn-border/70">
            {autoScrolling && (
              <button
                type="button"
                onClick={() => setAutoScrolling(false)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-pergament-accent/15 px-3 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-accent/25 dark:bg-nocturn-gold/20 dark:text-nocturn-gold dark:hover:bg-nocturn-gold/30"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>Oprește derularea automată</span>
              </button>
            )}
            {speaking && (
              <button
                type="button"
                onClick={handleToggleSpeak}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-pergament-accent/15 px-3 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-accent/25 dark:bg-nocturn-gold/20 dark:text-nocturn-gold dark:hover:bg-nocturn-gold/30"
              >
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span>Oprește citirea vocală</span>
              </button>
            )}
          </div>
        )}

        {optionsOpen && (
          <div
            id="reader-options"
            role="region"
            aria-label="Opțiuni de citire"
            className="absolute right-0 top-full mt-2 max-h-[calc(100dvh-220px)] w-80 max-w-[calc(100vw-2rem)] space-y-1 overflow-y-auto rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-lg dark:border-nocturn-border dark:bg-nocturn-card"
          >
            <p className="px-3 pt-1 text-sm text-pergament-muted dark:text-nocturn-muted">
              Mărime text: {preferences.fontSize} px
            </p>

            <div className="px-1 pb-1">
              <p
                id="reader-font-label"
                className="px-2 pb-1 pt-1 text-base font-medium text-pergament-text dark:text-nocturn-text"
              >
                Font: {isSerif ? 'Serif' : 'Sans'}
              </p>
              <div role="group" aria-labelledby="reader-font-label" className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => handleChooseFont('serif')}
                  aria-pressed={isSerif}
                  className={`min-h-[44px] rounded-xl border font-serif text-base transition-colors ${
                    isSerif
                      ? 'border-pergament-accent/50 bg-pergament-accent/15 font-semibold text-pergament-accent dark:border-nocturn-gold/50 dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                      : 'border-pergament-border/80 text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
                  }`}
                >
                  Serif
                </button>
                <button
                  type="button"
                  onClick={() => handleChooseFont('sans')}
                  aria-pressed={!isSerif}
                  className={`min-h-[44px] rounded-xl border font-sans text-base transition-colors ${
                    !isSerif
                      ? 'border-pergament-accent/50 bg-pergament-accent/15 font-semibold text-pergament-accent dark:border-nocturn-gold/50 dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                      : 'border-pergament-border/80 text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
                  }`}
                >
                  Sans
                </button>
              </div>
            </div>

            <OptionRow
              icon={<ChevronsDown className="h-5 w-5" />}
              label="Derulare automată"
              state={autoScrolling ? 'Pornită' : 'Oprită'}
              pressed={autoScrolling}
              onClick={handleToggleAutoScroll}
            />

            {isWakeLockSupported() && (
              <OptionRow
                icon={<Eye className="h-5 w-5" />}
                label="Ecran mereu aprins"
                state={wakeLockActive ? 'Pornit' : 'Oprit'}
                pressed={wakeLockActive}
                onClick={() => void handleToggleWakeLock()}
              />
            )}

            {showTts && (
              <OptionRow
                icon={speaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                label="Citire cu voce (offline)"
                state={speaking ? 'Pornită' : 'Oprită'}
                pressed={speaking}
                onClick={handleToggleSpeak}
              />
            )}

            <OptionRow
              icon={
                isDark ? (
                  <Sun className="h-5 w-5 text-nocturn-gold" />
                ) : (
                  <Moon className="h-5 w-5 text-pergament-accent" />
                )
              }
              label="Temă întunecată (Nocturn)"
              state={isDark ? 'Pornită' : 'Oprită'}
              pressed={isDark}
              onClick={onToggleTheme}
            />

            {onToggleFavorite && (
              <OptionRow
                icon={
                  <Heart
                    className={`h-5 w-5 ${
                      isFavorite
                        ? 'fill-pergament-accent text-pergament-accent dark:fill-nocturn-accent dark:text-nocturn-accent'
                        : 'text-pergament-muted dark:text-nocturn-muted'
                    }`}
                  />
                }
                label={isFavorite ? 'Elimină de la favorite' : 'Adaugă la favorite'}
                onClick={onToggleFavorite}
              />
            )}
          </div>
        )}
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
              <section key={idx} id={`reader-sec-${idx}`} className="scroll-mt-36 space-y-3">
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
