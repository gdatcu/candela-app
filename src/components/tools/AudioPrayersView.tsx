import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  FolderPlus,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  deleteAudioTrackFromCache,
  formatAudioTime,
  getAudioTrackBlobUrl,
  listCachedAudioTracks,
  saveAudioTrackToCache,
  type CachedAudioTrack,
} from '../../services/offlineAudioStore';

interface AudioPrayersViewProps {
  onBack: () => void;
}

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

export function AudioPrayersView({ onBack }: AudioPrayersViewProps) {
  const [mode, setMode] = useState<'official' | 'library'>('official');

  const [tracks, setTracks] = useState<CachedAudioTrack[]>([]);
  const [activeTrack, setActiveTrack] = useState<CachedAudioTrack | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Speed, setMp3Speed] = useState(1);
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

  const handleImportAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await saveAudioTrackToCache(file);
    setTracks((prev) => [saved, ...prev]);
    e.target.value = '';
  };

  const handlePlayCachedTrack = async (track: CachedAudioTrack) => {
    if (activeTrack?.id === track.id && audioRef.current) {
      if (mp3Playing) {
        audioRef.current.pause();
        setMp3Playing(false);
      } else {
        await audioRef.current.play();
        setMp3Playing(true);
      }
      return;
    }

    const url = await getAudioTrackBlobUrl(track.id);
    if (!url) return;
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = url;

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
    }

    audioRef.current.src = url;
    audioRef.current.playbackRate = mp3Speed;
    setActiveTrack(track);
    setMp3Time(0);
    await audioRef.current.play();
    setMp3Playing(true);

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: 'Biblioteca Audio Offline',
        album: 'Rânduiala',
      });
    }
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
    if (activeTrack?.id === id && audioRef.current) {
      audioRef.current.pause();
      setActiveTrack(null);
      setMp3Playing(false);
    }
    await deleteAudioTrackFromCache(id);
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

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
              Arhive oficiale cu voce umană reală și bibliotecă MP3 personală salvată offline.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Mod audio"
          className="mt-4 grid grid-cols-2 rounded-xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-elevated"
        >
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
            Arhive Oficiale (Voce Umană)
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
            Biblioteca mea Offline ({tracks.length})
          </button>
        </div>
      </section>

      {mode === 'official' ? (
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

          <p className="rounded-2xl border border-pergament-border bg-pergament-surface/65 p-4 text-xs leading-relaxed text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
            Ai deja fișiere MP3 cu Psaltirea, Acatiste sau cântări psaltice pe telefon? Le poți adăuga în fila{' '}
            <button
              type="button"
              onClick={() => setMode('library')}
              className="font-semibold text-pergament-accent underline dark:text-nocturn-gold"
            >
              Biblioteca mea Offline
            </button>{' '}
            pentru ascultare fără internet, cu salt -15s / +30s și control de viteză.
          </p>
        </div>
      ) : (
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

          {activeTrack && (
            <section className="rounded-2xl border border-pergament-gold/50 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card">
              <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                {activeTrack.title}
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
                  onClick={() => void handlePlayCachedTrack(activeTrack)}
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

          {tracks.length === 0 ? (
            <p className="rounded-2xl border border-pergament-border bg-pergament-card p-5 text-center text-xs text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
              Nu ai importat încă fișiere audio offline. Poți adăuga propriile înregistrări MP3 cu Psaltirea, Acatiste sau cântări bizantine pentru ascultare complet offline.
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
                      {activeTrack?.id === track.id && mp3Playing ? (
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
    </div>
  );
}
