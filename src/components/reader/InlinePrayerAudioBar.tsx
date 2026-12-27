import { useEffect, useRef, useState } from 'react';
import { Headphones, Mic, Music, Pause, Play } from 'lucide-react';
import audioCatalogData from '../../data/audio-prayers.json';
import {
  formatAudioTime,
  getAudioTrackBlobUrl,
  resolveAudioUrl,
} from '../../services/offlineAudioStore';

type AudioStyleMode = 'citit' | 'cantat';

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

const AUDIO_CATALOG = audioCatalogData as CatalogAudioPrayer[];
const AUDIO_BY_ID = new Map<string, CatalogAudioPrayer>(
  AUDIO_CATALOG.map((item) => [item.id, item])
);

export function hasAudioForPrayer(prayerId: string): boolean {
  return AUDIO_BY_ID.has(prayerId);
}

interface InlinePrayerAudioBarProps {
  prayerId: string;
}

export function InlinePrayerAudioBar({ prayerId }: InlinePrayerAudioBarProps) {
  const entry = AUDIO_BY_ID.get(prayerId);
  const [styleMode, setStyleMode] = useState<AudioStyleMode>('citit');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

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
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    setActiveKey(null);
    if (entry) {
      setStyleMode(entry.citit ? 'citit' : 'cantat');
    }
  }, [prayerId, entry]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  if (!entry) return null;

  const variant = entry[styleMode] ?? entry.citit ?? entry.cantat;
  if (!variant) return null;

  const currentKey = `${entry.id}-${styleMode}`;

  const ensureAudio = (): HTMLAudioElement => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('timeupdate', () => {
        setCurrentTime(audioRef.current?.currentTime ?? 0);
      });
      audioRef.current.addEventListener('loadedmetadata', () => {
        setDuration(audioRef.current?.duration ?? 0);
      });
      audioRef.current.addEventListener('ended', () => {
        setPlaying(false);
      });
      audioRef.current.addEventListener('error', () => {
        setPlaying(false);
        setError('Audio indisponibil moment. Verifică conexiunea.');
      });
    }
    return audioRef.current;
  };

  const startVariant = async (nextStyle: AudioStyleMode) => {
    const targetVariant = entry[nextStyle];
    if (!targetVariant) return;

    setError(null);
    const audio = ensureAudio();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    const cacheId = `candela-${entry.id}-${nextStyle}`;
    const cachedUrl = await getAudioTrackBlobUrl(cacheId);
    if (cachedUrl) {
      blobUrlRef.current = cachedUrl;
      audio.src = cachedUrl;
    } else {
      audio.src = resolveAudioUrl(targetVariant.url);
    }

    setActiveKey(`${entry.id}-${nextStyle}`);
    setCurrentTime(0);
    setDuration(0);

    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
      setError('Redarea nu a putut porni.');
    }

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${entry.title} (${nextStyle === 'citit' ? 'Citit' : 'Cântat'})`,
        artist: targetVariant.voice,
        album: 'Candela Audio',
      });
    }
  };

  const handleTogglePlay = async () => {
    if (activeKey === currentKey && audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        try {
          await audioRef.current.play();
          setPlaying(true);
        } catch {
          setPlaying(false);
        }
      }
      return;
    }
    await startVariant(styleMode);
  };

  const handleSelectStyle = (nextStyle: AudioStyleMode) => {
    setStyleMode(nextStyle);
    if (playing && activeKey !== `${entry.id}-${nextStyle}`) {
      void startVariant(nextStyle);
    }
  };

  return (
    <div
      aria-label="Candela Audio pentru această rugăciune"
      className="rounded-2xl border border-pergament-gold/45 bg-pergament-surface/70 p-3 dark:border-nocturn-gold/35 dark:bg-nocturn-elevated/70"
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
            <p className="flex items-center gap-1.5 text-xs font-semibold text-pergament-text dark:text-nocturn-text">
              <Headphones className="h-3.5 w-3.5 text-pergament-accent dark:text-nocturn-gold" aria-hidden="true" />
              <span>Candela Audio</span>
            </p>
            <p className="truncate text-[11px] text-pergament-muted dark:text-nocturn-muted">
              {variant.voice} · {variant.sizeLabel}
            </p>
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
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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

      {activeKey === currentKey && (
        <div className="mt-2.5 flex items-center gap-2 text-[11px] text-pergament-muted dark:text-nocturn-muted">
          <span>{formatAudioTime(currentTime)}</span>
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
            className="h-1.5 flex-1 accent-pergament-accent dark:accent-nocturn-gold"
          />
          <span>{formatAudioTime(duration)}</span>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[11px] font-medium text-pergament-accent dark:text-nocturn-accent">
          {error}
        </p>
      )}
    </div>
  );
}
