import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderPlus,
  Headphones,
  ListMusic,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  Repeat1,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import audioCatalogData from '../../data/audio-prayers.json';
import {
  deleteAudioTrackFromCache,
  formatAudioTime,
  getAudioTrackBlobUrl,
  listCachedAudioTracks,
  resolveAudioUrl,
  saveAudioTrackToCache,
  saveUrlAudioToCache,
  type CachedAudioTrack,
} from '../../services/offlineAudioStore';
import type { Prayer } from '../../types/orthodox';

const PRAYER_TEXT_LOADERS: Record<string, () => Promise<{ default: Prayer[] }>> = {
  dimineata: () =>
    import('../../data/prayers/dimineata.json') as Promise<{ default: Prayer[] }>,
  seara: () =>
    import('../../data/prayers/seara.json') as Promise<{ default: Prayer[] }>,
  impartasanie: () =>
    import('../../data/prayers/impartasanie.json') as Promise<{ default: Prayer[] }>,
  diverse: () =>
    import('../../data/prayers/diverse.json') as Promise<{ default: Prayer[] }>,
};

interface AudioPrayersViewProps {
  onBack: () => void;
}

type AudioStyleMode = 'citit' | 'cantat';
type AudioCategoryFilter = 'toate' | 'dimineata' | 'seara' | 'impartasanie' | 'diverse';

interface AudioVariant {
  url: string;
  voice: string;
  sizeLabel: string;
}

interface CatalogAudioPrayer {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  citit?: AudioVariant;
  cantat?: AudioVariant;
}

interface ActivePlayback {
  id: string;
  title: string;
  subtitle: string;
  sourceType: 'catalog' | 'library';
  prayerId?: string;
  style?: AudioStyleMode;
}

const AUDIO_CATALOG = audioCatalogData as CatalogAudioPrayer[];

const CATEGORY_FILTERS: { id: AudioCategoryFilter; label: string }[] = [
  { id: 'toate', label: 'Toate' },
  { id: 'dimineata', label: 'Dimineață' },
  { id: 'seara', label: 'Seară' },
  { id: 'impartasanie', label: 'Împărtășanie' },
  { id: 'diverse', label: 'Diverse' },
];

const SLEEP_TIMER_OPTIONS = [0, 10, 20, 30];

const OFFICIAL_AUDIO_LINKS = [
  {
    title: 'Psaltirea Audio — toate cele 20 de Catisme',
    source: 'Doxologia · Mitropolia Moldovei și Bucovinei',
    description:
      'Lectură umană integrală a Psaltirii pe catisme, în lectura Părintelui Mircea Stoleriu și a Mitropolitului Teofan.',
    url: 'https://doxologia.ro/audio-psaltirea',
  },
  {
    title: 'Rugăciunile Dimineții, de Seară & Acatiste Audio',
    source: 'Resurse-Ortodoxe.ro',
    description:
      'Înregistrări autentice cu voce umană (inclusiv Mănăstirea Radu Vodă din București): rugăciuni zilnice și acatiste.',
    url: 'https://www.resurse-ortodoxe.ro/categoria_rugaciuni-audio/',
  },
  {
    title: 'Acatiste, Paraclise și Canoane Audio',
    source: 'Doxologia · Portal Ortodox',
    description:
      'Colecție de acatiste și canoane citite de preoți și diaconi, disponibile gratuit pentru ascultare.',
    url: 'https://doxologia.ro/audio',
  },
];

const MP3_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

function getCatalogCacheId(prayerId: string, style: AudioStyleMode): string {
  return `candela-${prayerId}-${style}`;
}

export function AudioPrayersView({ onBack }: AudioPrayersViewProps) {
  const [mode, setMode] = useState<'candela' | 'library' | 'official'>('candela');
  const [styleMode, setStyleMode] = useState<AudioStyleMode>('citit');
  const [categoryFilter, setCategoryFilter] = useState<AudioCategoryFilter>('toate');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [repeatOne, setRepeatOne] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState(0);

  const [tracks, setTracks] = useState<CachedAudioTrack[]>([]);
  const [activePlayback, setActivePlayback] = useState<ActivePlayback | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Speed, setMp3Speed] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [readingPrayer, setReadingPrayer] = useState<Prayer | null>(null);
  const [loadingTextId, setLoadingTextId] = useState<string | null>(null);

  const handleToggleReadPrayer = async (prayer: CatalogAudioPrayer) => {
    if (readingPrayer?.id === prayer.id) {
      setReadingPrayer(null);
      return;
    }
    const loader = PRAYER_TEXT_LOADERS[prayer.category];
    if (!loader) return;
    setLoadingTextId(prayer.id);
    try {
      const mod = await loader();
      const found = mod.default.find((p) => p.id === prayer.id) ?? null;
      setReadingPrayer(found);
    } catch {
      setAudioError('Textul rugăciunii nu a putut fi încărcat.');
    } finally {
      setLoadingTextId(null);
    }
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onEndedHandlerRef = useRef<() => void>(() => {});

  useEffect(() => {
    void listCachedAudioTracks().then(setTracks);
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev <= 1) {
          if (audioRef.current) {
            audioRef.current.pause();
          }
          setMp3Playing(false);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepSecondsLeft]);

  const cachedIds = new Set(tracks.map((t) => t.id));

  const filteredCatalog = AUDIO_CATALOG.filter(
    (item) =>
      Boolean(item[styleMode]) &&
      (categoryFilter === 'toate' || item.category === categoryFilter)
  );

  const ensureAudioElement = (): HTMLAudioElement => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('timeupdate', () => {
        setMp3Time(audioRef.current?.currentTime ?? 0);
      });
      audioRef.current.addEventListener('loadedmetadata', () => {
        setMp3Duration(audioRef.current?.duration ?? 0);
      });
      audioRef.current.addEventListener('ended', () => {
        onEndedHandlerRef.current();
      });
      audioRef.current.addEventListener('error', () => {
        setMp3Playing(false);
        setAudioError(
          'Nu s-a putut reda fișierul audio. Verifică conexiunea sau salvează-l offline.'
        );
      });
    }
    return audioRef.current;
  };

  const startPlayback = async (
    playback: ActivePlayback,
    srcUrl: string,
    isBlobUrl: boolean
  ) => {
    setAudioError(null);
    const audio = ensureAudioElement();

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    if (isBlobUrl) {
      blobUrlRef.current = srcUrl;
    }

    audio.src = srcUrl;
    audio.playbackRate = mp3Speed;
    setActivePlayback(playback);
    setMp3Time(0);
    setMp3Duration(0);

    try {
      await audio.play();
      setMp3Playing(true);
    } catch {
      setMp3Playing(false);
      setAudioError('Redarea nu a putut porni. Încearcă din nou.');
    }

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: playback.title,
        artist: playback.subtitle,
        album: 'Candela Audio',
      });
    }
  };

  const toggleCurrentPlayback = async () => {
    if (!audioRef.current) return;
    if (mp3Playing) {
      audioRef.current.pause();
      setMp3Playing(false);
    } else {
      try {
        await audioRef.current.play();
        setMp3Playing(true);
      } catch {
        setMp3Playing(false);
      }
    }
  };

  const handlePlayCatalogPrayer = async (
    prayer: CatalogAudioPrayer,
    style: AudioStyleMode
  ) => {
    const variant = prayer[style];
    if (!variant) return;

    const playbackId = getCatalogCacheId(prayer.id, style);
    if (activePlayback?.id === playbackId && audioRef.current) {
      await toggleCurrentPlayback();
      return;
    }

    const styleLabel = style === 'citit' ? 'Citit' : 'Cântat';
    const playback: ActivePlayback = {
      id: playbackId,
      title: `${prayer.title} (${styleLabel})`,
      subtitle: variant.voice,
      sourceType: 'catalog',
      prayerId: prayer.id,
      style,
    };

    if (cachedIds.has(playbackId)) {
      const blobUrl = await getAudioTrackBlobUrl(playbackId);
      if (blobUrl) {
        await startPlayback(playback, blobUrl, true);
        return;
      }
    }

    await startPlayback(playback, resolveAudioUrl(variant.url), false);
  };

  const handleStepCatalogTrack = (delta: -1 | 1) => {
    if (filteredCatalog.length === 0) return;
    const currentIndex = filteredCatalog.findIndex(
      (item) => item.id === activePlayback?.prayerId
    );
    const nextIndex =
      currentIndex === -1
        ? 0
        : (currentIndex + delta + filteredCatalog.length) % filteredCatalog.length;
    const nextPrayer = filteredCatalog[nextIndex];
    if (nextPrayer && nextPrayer[styleMode]) {
      void handlePlayCatalogPrayer(nextPrayer, styleMode);
    }
  };

  const handleSelectSleepTimer = (minutes: number) => {
    setSleepMinutes(minutes);
    setSleepSecondsLeft(minutes * 60);
  };

  // Keep ended callback fresh with current playlist/repeat state
  onEndedHandlerRef.current = () => {
    if (repeatOne && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current
        .play()
        .then(() => setMp3Playing(true))
        .catch(() => setMp3Playing(false));
      return;
    }

    if (
      autoAdvance &&
      activePlayback?.sourceType === 'catalog' &&
      filteredCatalog.length > 1
    ) {
      const currentIndex = filteredCatalog.findIndex(
        (item) => item.id === activePlayback.prayerId
      );
      if (currentIndex !== -1 && currentIndex < filteredCatalog.length - 1) {
        const nextPrayer = filteredCatalog[currentIndex + 1];
        if (nextPrayer && nextPrayer[styleMode]) {
          void handlePlayCatalogPrayer(nextPrayer, styleMode);
          return;
        }
      }
    }

    setMp3Playing(false);
  };

  const handleDownloadCatalogPrayer = async (
    prayer: CatalogAudioPrayer,
    style: AudioStyleMode
  ) => {
    const variant = prayer[style];
    if (!variant) return;

    const cacheId = getCatalogCacheId(prayer.id, style);
    if (cachedIds.has(cacheId) || downloadingId === cacheId) return;

    const styleLabel = style === 'citit' ? 'Citit' : 'Cântat';
    setDownloadingId(cacheId);
    setAudioError(null);
    try {
      const saved = await saveUrlAudioToCache(
        cacheId,
        `${prayer.title} (${styleLabel})`,
        resolveAudioUrl(variant.url)
      );
      setTracks((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
    } catch {
      setAudioError('Descărcarea offline a eșuat. Verifică conexiunea la internet.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleImportAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await saveAudioTrackToCache(file);
    setTracks((prev) => [saved, ...prev]);
    e.target.value = '';
  };

  const handlePlayCachedTrack = async (track: CachedAudioTrack) => {
    if (activePlayback?.id === track.id && audioRef.current) {
      await toggleCurrentPlayback();
      return;
    }

    const url = await getAudioTrackBlobUrl(track.id);
    if (!url) return;
    await startPlayback(
      {
        id: track.id,
        title: track.title,
        subtitle: 'Biblioteca Audio Offline',
        sourceType: 'library',
      },
      url,
      true
    );
  };

  const handleSeekMp3 = (deltaSeconds: number) => {
    if (!audioRef.current) return;
    const next = Math.max(
      0,
      Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + deltaSeconds)
    );
    audioRef.current.currentTime = next;
    setMp3Time(next);
  };

  const handleChangeMp3Speed = (speed: number) => {
    setMp3Speed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  const handleDeleteTrack = async (id: string) => {
    if (activePlayback?.id === id && audioRef.current) {
      audioRef.current.pause();
      setActivePlayback(null);
      setMp3Playing(false);
    }
    await deleteAudioTrackFromCache(id);
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

  // Register MediaSession lock-screen controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !activePlayback) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => {
        if (audioRef.current) {
          void audioRef.current.play().then(() => setMp3Playing(true)).catch(() => {});
        }
      });
      ms.setActionHandler('pause', () => {
        audioRef.current?.pause();
        setMp3Playing(false);
      });
      ms.setActionHandler('seekbackward', () => handleSeekMp3(-15));
      ms.setActionHandler('seekforward', () => handleSeekMp3(30));
      ms.setActionHandler(
        'previoustrack',
        activePlayback.sourceType === 'catalog' && filteredCatalog.length > 1
          ? () => handleStepCatalogTrack(-1)
          : null
      );
      ms.setActionHandler(
        'nexttrack',
        activePlayback.sourceType === 'catalog' && filteredCatalog.length > 1
          ? () => handleStepCatalogTrack(1)
          : null
      );
    } catch {
      // Some WebViews ignore unsupported MediaSession action handlers
    }
  });

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border bg-pergament-card px-3.5 text-sm font-medium text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Înapoi</span>
      </button>

      {/* Header */}
      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <Headphones className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-pergament-text dark:text-nocturn-text">
              Rugăciuni & Psaltire Audio
            </h2>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              Rugăciuni citite și cântate psaltic, cu salvare offline la un singur tap.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Mod audio"
          className="mt-4 grid grid-cols-3 rounded-xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-elevated"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'candela'}
            onClick={() => setMode('candela')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'candela'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Candela Audio
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'library'}
            onClick={() => setMode('library')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'library'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Offline ({tracks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'official'}
            onClick={() => setMode('official')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'official'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Arhive Oficiale
          </button>
        </div>
      </section>

      {audioError && (
        <p
          role="alert"
          className="rounded-xl border border-pergament-accent/40 bg-pergament-accent/10 px-4 py-3 text-xs font-medium text-pergament-accent dark:border-nocturn-accent/50 dark:bg-nocturn-accent/15 dark:text-nocturn-text"
        >
          {audioError}
        </p>
      )}

      {/* Active Player (shared across Candela Audio & Offline Library) */}
      {activePlayback && (
        <section
          aria-label="Player audio activ"
          className="rounded-2xl border border-pergament-gold/50 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                {activePlayback.title}
              </p>
              <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                {activePlayback.subtitle}
              </p>
            </div>
            {sleepSecondsLeft > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-pergament-surface px-2.5 py-1 text-[11px] font-semibold text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                {formatAudioTime(sleepSecondsLeft)}
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center gap-2 text-xs text-pergament-muted dark:text-nocturn-muted">
            <span>{formatAudioTime(mp3Time)}</span>
            <input
              type="range"
              min={0}
              max={mp3Duration || 1}
              value={mp3Time}
              onChange={(e) => {
                const t = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = t;
                setMp3Time(t);
              }}
              aria-label="Progres audio"
              className="h-2 flex-1 accent-pergament-accent dark:accent-nocturn-gold"
            />
            <span>{formatAudioTime(mp3Duration)}</span>
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            {activePlayback.sourceType === 'catalog' && filteredCatalog.length > 1 && (
              <button
                type="button"
                onClick={() => handleStepCatalogTrack(-1)}
                aria-label="Rugăciunea anterioară"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSeekMp3(-15)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>-15s</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleCurrentPlayback()}
              aria-label={mp3Playing ? 'Pauză' : 'Redă'}
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-pergament-accent text-white dark:bg-nocturn-accent"
            >
              {mp3Playing ? (
                <Pause className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSeekMp3(30)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
            >
              <span>+30s</span>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
            {activePlayback.sourceType === 'catalog' && filteredCatalog.length > 1 && (
              <button
                type="button"
                onClick={() => handleStepCatalogTrack(1)}
                aria-label="Rugăciunea următoare"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {MP3_SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => handleChangeMp3Speed(sp)}
                className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                  mp3Speed === sp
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
              onClick={() => setRepeatOne((prev) => !prev)}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                repeatOne
                  ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
              }`}
            >
              <Repeat1 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Repetă</span>
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 border-t border-pergament-border/60 pt-2.5 dark:border-nocturn-border/60">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-pergament-muted dark:text-nocturn-muted">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              Oprire automată:
            </span>
            {SLEEP_TIMER_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                aria-pressed={sleepMinutes === mins}
                onClick={() => handleSelectSleepTimer(mins)}
                className={`min-h-[32px] rounded-lg border px-2 text-[11px] font-semibold ${
                  sleepMinutes === mins
                    ? 'border-pergament-accent bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                    : 'border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted'
                }`}
              >
                {mins === 0 ? 'Oprit' : `${mins}m`}
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'candela' && (
        <div className="space-y-3">
          {/* Style toggle: Citit / Cântat */}
          <div
            role="group"
            aria-label="Stil redare audio"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              aria-pressed={styleMode === 'citit'}
              onClick={() => setStyleMode('citit')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-semibold transition-colors ${
                styleMode === 'citit'
                  ? 'border-pergament-accent bg-pergament-accent text-white shadow-sm dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Citit</span>
            </button>
            <button
              type="button"
              aria-pressed={styleMode === 'cantat'}
              onClick={() => setStyleMode('cantat')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-semibold transition-colors ${
                styleMode === 'cantat'
                  ? 'border-pergament-accent bg-pergament-accent text-white shadow-sm dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              <Music className="h-4 w-4" aria-hidden="true" />
              <span>Cântat</span>
            </button>
          </div>

          {/* Category filter pills & auto-advance toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Categorii audio"
              className="flex flex-wrap gap-1.5"
            >
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={categoryFilter === cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold transition-colors ${
                    categoryFilter === cat.id
                      ? 'border-pergament-accent bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                      : 'border-pergament-border bg-pergament-card text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={autoAdvance}
              onClick={() => setAutoAdvance((prev) => !prev)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                autoAdvance
                  ? 'border-pergament-gold bg-pergament-surface text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-elevated dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-card text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted'
              }`}
            >
              <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Redare continuă</span>
            </button>
          </div>

          {/* Catalog items */}
          <div className="space-y-2.5">
            {filteredCatalog.length === 0 ? (
              <p className="rounded-2xl border border-pergament-border bg-pergament-card p-5 text-center text-xs text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
                Nu există încă înregistrări în această categorie. Alege „Toate” sau adaugă fișiere MP3 în fila Offline.
              </p>
            ) : (
              filteredCatalog.map((prayer) => {
                const variant = prayer[styleMode];
                if (!variant) return null;
                const playbackId = getCatalogCacheId(prayer.id, styleMode);
                const isPlayingThis = activePlayback?.id === playbackId && mp3Playing;
                const isCached = cachedIds.has(playbackId);
                const isDownloading = downloadingId === playbackId;

                const isReadingThis = readingPrayer?.id === prayer.id;
                const isLoadingText = loadingTextId === prayer.id;

                return (
                  <div
                    key={playbackId}
                    className="rounded-2xl border border-pergament-border bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handlePlayCatalogPrayer(prayer, styleMode)}
                        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                          {isPlayingThis ? (
                            <Pause className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            <Play className="h-5 w-5" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                            {prayer.title}
                          </p>
                          <p className="truncate text-xs text-pergament-muted dark:text-nocturn-muted">
                            {variant.voice} · {variant.sizeLabel}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={isLoadingText}
                        onClick={() => void handleToggleReadPrayer(prayer)}
                        aria-expanded={isReadingThis}
                        aria-label={
                          isReadingThis
                            ? `Ascunde textul pentru ${prayer.title}`
                            : `Citește textul pentru ${prayer.title}`
                        }
                        title="Citește textul rugăciunii"
                        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                          isReadingThis
                            ? 'border-pergament-accent bg-pergament-accent/15 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                            : 'border-pergament-border text-pergament-text hover:border-pergament-gold dark:border-nocturn-border dark:text-nocturn-text'
                        }`}
                      >
                        {isLoadingText ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      {isCached ? (
                        <span
                          title="Salvat offline pe dispozitiv"
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-pergament-surface px-2.5 text-xs font-semibold text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Offline</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={() => void handleDownloadCatalogPrayer(prayer, styleMode)}
                          aria-label={`Salvează offline ${prayer.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-pergament-border px-2.5 text-xs font-semibold text-pergament-text transition-colors hover:border-pergament-gold disabled:opacity-60 dark:border-nocturn-border dark:text-nocturn-text"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Download className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>

                    {isReadingThis && readingPrayer && (
                      <div className="mt-3 max-h-[55vh] overflow-y-auto rounded-xl border border-pergament-border/80 bg-pergament-surface/60 p-4 text-sm leading-relaxed text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated/60 dark:text-nocturn-text">
                        <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-pergament-border/60 pb-2 dark:border-nocturn-border/60">
                          <span className="font-display text-sm font-semibold text-pergament-accent dark:text-nocturn-gold">
                            Textul rugăciunii
                          </span>
                          <button
                            type="button"
                            onClick={() => setReadingPrayer(null)}
                            aria-label="Închide textul rugăciunii"
                            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-pergament-muted hover:bg-pergament-card dark:text-nocturn-muted dark:hover:bg-nocturn-card"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="space-y-3 font-serif">
                          {readingPrayer.sections.map((sec, idx) => (
                            <div key={`${readingPrayer.id}-sec-${idx}`} className="space-y-1.5">
                              {sec.heading && (
                                <h4 className="font-display text-sm font-semibold text-pergament-accent dark:text-nocturn-gold">
                                  {sec.heading}
                                </h4>
                              )}
                              {sec.rubric && (
                                <p className="text-xs italic text-pergament-accent/85 dark:text-nocturn-accent">
                                  {sec.rubric}
                                </p>
                              )}
                              {sec.paragraphs.map((para, pIdx) => (
                                <p key={`${readingPrayer.id}-sec-${idx}-p-${pIdx}`}>
                                  {para}
                                </p>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {mode === 'library' && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={(e) => void handleImportAudioFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-pergament-gold bg-pergament-card px-4 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-surface dark:border-nocturn-gold/60 dark:bg-nocturn-card dark:text-nocturn-gold"
          >
            <FolderPlus className="h-5 w-5" aria-hidden="true" />
            <span>Importă fișier audio offline (MP3 / M4A / OGG)</span>
          </button>

          {tracks.length === 0 ? (
            <p className="rounded-2xl border border-pergament-border bg-pergament-card p-5 text-center text-xs text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
              Nu ai salvat încă fișiere audio offline. Poți salva rugăciuni din fila Candela Audio sau importa propriile fișiere MP3 pentru ascultare fără internet.
            </p>
          ) : (
            <div className="space-y-2">
              {tracks.map((track) => (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
                >
                  <button
                    type="button"
                    onClick={() => void handlePlayCachedTrack(track)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                      {activePlayback?.id === track.id && mp3Playing ? (
                        <Pause className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-pergament-text dark:text-nocturn-text">
                        {track.title}
                      </p>
                      <p className="text-[11px] text-pergament-muted dark:text-nocturn-muted">
                        {(track.sizeBytes / (1024 * 1024)).toFixed(1)} MB · Salvat offline
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTrack(track.id)}
                    aria-label={`Șterge ${track.title}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-pergament-muted hover:text-pergament-accent dark:text-nocturn-muted"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'official' && (
        <div className="space-y-3">
          {OFFICIAL_AUDIO_LINKS.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-pergament-accent dark:text-nocturn-gold">
                    {item.source}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
                    {item.description}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
