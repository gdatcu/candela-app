import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Moon,
  Pause,
  Play,
  Plus,
  Radio,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_RADIO_STATIONS,
  formatCountdown,
  loadCustomStations,
  radioPlayer,
  saveCustomStations,
  type RadioPlayerState,
  type RadioStation,
} from '../../services/radioPlayer';

interface RadioViewProps {
  onBack: () => void;
}

const SLEEP_OPTIONS = [
  { label: 'Oprit', minutes: null },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
];

export function RadioView({ onBack }: RadioViewProps) {
  const [playerState, setPlayerState] = useState<RadioPlayerState>(() =>
    radioPlayer.getState()
  );
  const [customStations, setCustomStations] = useState<RadioStation[]>(loadCustomStations);
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    return radioPlayer.subscribe(setPlayerState);
  }, []);

  const allStations = [...DEFAULT_RADIO_STATIONS, ...customStations];

  const handleToggleStation = (station: RadioStation) => {
    if (playerState.station?.id === station.id) {
      if (playerState.status === 'playing' || playerState.status === 'loading') {
        radioPlayer.pause();
      } else {
        void radioPlayer.resume();
      }
      return;
    }
    void radioPlayer.playStation(station);
  };

  const handleAddCustomStation = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const streamUrl = customUrl.trim();
    if (!name) {
      setFormError('Introdu numele postului de radio.');
      return;
    }
    if (!streamUrl.startsWith('https://')) {
      setFormError('Adresa fluxului audio trebuie să înceapă cu https://');
      return;
    }

    const newStation: RadioStation = {
      id: `custom-${Date.now()}`,
      name,
      diocese: 'Post adăugat personal',
      frequency: 'Post adăugat de tine',
      description: 'Flux audio personal salvat local pe dispozitivul tău.',
      streamUrl,
      websiteUrl: streamUrl,
      isCustom: true,
    };

    const next = [...customStations, newStation];
    setCustomStations(next);
    saveCustomStations(next);
    setCustomName('');
    setCustomUrl('');
    setFormError(null);
    setShowAddForm(false);
  };

  const handleDeleteCustom = (id: string) => {
    if (playerState.station?.id === id) {
      radioPlayer.stop();
    }
    const next = customStations.filter((s) => s.id !== id);
    setCustomStations(next);
    saveCustomStations(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border bg-pergament-card px-3.5 text-sm font-medium text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi</span>
        </button>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-card px-3 text-xs font-semibold text-pergament-accent transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-gold"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Adaugă post</span>
        </button>
      </div>

      {/* Header card */}
      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <Radio className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-pergament-text dark:text-nocturn-text">
              Radio Ortodox în direct
            </h2>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              Poți opri sau porni redarea și din ecranul blocat, iar oprirea automată închide radioul când adormi.
            </p>
          </div>
        </div>

        {/* Active player status & controls */}
        {playerState.station && (
          <div className="mt-4 rounded-2xl border border-pergament-gold/40 bg-pergament-surface/80 p-4 dark:border-nocturn-gold/30 dark:bg-nocturn-elevated/80">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-pergament-accent dark:text-nocturn-gold">
                  {playerState.status === 'playing'
                    ? '● În direct'
                    : playerState.status === 'loading'
                      ? 'Se conectează...'
                      : playerState.status === 'error'
                        ? 'Conexiune întreruptă'
                        : 'În pauză'}
                </p>
                <p className="truncate font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
                  {playerState.station.name}
                </p>
                <p className="truncate text-xs text-pergament-muted dark:text-nocturn-muted">
                  {playerState.station.diocese}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleStation(playerState.station!)}
                  aria-label={
                    playerState.status === 'playing' ? 'Pauză radio' : 'Redă radio'
                  }
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-pergament-accent text-white transition-colors hover:bg-pergament-accent/90 dark:bg-nocturn-accent"
                >
                  {playerState.status === 'loading' ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : playerState.status === 'playing' ? (
                    <Pause className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => radioPlayer.stop()}
                  aria-label="Oprește radioul"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-card text-pergament-muted hover:text-pergament-accent dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted"
                >
                  <Square className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {playerState.errorMessage && (
              <div className="mt-3 rounded-xl border border-pergament-accent/30 bg-pergament-card p-3 text-xs text-pergament-accent dark:border-nocturn-accent/40 dark:bg-nocturn-card dark:text-nocturn-accent">
                <p>{playerState.errorMessage}</p>
                <a
                  href={playerState.station.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1 font-semibold underline"
                >
                  <span>Deschide site-ul oficial</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Volume slider: a 44 px tall box for the finger (the track stays thin); -my-3 is in rem like h-11, so the row
                keeps its height at every text size (a px margin let it grow with larger text) */}
            <div className="mt-3 flex items-center gap-2.5">
              <Volume2
                className="h-4 w-4 shrink-0 text-pergament-muted dark:text-nocturn-muted"
                aria-hidden="true"
              />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={playerState.volume}
                onChange={(e) => radioPlayer.setVolume(Number(e.target.value))}
                aria-label="Volum radio"
                className="-my-3 h-11 w-full cursor-pointer accent-pergament-accent dark:accent-nocturn-gold"
              />
            </div>
          </div>
        )}

        {/* Sleep timer */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-pergament-muted dark:text-nocturn-muted">
            <span className="inline-flex items-center gap-1.5">
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Oprire automată
            </span>
            {playerState.sleepRemainingSeconds !== null && (
              <span className="text-pergament-accent dark:text-nocturn-gold">
                Se oprește în {formatCountdown(playerState.sleepRemainingSeconds)}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SLEEP_OPTIONS.map((opt) => {
              const active = playerState.sleepTimerMinutes === opt.minutes;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => radioPlayer.setSleepTimer(opt.minutes)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                      : 'border-pergament-border bg-pergament-surface/60 text-pergament-text hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Add custom station form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomStation}
          className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
        >
          <h3 className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
            Adaugă un post de radio ortodox
          </h3>
          <div>
            <label
              htmlFor="custom-radio-name"
              className="block text-xs font-medium text-pergament-muted dark:text-nocturn-muted"
            >
              Numele postului
            </label>
            <input
              id="custom-radio-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Ex: Radio Dobrogea"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
            />
          </div>
          <div>
            <label
              htmlFor="custom-radio-url"
              className="block text-xs font-medium text-pergament-muted dark:text-nocturn-muted"
            >
              Adresă flux HTTPS
            </label>
            <input
              id="custom-radio-url"
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://.../stream.mp3 sau .m3u8"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
            />
          </div>
          {formError && (
            <p className="text-xs font-medium text-pergament-accent dark:text-nocturn-accent">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] rounded-xl border border-pergament-border px-4 text-xs font-semibold text-pergament-muted dark:border-nocturn-border dark:text-nocturn-muted"
            >
              Anulează
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-pergament-accent px-4 text-xs font-semibold text-white dark:bg-nocturn-accent"
            >
              Salvează postul
            </button>
          </div>
        </form>
      )}

      {/* Stations list */}
      <div className="space-y-2.5">
        {allStations.map((station) => {
          const isCurrent = playerState.station?.id === station.id;
          const isPlaying = isCurrent && playerState.status === 'playing';
          const isLoading = isCurrent && playerState.status === 'loading';

          return (
            <article
              key={station.id}
              className={`rounded-2xl border p-4 shadow-sm transition-colors ${
                isCurrent
                  ? 'border-pergament-accent bg-pergament-accent/5 dark:border-nocturn-gold dark:bg-nocturn-gold/10'
                  : 'border-pergament-border bg-pergament-card dark:border-nocturn-border dark:bg-nocturn-card'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
                      {station.name}
                    </h3>
                    <span className="rounded-full bg-pergament-surface px-2.5 py-0.5 text-xs font-semibold text-pergament-muted dark:bg-nocturn-elevated dark:text-nocturn-muted">
                      {station.frequency}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-pergament-accent dark:text-nocturn-gold">
                    {station.diocese}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
                    {station.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleStation(station)}
                    aria-label={
                      isPlaying ? `Pauză ${station.name}` : `Ascultă ${station.name}`
                    }
                    className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
                      isPlaying || isLoading
                        ? 'bg-pergament-accent text-white dark:bg-nocturn-accent'
                        : 'border border-pergament-border bg-pergament-surface text-pergament-accent hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-gold'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Pause className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Play className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                  {station.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(station.id)}
                      aria-label={`Șterge ${station.name}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border text-pergament-muted hover:text-pergament-accent dark:border-nocturn-border dark:text-nocturn-muted"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
