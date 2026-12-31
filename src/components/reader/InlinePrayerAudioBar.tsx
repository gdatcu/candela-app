import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  ListMusic,
  Mic,
  Music,
  Pause,
  Play,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import audioCatalogData from '../../data/audio-prayers.json';
import {
  claimAudioPlayback,
  isAudioClaimCurrent,
  releaseAudioPlayback,
  type AudioStopHandle,
} from '../../services/audioCoordinator';
import {
  formatAudioTime,
  getAudioTrackBlobUrl,
  resolveAudioUrl,
} from '../../services/offlineAudioStore';
import {
  AudioPlayerControls,
  registerMediaSessionHandlers,
} from '../audio/AudioPlayerControls';
import {
  getCatalogCacheId,
  getVariantParts,
  isMultiPartVariant,
  type AudioStyleMode,
  type CatalogAudioPrayer,
} from '../audio/audioTypes';

const AUDIO_CATALOG = audioCatalogData as CatalogAudioPrayer[];
const AUDIO_BY_ID = new Map<string, CatalogAudioPrayer>(
  AUDIO_CATALOG.map((item) => [item.id, item])
);

export function hasAudioForPrayer(prayerId: string): boolean {
  return AUDIO_BY_ID.has(prayerId);
}

interface InlinePrayerAudioBarProps {
  prayerId: string;
  compact?: boolean;
}

export function InlinePrayerAudioBar({
  prayerId,
  compact = false,
}: InlinePrayerAudioBarProps) {
  const entry = AUDIO_BY_ID.get(prayerId);
  const [styleMode, setStyleMode] = useState<AudioStyleMode>('citit');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [repeatOne, setRepeatOne] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [partIndex, setPartIndex] = useState(0);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState(0);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const onEndedRef = useRef<() => void>(() => {});
  const mountedRef = useRef(true);
  const handleRef = useRef<AudioStopHandle | null>(null);

  if (!handleRef.current) {
    handleRef.current = {
      stop: () => {
        audioRef.current?.pause();
        if (mountedRef.current) {
          setPlaying(false);
        }
      },
    };
  }

  // Stop & reset when switching prayers
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    if (handleRef.current) {
      releaseAudioPlayback(handleRef.current);
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPartIndex(0);
    setSleepMinutes(0);
    setSleepSecondsLeft(0);
    setControlsOpen(false);
    setError(null);
    setActiveKey(null);
    if (entry) {
      setStyleMode(entry.citit ? 'citit' : 'cantat');
    }
  }, [prayerId, entry]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev <= 1) {
          audioRef.current?.pause();
          setPlaying(false);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepSecondsLeft]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      audioRef.current?.pause();
      if (handleRef.current) {
        releaseAudioPlayback(handleRef.current);
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  // Keep ended handler synced with repeatOne and multi-part autoAdvance
  const startVariantRef = useRef<
    (nextStyle: AudioStyleMode, nextPartIndex?: number) => Promise<void>
  >(async () => {});

  onEndedRef.current = () => {
    if (repeatOne && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
      return;
    }
    const activeVariant = entry?.[styleMode];
    if (autoAdvance && activeVariant && isMultiPartVariant(activeVariant)) {
      const parts = getVariantParts(activeVariant);
      if (partIndex < parts.length - 1) {
        void startVariantRef.current(styleMode, partIndex + 1);
        return;
      }
    }
    setPlaying(false);
    if (handleRef.current) {
      releaseAudioPlayback(handleRef.current);
    }
  };

  const handleSeekBy = (deltaSeconds: number) => {
    if (!audioRef.current) return;
    const next = Math.max(
      0,
      Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + deltaSeconds)
    );
    audioRef.current.currentTime = next;
    setCurrentTime(next);
  };

  // Register MediaSession lock-screen controls while active
  useEffect(() => {
    if (!entry || activeKey !== `${entry.id}-${styleMode}`) return;
    const activeVariant = entry[styleMode];
    const multiPart = isMultiPartVariant(activeVariant);
    const parts = activeVariant ? getVariantParts(activeVariant) : [];
    registerMediaSessionHandlers({
      onPlay: () => {
        if (audioRef.current) {
          void audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
        }
      },
      onPause: () => {
        audioRef.current?.pause();
        setPlaying(false);
      },
      onSeekBackward: () => handleSeekBy(-15),
      onSeekForward: () => handleSeekBy(30),
      onPrev:
        multiPart && partIndex > 0
          ? () => void startVariantRef.current(styleMode, partIndex - 1)
          : null,
      onNext:
        multiPart && partIndex < parts.length - 1
          ? () => void startVariantRef.current(styleMode, partIndex + 1)
          : null,
    });
  });

  if (!entry) return null;

  const variant = entry[styleMode] ?? entry.citit ?? entry.cantat;
  if (!variant) return null;

  const multiPart = isMultiPartVariant(variant);
  const parts = getVariantParts(variant);
  const safePartIndex = Math.max(0, Math.min(partIndex, parts.length - 1));
  const activePart = parts[safePartIndex];

  const currentKey = `${entry.id}-${styleMode}`;
  const isCurrentActive = activeKey === currentKey;

  const ensureAudio = (): HTMLAudioElement => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.addEventListener('timeupdate', () => {
        if (mountedRef.current) {
          setCurrentTime(audio.currentTime ?? 0);
        }
      });
      audio.addEventListener('loadedmetadata', () => {
        if (mountedRef.current) {
          setDuration(audio.duration ?? 0);
        }
      });
      audio.addEventListener('play', () => {
        if (mountedRef.current) {
          setPlaying(true);
          setError(null);
        }
      });
      audio.addEventListener('pause', () => {
        if (mountedRef.current) {
          setPlaying(false);
        }
      });
      audio.addEventListener('ended', () => {
        onEndedRef.current();
      });
      audio.addEventListener('error', () => {
        if (mountedRef.current) {
          setPlaying(false);
          setError('Audio indisponibil momentan. Verifică conexiunea și încearcă din nou.');
        }
        if (handleRef.current) {
          releaseAudioPlayback(handleRef.current);
        }
      });
      audioRef.current = audio;
    }
    return audioRef.current;
  };

  const startVariant = async (nextStyle: AudioStyleMode, nextPartIndex = 0) => {
    const targetVariant = entry[nextStyle];
    const handle = handleRef.current;
    if (!targetVariant || !handle) return;

    const targetMultiPart = isMultiPartVariant(targetVariant);
    const targetParts = getVariantParts(targetVariant);
    const clampedIdx = Math.max(0, Math.min(nextPartIndex, targetParts.length - 1));
    const targetPart = targetParts[clampedIdx];

    const token = claimAudioPlayback(handle);
    setError(null);
    const audio = ensureAudio();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    const cacheId = getCatalogCacheId(entry.id, nextStyle, targetPart.id, targetMultiPart);
    const cachedUrl = await getAudioTrackBlobUrl(cacheId);

    // Abort if user switched to another bar/source or unmounted while awaiting cache
    if (!mountedRef.current || !isAudioClaimCurrent(handle, token)) {
      if (cachedUrl) {
        URL.revokeObjectURL(cachedUrl);
      }
      return;
    }

    if (cachedUrl) {
      blobUrlRef.current = cachedUrl;
      audio.src = cachedUrl;
    } else {
      audio.src = resolveAudioUrl(targetPart.url);
    }

    audio.playbackRate = speed;
    setActiveKey(`${entry.id}-${nextStyle}`);
    setPartIndex(clampedIdx);
    setCurrentTime(0);
    setDuration(0);

    try {
      await audio.play();
      if (!mountedRef.current || !isAudioClaimCurrent(handle, token)) {
        audio.pause();
        return;
      }
      setPlaying(true);
    } catch {
      if (mountedRef.current && isAudioClaimCurrent(handle, token)) {
        setPlaying(false);
        setError('Redarea nu a putut porni. Apasă din nou.');
      }
    }

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      const partMeta = targetMultiPart
        ? ` · Partea ${clampedIdx + 1}/${targetParts.length}${targetPart.label ? ` (${targetPart.label})` : ''}`
        : '';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${entry.title} (${nextStyle === 'citit' ? 'Citit' : 'Cântat'})${partMeta}`,
        artist: targetVariant.voice,
        album: 'Candela Audio',
      });
    }
  };
  startVariantRef.current = startVariant;

  const handleTogglePlay = async () => {
    const handle = handleRef.current;
    if (!handle) return;

    if (isCurrentActive && audioRef.current && !error) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
        releaseAudioPlayback(handle);
      } else {
        const token = claimAudioPlayback(handle);
        try {
          await audioRef.current.play();
          if (!mountedRef.current || !isAudioClaimCurrent(handle, token)) {
            audioRef.current.pause();
            return;
          }
          setPlaying(true);
        } catch {
          if (mountedRef.current && isAudioClaimCurrent(handle, token)) {
            setPlaying(false);
            setError('Redarea nu a putut porni. Apasă din nou.');
          }
        }
      }
      return;
    }
    await startVariant(styleMode, safePartIndex);
  };

  const handleSelectStyle = (nextStyle: AudioStyleMode) => {
    setStyleMode(nextStyle);
    setPartIndex(0);
    if (playing && activeKey !== `${entry.id}-${nextStyle}`) {
      void startVariant(nextStyle, 0);
    }
  };

  const handleChangeSpeed = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const handleSelectSleepTimer = (minutes: number) => {
    setSleepMinutes(minutes);
    setSleepSecondsLeft(minutes * 60);
  };

  return (
    <div
      aria-label={`Candela Audio pentru ${entry.title}`}
      className={
        compact
          ? 'rounded-xl border border-pergament-gold/35 bg-pergament-surface/55 p-2 font-sans text-base leading-normal dark:border-nocturn-gold/25 dark:bg-nocturn-elevated/55'
          : 'rounded-2xl border border-pergament-gold/45 bg-pergament-surface/70 p-3 dark:border-nocturn-gold/35 dark:bg-nocturn-elevated/70'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            aria-label={
              playing
                ? `Oprește ${entry.title}`
                : `Ascultă ${entry.title} (${styleMode === 'citit' ? 'Citit' : 'Cântat'})`
            }
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-pergament-accent text-white shadow-sm transition-opacity hover:opacity-90 dark:bg-nocturn-accent"
          >
            {playing ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-pergament-text dark:text-nocturn-text">
              <Headphones
                className="h-3.5 w-3.5 text-pergament-accent dark:text-nocturn-gold"
                aria-hidden="true"
              />
              <span>Candela Audio</span>
              {sleepSecondsLeft > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-pergament-card px-1.5 py-0.5 text-xs font-semibold text-pergament-accent dark:bg-nocturn-card dark:text-nocturn-gold">
                  <Timer className="h-3 w-3" aria-hidden="true" />
                  {formatAudioTime(sleepSecondsLeft)}
                </span>
              )}
            </p>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              {variant.voice} ·{' '}
              {multiPart ? `${parts.length} părți · ` : ''}
              {variant.sizeLabel}
            </p>
            {multiPart && (
              <p className="text-xs font-medium text-pergament-accent dark:text-nocturn-gold">
                Partea {safePartIndex + 1}/{parts.length}
                {activePart.label ? ` · ${activePart.label}` : ''}
              </p>
            )}
          </div>
        </div>

        <div
          role="group"
          aria-label="Stil audio rugăciune"
          className="inline-flex rounded-xl border border-pergament-border bg-pergament-card p-0.5 dark:border-nocturn-border dark:bg-nocturn-card"
        >
          {entry.citit && (
            <button
              type="button"
              aria-pressed={styleMode === 'citit'}
              onClick={() => handleSelectStyle('citit')}
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                styleMode === 'citit'
                  ? 'bg-pergament-accent text-white dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'text-pergament-muted dark:text-nocturn-muted'
              }`}
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Citit</span>
            </button>
          )}
          {entry.cantat && (
            <button
              type="button"
              aria-pressed={styleMode === 'cantat'}
              onClick={() => handleSelectStyle('cantat')}
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                styleMode === 'cantat'
                  ? 'bg-pergament-accent text-white dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'text-pergament-muted dark:text-nocturn-muted'
              }`}
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cântat</span>
            </button>
          )}
        </div>
      </div>

      {isCurrentActive && (
        <div className="mt-2.5 space-y-2">
          {/* The time line wants 10rem and grows; on a narrow phone or with larger text it gets a row of its own and Controale goes under it, on the right.
              The rows are 2.5 (0.625rem) apart, exactly as far as the time line's 44 px box (h-11 with -my-2.5, both in rem)
              reaches past its row, so at every text size the box stops where Controale begins */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 text-xs text-pergament-muted dark:text-nocturn-muted">
            <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
              <span>{formatAudioTime(currentTime)}</span>
              {/* A 44 px tall box for the finger (the track stays thin); -my-2.5 is in rem like h-11, so the row is as at
                  2.6.35 at 100% and no longer grows with larger text (-my-[10px] did) */}
              <input
                type="range"
                min={0}
                max={duration || 1}
                value={currentTime}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = t;
                  setCurrentTime(t);
                }}
                aria-label="Progres audio rugăciune"
                className="-my-2.5 h-11 min-w-0 flex-1 accent-pergament-accent dark:accent-nocturn-gold"
              />
              <span>{formatAudioTime(duration)}</span>
            </div>
            <button
              type="button"
              aria-expanded={controlsOpen}
              onClick={() => setControlsOpen((prev) => !prev)}
              className={`ml-auto inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                controlsOpen || speed !== 1 || repeatOne || sleepMinutes > 0
                  ? 'border-pergament-accent/40 bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-gold/40 dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-card text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              <span>Controale</span>
              {controlsOpen ? (
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>

          {multiPart && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={autoAdvance}
                onClick={() => setAutoAdvance((prev) => !prev)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                  autoAdvance
                    ? 'border-pergament-gold bg-pergament-card text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-card dark:text-nocturn-gold'
                    : 'border-pergament-border bg-pergament-card text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted'
                }`}
              >
                <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Redare continuă</span>
              </button>
              {parts.map((part, idx) => (
                <button
                  key={part.id}
                  type="button"
                  aria-pressed={safePartIndex === idx}
                  onClick={() => void startVariant(styleMode, idx)}
                  className={`min-h-[44px] min-w-[44px] rounded-lg border px-2 text-xs font-medium transition-colors ${
                    safePartIndex === idx
                      ? 'border-pergament-accent bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                      : 'border-pergament-border bg-pergament-card text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}

          {controlsOpen && (
            <div className="rounded-xl border border-pergament-border/70 bg-pergament-card/70 p-2.5 dark:border-nocturn-border/70 dark:bg-nocturn-card/70">
              <AudioPlayerControls
                compact
                showPrimaryPlay={false}
                showScrubber={false}
                playing={playing}
                currentTime={currentTime}
                duration={duration}
                speed={speed}
                repeatOne={repeatOne}
                sleepMinutes={sleepMinutes}
                onTogglePlay={() => void handleTogglePlay()}
                onSeekTo={(t) => {
                  if (audioRef.current) audioRef.current.currentTime = t;
                  setCurrentTime(t);
                }}
                onSeekBy={handleSeekBy}
                onChangeSpeed={handleChangeSpeed}
                onToggleRepeatOne={() => setRepeatOne((prev) => !prev)}
                onSelectSleepTimer={handleSelectSleepTimer}
                onPrev={
                  multiPart && safePartIndex > 0
                    ? () => void startVariant(styleMode, safePartIndex - 1)
                    : undefined
                }
                onNext={
                  multiPart && safePartIndex < parts.length - 1
                    ? () => void startVariant(styleMode, safePartIndex + 1)
                    : undefined
                }
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs font-medium text-pergament-accent dark:text-nocturn-accent">
          {error}
        </p>
      )}
    </div>
  );
}
