import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderPlus,
  Headphones,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import audioCatalogData from '../../data/audio-prayers.json';
import {
  deleteAudioTrackFromCache,
  formatAudioTime,
  getAudioTrackBlobUrl,
  listCachedAudioTracks,
  saveAudioTrackToCache,
  saveUrlAudioToCache,
  type CachedAudioTrack,
} from '../../services/offlineAudioStore';

interface AudioPrayersViewProps {
  onBack: () => void;
}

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

interface ActivePlayback {
  id: string;
  title: string;
  subtitle: string;
}

const AUDIO_CATALOG = audioCatalogData as CatalogAudioPrayer[];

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
  return `pravila-${prayerId}-${style}`;
}

export function AudioPrayersView({ onBack }: AudioPrayersViewProps) {
  const [mode, setMode] = useState<'pravila' | 'library' | 'official'>('pravila');
  const [styleMode, setStyleMode] = useState<AudioStyleMode>('citit');

  const [tracks, setTracks] = useState<CachedAudioTrack[]>([]);
  const [activePlayback, setActivePlayback] = useState<ActivePlayback | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Speed, setMp3Speed] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const cachedIds = new Set(tracks.map((t) => t.id));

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
        setMp3Playing(false);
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
    id: string,
    title: string,
    subtitle: string,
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
    setActivePlayback({ id, title, subtitle });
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
        title,
        artist: subtitle,
        album: 'Pravila',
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
    const displayTitle = `${prayer.title} (${styleLabel})`;

    if (cachedIds.has(playbackId)) {
      const blobUrl = await getAudioTrackBlobUrl(playbackId);
      if (blobUrl) {
        await startPlayback(playbackId, displayTitle, variant.voice, blobUrl, true);
        return;
      }
    }

    await startPlayback(playbackId, displayTitle, variant.voice, variant.url, false);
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
        variant.url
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
    await startPlayback(track.id, track.title, 'Biblioteca Audio Offline', url, true);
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

  const filteredCatalog = AUDIO_CATALOG.filter((item) => Boolean(item[styleMode]));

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
            aria-selected={mode === 'pravila'}
            onClick={() => setMode('pravila')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'pravila'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Pravila Audio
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

      {/* Active Player (shared across Pravila Audio & Offline Library) */}
      {activePlayback && (
        <section
          aria-label="Player audio activ"
          className="rounded-2xl border border-pergament-gold/50 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card"
        >
          <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
            {activePlayback.title}
          </p>
          <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
            {activePlayback.subtitle}
          </p>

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

          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleSeekMp3(-15)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-3 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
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
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-3 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
            >
              <span>+30s</span>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex justify-center gap-1.5">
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
          </div>
        </section>
      )}

      {mode === 'pravila' && (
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

          {/* Catalog items */}
          <div className="space-y-2.5">
            {filteredCatalog.map((prayer) => {
              const variant = prayer[styleMode];
              if (!variant) return null;
              const playbackId = getCatalogCacheId(prayer.id, styleMode);
              const isPlayingThis = activePlayback?.id === playbackId && mp3Playing;
              const isCached = cachedIds.has(playbackId);
              const isDownloading = downloadingId === playbackId;

              return (
                <div
                  key={playbackId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
                >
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
              );
            })}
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
              Nu ai salvat încă fișiere audio offline. Poți salva rugăciuni din fila Pravila Audio sau importa propriile fișiere MP3 pentru ascultare fără internet.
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
