import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FolderPlus,
  Headphones,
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
  const [mode, setMode] = useState<'voice' | 'library'>('voice');
  const [voiceCategory, setVoiceCategory] = useState<'rugaciuni' | 'psaltire'>('rugaciuni');
  const [featuredPrayers, setFeaturedPrayers] = useState<SpeechItem[]>([]);

  // Offline Romanian TTS Audio Prayer / Psaltire state
  const [activeItem, setActiveItem] = useState<SpeechItem | null>(null);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(0.95);
  const [loadingCatismaId, setLoadingCatismaId] = useState<number | null>(null);
  const speechActiveRef = useRef(false);
  const chunkIndexRef = useRef(0);
  const activeItemRef = useRef<SpeechItem | null>(null);
  const ttsSpeedRef = useRef(ttsSpeed);

  // IndexedDB MP3 Library state
  const [tracks, setTracks] = useState<CachedAudioTrack[]>([]);
  const [activeTrack, setActiveTrack] = useState<CachedAudioTrack | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Speed, setMp3Speed] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ttsSupported = isSpeechSynthesisSupported();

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

  // IndexedDB MP3 handlers
  const handleImportAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await saveAudioTrackToCache(file);
    setTracks((prev) => [saved, ...prev]);
    e.target.value = '';
  };

  const handlePlayCachedTrack = async (track: CachedAudioTrack) => {
    stopSpeech();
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
              Ascultare offline cu salt -15s / +30s, control viteză și bibliotecă MP3 locală (IndexedDB).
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
            aria-selected={mode === 'voice'}
            onClick={() => setMode('voice')}
            className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
              mode === 'voice'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Voce Offline (0 MB)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'library'}
            onClick={() => setMode('library')}
            className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
              mode === 'library'
                ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-card dark:text-nocturn-gold'
                : 'text-pergament-muted dark:text-nocturn-muted'
            }`}
          >
            Fișiere MP3 Offline ({tracks.length})
          </button>
        </div>
      </section>

      {mode === 'voice' ? (
        <div className="space-y-4">
          {!ttsSupported && (
            <div className="rounded-2xl border border-pergament-gold/40 bg-pergament-surface/70 p-4 text-xs text-pergament-muted dark:border-nocturn-gold/30 dark:bg-nocturn-card dark:text-nocturn-muted">
              Browserul actual nu expune motorul de sinteză vocală (Web Speech API). Poți folosi fila „Fișiere MP3 Offline” pentru înregistrări audio salvate local.
            </div>
          )}

          {/* Active Speech Player */}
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

              {/* Controls: -15s (prev), Play/Pause, +30s (next) */}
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

              {/* Speed selector */}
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

          {/* Sub-switch: Rugăciuni vs Psaltire (20 Catisme) */}
          <div className="flex gap-2">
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
            <span>Salvează fișier audio offline (MP3 / M4A / OGG)</span>
          </button>

          {activeTrack && (
            <section className="rounded-2xl border border-pergament-gold/40 bg-pergament-card p-4 shadow-sm dark:border-nocturn-gold/30 dark:bg-nocturn-card">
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
              Nu ai salvat încă fișiere audio în cache-ul local (IndexedDB). Poți adăuga propriile înregistrări MP3 cu Psaltirea, Acatiste sau cântări bizantine pentru ascultare complet offline.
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
