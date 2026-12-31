import {
  Pause,
  Play,
  Repeat1,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Timer,
} from 'lucide-react';
import { formatAudioTime } from '../../services/offlineAudioStore';

export const AUDIO_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;
export const SLEEP_TIMER_OPTIONS = [0, 10, 20, 30] as const;

export interface AudioPlayerControlsProps {
  playing: boolean;
  currentTime: number;
  duration: number;
  speed: number;
  repeatOne: boolean;
  sleepMinutes: number;
  onTogglePlay: () => void;
  onSeekTo: (time: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
  onChangeSpeed: (speed: number) => void;
  onToggleRepeatOne: () => void;
  onSelectSleepTimer: (minutes: number) => void;
  onPrev?: () => void;
  onNext?: () => void;
  compact?: boolean;
  showPrimaryPlay?: boolean;
  showScrubber?: boolean;
  scrubAriaLabel?: string;
}

export function registerMediaSessionHandlers(handlers: {
  onPlay: () => void;
  onPause: () => void;
  onSeekBackward: () => void;
  onSeekForward: () => void;
  onPrev?: (() => void) | null;
  onNext?: (() => void) | null;
}): void {
  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  try {
    ms.setActionHandler('play', handlers.onPlay);
    ms.setActionHandler('pause', handlers.onPause);
    ms.setActionHandler('seekbackward', handlers.onSeekBackward);
    ms.setActionHandler('seekforward', handlers.onSeekForward);
    ms.setActionHandler('previoustrack', handlers.onPrev ?? null);
    ms.setActionHandler('nexttrack', handlers.onNext ?? null);
  } catch {
    // Some WebViews ignore unsupported MediaSession action handlers
  }
}

export function AudioPlayerControls({
  playing,
  currentTime,
  duration,
  speed,
  repeatOne,
  sleepMinutes,
  onTogglePlay,
  onSeekTo,
  onSeekBy,
  onChangeSpeed,
  onToggleRepeatOne,
  onSelectSleepTimer,
  onPrev,
  onNext,
  compact = false,
  showPrimaryPlay = true,
  showScrubber = true,
  scrubAriaLabel = 'Progres audio',
}: AudioPlayerControlsProps) {
  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {/* Scrubber */}
      {showScrubber && (
        <div
          className={`flex items-center gap-2 text-xs text-pergament-muted dark:text-nocturn-muted ${
            compact ? '' : 'mt-2'
          }`}
        >
          <span>{formatAudioTime(currentTime)}</span>
          {/* A 44 px tall box for the finger (the track stays thin). h-11 is 2.75rem, so the margin is in rem too:
              -my-3 keeps the row as tall as its time labels at every text size (20 / 27,5 / 30 px at 100 / 137,5 / 150%),
              so the player keeps its height and the box ends where the buttons below begin. A px margin let the row grow
              with larger text (2.6.35: 42 px instead of 30 at 150%). The compact player (reader audio bar) never shows
              this slider */}
          <input
            type="range"
            min={0}
            max={duration || 1}
            value={currentTime}
            onChange={(e) => onSeekTo(Number(e.target.value))}
            aria-label={scrubAriaLabel}
            className="-my-3 h-11 min-w-0 flex-1 accent-pergament-accent dark:accent-nocturn-gold"
          />
          <span>{formatAudioTime(duration)}</span>
        </div>
      )}

      {/* Transport row: wraps on a narrow phone or with larger text instead of sticking out of the player */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onPrev && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Rugăciunea anterioară"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onSeekBy(-15)}
          aria-label="Înapoi 15 secunde"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>-15s</span>
        </button>
        {showPrimaryPlay && (
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pauză' : 'Redă'}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-pergament-accent text-white dark:bg-nocturn-accent"
          >
            {playing ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => onSeekBy(30)}
          aria-label="Înainte 30 secunde"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
        >
          <span>+30s</span>
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Rugăciunea următoare"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Speed & repeat row (min-w-[44px]: "1x" alone was 35 px wide at 100%) */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {AUDIO_SPEED_OPTIONS.map((sp) => (
          <button
            key={sp}
            type="button"
            aria-pressed={speed === sp}
            onClick={() => onChangeSpeed(sp)}
            className={`min-h-[44px] min-w-[44px] rounded-lg border px-2.5 text-xs font-semibold ${
              speed === sp
                ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
            }`}
          >
            {sp}x
          </button>
        ))}
        <button
          type="button"
          aria-pressed={repeatOne}
          onClick={onToggleRepeatOne}
          className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
            repeatOne
              ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
              : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
          }`}
        >
          <Repeat1 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Repetă</span>
        </button>
      </div>

      {/* Sleep timer row */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-pergament-border/60 pt-2 dark:border-nocturn-border/60">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-pergament-muted dark:text-nocturn-muted">
          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          Oprire automată:
        </span>
        {SLEEP_TIMER_OPTIONS.map((mins) => (
          <button
            key={mins}
            type="button"
            aria-pressed={sleepMinutes === mins}
            onClick={() => onSelectSleepTimer(mins)}
            className={`min-h-[44px] rounded-lg border px-2 text-xs font-semibold ${
              sleepMinutes === mins
                ? 'border-pergament-accent bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
            }`}
          >
            {mins === 0 ? 'Oprit' : `${mins} min`}
          </button>
        ))}
      </div>
    </div>
  );
}
