import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderPlus,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import catismeRaw from '../../data/bible/catisme.json';
import { loadBibleBook } from '../../services/bibleLoader';
import {
  deleteAudioTrackFromCache,
  formatAudioTime,
  getAudioTrackBlobUrl,
  listCachedAudioTracks,
  saveAudioTrackToCache,
  saveUrlAudioToCache,
  type CachedAudioTrack,
} from '../../services/offlineAudioStore';
import { isSpeechSynthesisSupported } from '../../services/readerFeatures';
import type { Prayer } from '../../types/orthodox';

interface AudioPrayersViewProps {
  onBack: () => void;
}

interface CatismaEntry {
  number: number;
  title: string;
  range: string;
  stari: [number, number][];
}

interface SpeechItem {
  id: string;
  title: string;
  subtitle: string;
  chunks: string[];
}

type VoiceChoice = 'emil' | 'alina';

interface BuiltInAudioItem {
  id: string;
  title: string;
  subtitle: string;
  durationHint: string;
}

const BUILTIN_AUDIO_ITEMS: BuiltInAudioItem[] = [
  {
    id: 'randuiala-diminetii',
    title: 'Rânduiala Rugăciunilor Dimineții',
    subtitle: 'Buchet complet (8 pași · cap-coadă)',
    durationHint: '~10 min',
  },
  {
    id: 'randuiala-serii',
    title: 'Rânduiala Rugăciunilor de Seară',
    subtitle: 'Buchet complet înainte de somn (8 pași)',
    durationHint: '~10 min',
  },
  {
    id: 'psalmul-50',
    title: 'Psalmul 50 (al pocăinței)',
    subtitle: 'Miluiește-mă, Dumnezeule, după mare mila Ta...',
    durationHint: '~2 min',
  },
  {
    id: 'randuiala-impartasaniei',
    title: 'Rânduiala Sfintei Împărtășanii',
    subtitle: 'Pregătirea, mărturisirea și mulțumirea (5 pași)',
    durationHint: '~9 min',
  },
];

const OFFICIAL_AUDIO_LINKS = [
  {
    title: 'Doxologia — Psaltirea Audio (toate cele 20 de Catisme)',
    subtitle: 'Lectură umană integrală · Mitropolia Moldovei și Bucovinei',
    url: 'https://doxologia.ro/audio-psaltirea',
  },
  {
    title: 'Resurse-Ortodoxe — Rugăciuni și Acatiste Audio',
    subtitle: 'Rugăciunile de dimineață, seară și Acatiste (Mănăstirea Radu Vodă)',
    url: 'https://www.resurse-ortodoxe.ro/categoria_rugaciuni-audio/',
  },
];

const SPEED_OPTIONS = [0.75, 0.85, 1, 1.15, 1.25];
const MP3_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

const CATISME = catismeRaw as CatismaEntry[];

async function loadFeaturedPrayers(): Promise<SpeechItem[]> {
  const [dimMod, searaMod, acatisteMod, paracliseMod] = await Promise.all([
    import('../../data/prayers/dimineata.json'),
    import('../../data/prayers/seara.json'),
    import('../../data/prayers/acatiste.json'),
    import('../../data/prayers/paraclise.json'),
  ]);

  const featured: Prayer[] = [
    ...(dimMod.default as Prayer[]).slice(0, 2),
    ...(searaMod.default as Prayer[]).slice(0, 2),
    ...(acatisteMod.default as Prayer[]).slice(0, 2),
    ...(paracliseMod.default as Prayer[]).slice(0, 1),
  ];

  return featured.map((prayer) => {
    const chunks: string[] = [];
    for (const sec of prayer.sections) {
      if (sec.heading) chunks.push(sec.heading);
      for (const p of sec.paragraphs) {
        if (p.trim()) chunks.push(p.trim());
      }
    }
    return {
      id: prayer.id,
      title: prayer.title,
      subtitle: `${chunks.length} fragmente · 100% offline`,
      chunks,
    };
  });
}

export function AudioPrayersView({ onBack }: AudioPrayersViewProps) {
  const [mode, setMode] = useState<'mp3' | 'voice' | 'library'>('mp3');
  const [voiceChoice, setVoiceChoice] = useState<VoiceChoice>('emil');
  const [voiceCategory, setVoiceCategory] = useState<'rugaciuni' | 'psaltire'>('rugaciuni');
  const [featuredPrayers, setFeaturedPrayers] = useState<SpeechItem[]>([]);

  // Offline Romanian TTS state
  const [activeItem, setActiveItem] = useState<SpeechItem | null>(null);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(0.95);
  const [loadingCatismaId, setLoadingCatismaId] = useState<number | null>(null);
  const speechActiveRef = useRef(false);
  const chunkIndexRef = useRef(0);
  const activeItemRef = useRef<SpeechItem | null>(null);
  const ttsSpeedRef = useRef(ttsSpeed);

  // Shared HTML5 MP3 Player state (used for Built-in MP3s & IndexedDB Library)
  const [tracks, setTracks] = useState<CachedAudioTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [activeTrackTitle, setActiveTrackTitle] = useState<string>('');
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Speed, setMp3Speed] = useState(1);
  const [cachingId, setCachingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ttsSupported = isSpeechSynthesisSupported();
  const cachedIds = new Set(tracks.map((t) => t.id));

  useEffect(() => {
    ttsSpeedRef.current = ttsSpeed;
  }, [ttsSpeed]);

  useEffect(() => {
    void listCachedAudioTracks().then(setTracks);
    void loadFeaturedPrayers().then(setFeaturedPrayers);
  }, []);

  useEffect(() => {
    return () => {
      speechActiveRef.current = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const stopSpeech = () => {
    speechActiveRef.current = false;
    setIsSpeaking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const ensureHtmlAudio = () => {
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
    return audioRef.current;
  };

  const playMp3Source = async (id: string, title: string, srcUrl: string, isBlob = false) => {
    stopSpeech();
    const audio = ensureHtmlAudio();

    if (activeTrackId === id) {
      if (mp3Playing) {
        audio.pause();
        setMp3Playing(false);
      } else {
        await audio.play();
        setMp3Playing(true);
      }
      return;
    }

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    if (isBlob) {
      blobUrlRef.current = srcUrl;
    }

    audio.src = srcUrl;
    audio.playbackRate = mp3Speed;
    setActiveTrackId(id);
    setActiveTrackTitle(title);
    setMp3Time(0);
    await audio.play();
    setMp3Playing(true);

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: 'Rugăciuni Audio',
        album: 'Rânduiala',
      });
    }
  };

  const handlePlayBuiltIn = async (item: BuiltInAudioItem) => {
    const cacheKey = `builtin-${item.id}-${voiceChoice}`;
    const voiceLabel = voiceChoice === 'emil' ? 'Emil' : 'Alina';
    const fullTitle = `${item.title} (${voiceLabel})`;

    if (cachedIds.has(cacheKey)) {
      const blobUrl = await getAudioTrackBlobUrl(cacheKey);
      if (blobUrl) {
        await playMp3Source(cacheKey, fullTitle, blobUrl, true);
        return;
      }
    }

    await playMp3Source(cacheKey, fullTitle, `/audio/${item.id}-${voiceChoice}.mp3`, false);
  };

  const handleCacheBuiltInOffline = async (item: BuiltInAudioItem) => {
    const cacheKey = `builtin-${item.id}-${voiceChoice}`;
    const voiceLabel = voiceChoice === 'emil' ? 'Emil' : 'Alina';
    setCachingId(cacheKey);
    try {
      const saved = await saveUrlAudioToCache(
        cacheKey,
        `${item.title} (${voiceLabel})`,
        `/audio/${item.id}-${voiceChoice}.mp3`
      );
      setTracks((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
    } finally {
      setCachingId(null);
    }
  };

  const speakChunkAt = (item: SpeechItem, index: number) => {
    if (!ttsSupported) return;
    if (index < 0 || index >= item.chunks.length) {
      stopSpeech();
      return;
    }

    window.speechSynthesis.cancel();
    speechActiveRef.current = true;
    activeItemRef.current = item;
    chunkIndexRef.current = index;
    setActiveItem(item);
    setChunkIndex(index);
    setIsSpeaking(true);

    const utterance = new SpeechSynthesisUtterance(item.chunks[index]);
    utterance.lang = 'ro-RO';
    utterance.rate = ttsSpeedRef.current;

    const voices = window.speechSynthesis.getVoices();
    const roVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ro'));
    if (roVoice) utterance.voice = roVoice;

    utterance.onend = () => {
      if (!speechActiveRef.current) return;
      const next = chunkIndexRef.current + 1;
      if (activeItemRef.current && next < activeItemRef.current.chunks.length) {
        speakChunkAt(activeItemRef.current, next);
      } else {
        stopSpeech();
      }
    };

    utterance.onerror = () => {
      stopSpeech();
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleToggleSpeechItem = (item: SpeechItem) => {
    if (activeItem?.id === item.id && isSpeaking) {
      stopSpeech();
      return;
    }
    const startIdx = activeItem?.id === item.id ? chunkIndex : 0;
    speakChunkAt(item, startIdx);
  };

  const handleSkipChunk = (delta: number) => {
    if (!activeItem) return;
    const nextIdx = Math.max(0, Math.min(activeItem.chunks.length - 1, chunkIndex + delta));
    setChunkIndex(nextIdx);
    chunkIndexRef.current = nextIdx;
    if (isSpeaking) {
      speakChunkAt(activeItem, nextIdx);
    }
  };

  const handlePlayCatisma = async (catisma: CatismaEntry) => {
    setLoadingCatismaId(catisma.number);
    try {
      const psalmsBook = await loadBibleBook('ps');
      const startPsalm = catisma.stari[0]?.[0] ?? 1;
      const endPsalm = catisma.stari[catisma.stari.length - 1]?.[1] ?? startPsalm;
      const chunks: string[] = [];
      for (const ch of psalmsBook.chapters) {
        if (ch.number >= startPsalm && ch.number <= endPsalm) {
          chunks.push(`Psalmul ${ch.number}`);
          for (const v of ch.verses) {
            chunks.push(v.text);
          }
        }
      }
      const item: SpeechItem = {
        id: `catisma-${catisma.number}`,
        title: `${catisma.title} (${catisma.range})`,
        subtitle: `${catisma.range} · ${chunks.length} fragmente`,
        chunks,
      };
      speakChunkAt(item, 0);
    } finally {
      setLoadingCatismaId(null);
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
    const url = await getAudioTrackBlobUrl(track.id);
    if (!url) return;
    await playMp3Source(track.id, track.title, url, true);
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
    if (activeTrackId === id && audioRef.current) {
      audioRef.current.pause();
      setActiveTrackId(null);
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
              MP3-uri românești (Emil & Alina) cu salvare offline, Psaltire (20 Catisme) și bibliotecă locală.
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
            aria-selected={mode === 'mp3'}
            onClick={() => setMode('mp3')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'mp3'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Rugăciuni MP3
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'voice'}
            onClick={() => setMode('voice')}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
              mode === 'voice'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Psaltire (0 MB)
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
        </div>
      </section>

      {/* Active MP3 Player Bar (shared between Rugăciuni MP3 & Offline Library) */}
      {activeTrackId && mode !== 'voice' && (
        <section className="rounded-2xl border border-pergament-gold/50 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/40 dark:bg-nocturn-card">
          <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
            {activeTrackTitle}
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
              onClick={() => {
                if (!audioRef.current) return;
                if (mp3Playing) {
                  audioRef.current.pause();
                  setMp3Playing(false);
                } else {
                  void audioRef.current.play();
                  setMp3Playing(true);
                }
              }}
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

      {mode === 'mp3' && (
        <div className="space-y-4">
          {/* Voice selector */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVoiceChoice('emil')}
              className={`min-h-[44px] flex-1 rounded-xl border text-xs font-semibold transition-colors ${
                voiceChoice === 'emil'
                  ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              Voce masculină (Emil)
            </button>
            <button
              type="button"
              onClick={() => setVoiceChoice('alina')}
              className={`min-h-[44px] flex-1 rounded-xl border text-xs font-semibold transition-colors ${
                voiceChoice === 'alina'
                  ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              Voce feminină (Alina)
            </button>
          </div>

          <div className="space-y-2.5">
            {BUILTIN_AUDIO_ITEMS.map((item) => {
              const cacheKey = `builtin-${item.id}-${voiceChoice}`;
              const isCurrent = activeTrackId === cacheKey;
              const isPlaying = isCurrent && mp3Playing;
              const isCached = cachedIds.has(cacheKey);
              const isCaching = cachingId === cacheKey;

              return (
                <div
                  key={cacheKey}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-3.5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
                >
                  <button
                    type="button"
                    onClick={() => void handlePlayBuiltIn(item)}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isPlaying
                          ? 'bg-pergament-accent text-white dark:bg-nocturn-accent'
                          : 'bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Play className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                        {item.title}
                      </p>
                      <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                        {item.subtitle} · {item.durationHint}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isCaching || isCached}
                    onClick={() => void handleCacheBuiltInOffline(item)}
                    aria-label={
                      isCached
                        ? `${item.title} salvat offline`
                        : `Salvează ${item.title} offline`
                    }
                    className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      isCached
                        ? 'border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:border-emerald-400/40 dark:text-emerald-300'
                        : 'border-pergament-border bg-pergament-surface text-pergament-muted hover:text-pergament-accent dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
                    }`}
                  >
                    {isCaching ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : isCached ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Download className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Official External Orthodox Audio Portals */}
          <section className="rounded-2xl border border-pergament-border bg-pergament-surface/60 p-4 dark:border-nocturn-border dark:bg-nocturn-card">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
              Arhive Audio Oficiale (lectură umană)
            </h3>
            <div className="mt-2.5 space-y-2">
              {OFFICIAL_AUDIO_LINKS.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-pergament-border bg-pergament-card px-3.5 py-2.5 text-left transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-pergament-text dark:text-nocturn-text">
                      {link.title}
                    </p>
                    <p className="text-[11px] text-pergament-muted dark:text-nocturn-muted">
                      {link.subtitle}
                    </p>
                  </div>
                  <ExternalLink
                    className="h-4 w-4 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </section>
        </div>
      )}

      {mode === 'voice' && (
        <div className="space-y-4">
          {!ttsSupported && (
            <div className="rounded-2xl border border-pergament-gold/40 bg-pergament-surface/70 p-4 text-xs text-pergament-muted dark:border-nocturn-gold/30 dark:bg-nocturn-card dark:text-nocturn-muted">
              Browserul actual nu expune motorul de sinteză vocală (Web Speech API). Poți folosi fila „Rugăciuni MP3” pentru ascultare directă.
            </div>
          )}

          {activeItem && (
            <section className="rounded-2xl border border-pergament-gold/40 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/30 dark:bg-nocturn-card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-pergament-accent dark:text-nocturn-gold">
                    Fragmentul {chunkIndex + 1} / {activeItem.chunks.length}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
                    {activeItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={stopSpeech}
                  aria-label="Oprește citirea"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted"
                >
                  <Square className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 rounded-xl bg-pergament-surface/70 p-3 font-serif text-sm leading-relaxed text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-text">
                {activeItem.chunks[chunkIndex]}
              </p>

              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSkipChunk(-1)}
                  aria-label="Înapoi 15 secunde (fragmentul anterior)"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border bg-pergament-surface px-3 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>-15s</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSpeechItem(activeItem)}
                  aria-label={isSpeaking ? 'Pauză' : 'Redă'}
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-pergament-accent text-white shadow-sm dark:bg-nocturn-accent"
                >
                  {isSpeaking ? (
                    <Pause className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleSkipChunk(1)}
                  aria-label="Înainte 30 secunde (fragmentul următor)"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border bg-pergament-surface px-3 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
                >
                  <span>+30s</span>
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setTtsSpeed(sp);
                      ttsSpeedRef.current = sp;
                      if (isSpeaking) speakChunkAt(activeItem, chunkIndex);
                    }}
                    className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                      Math.abs(ttsSpeed - sp) < 0.06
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

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVoiceCategory('psaltire')}
              className={`min-h-[44px] flex-1 rounded-xl border text-xs font-semibold transition-colors ${
                voiceCategory === 'psaltire'
                  ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              Psaltirea (20 Catisme)
            </button>
            <button
              type="button"
              onClick={() => setVoiceCategory('rugaciuni')}
              className={`min-h-[44px] flex-1 rounded-xl border text-xs font-semibold transition-colors ${
                voiceCategory === 'rugaciuni'
                  ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                  : 'border-pergament-border bg-pergament-card text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text'
              }`}
            >
              Rugăciuni & Acatiste
            </button>
          </div>

          {voiceCategory === 'rugaciuni' ? (
            <div className="space-y-2">
              {featuredPrayers.map((item) => {
                const isCurrent = activeItem?.id === item.id && isSpeaking;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleToggleSpeechItem(item)}
                    className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-pergament-border bg-pergament-card p-4 text-left shadow-sm transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                      {isCurrent ? (
                        <Pause className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CATISME.map((catisma) => (
                <button
                  key={catisma.number}
                  type="button"
                  disabled={loadingCatismaId === catisma.number}
                  onClick={() => void handlePlayCatisma(catisma)}
                  className="flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-3.5 text-left shadow-sm transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card"
                >
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                      {catisma.title}
                    </p>
                    <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                      {catisma.range}
                    </p>
                  </div>
                  <BookOpen
                    className="h-5 w-5 shrink-0 text-pergament-accent dark:text-nocturn-gold"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )}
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
              Nu ai salvat încă fișiere audio în cache-ul offline (IndexedDB). Poți apăsa butonul de descărcare din „Rugăciuni MP3” sau poți importa propriile înregistrări.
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
                      {activeTrackId === track.id && mp3Playing ? (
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
