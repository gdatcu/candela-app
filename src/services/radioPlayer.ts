import radioStationsRaw from '../data/radio-stations.json';
import {
  claimAudioPlayback,
  isAudioClaimCurrent,
  releaseAudioPlayback,
  type AudioStopHandle,
} from './audioCoordinator';

export interface RadioStation {
  id: string;
  name: string;
  diocese: string;
  frequency: string;
  description: string;
  streamUrl: string;
  websiteUrl: string;
  isCustom?: boolean;
}

export type RadioPlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface RadioPlayerState {
  station: RadioStation | null;
  status: RadioPlaybackStatus;
  errorMessage: string | null;
  sleepTimerMinutes: number | null;
  sleepRemainingSeconds: number | null;
  volume: number;
}

const CUSTOM_STATIONS_KEY = 'candela_custom_radio_v1';

export const DEFAULT_RADIO_STATIONS: RadioStation[] = radioStationsRaw as RadioStation[];

export function loadCustomStations(): RadioStation[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is RadioStation =>
        typeof s === 'object' &&
        s !== null &&
        typeof s.id === 'string' &&
        typeof s.name === 'string' &&
        typeof s.streamUrl === 'string' &&
        s.streamUrl.startsWith('https://')
    );
  } catch {
    return [];
  }
}

export function saveCustomStations(stations: RadioStation[]): void {
  try {
    localStorage.setItem(CUSTOM_STATIONS_KEY, JSON.stringify(stations));
  } catch {
    // ignore storage quota errors
  }
}

export function formatCountdown(totalSeconds: number | null): string {
  if (totalSeconds === null || totalSeconds <= 0) return '';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

type StateListener = (state: RadioPlayerState) => void;

class OrthodoxRadioPlayer {
  private audio: HTMLAudioElement | null = null;
  private hlsInstance: { destroy: () => void } | null = null;
  private listeners = new Set<StateListener>();
  private sleepInterval: ReturnType<typeof setInterval> | null = null;
  private readonly stopHandle: AudioStopHandle = {
    stop: () => this.pause(),
  };
  private state: RadioPlayerState = {
    station: null,
    status: 'idle',
    errorMessage: null,
    sleepTimerMinutes: null,
    sleepRemainingSeconds: null,
    volume: 1,
  };

  getState(): RadioPlayerState {
    return this.state;
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<RadioPlayerState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'none';
      this.audio.volume = this.state.volume;

      this.audio.addEventListener('playing', () => {
        this.emit({ status: 'playing', errorMessage: null });
        this.updateMediaSession('playing');
      });

      this.audio.addEventListener('pause', () => {
        if (this.state.status !== 'idle' && this.state.status !== 'error') {
          this.emit({ status: 'paused' });
          this.updateMediaSession('paused');
        }
      });

      this.audio.addEventListener('waiting', () => {
        if (this.state.status === 'playing') {
          this.emit({ status: 'loading' });
        }
      });

      this.audio.addEventListener('error', () => {
        if (this.state.station) {
          this.emit({
            status: 'error',
            errorMessage:
              'Nu s-a putut conecta la fluxul audio. Verifică conexiunea la internet sau încearcă pagina oficială a postului.',
          });
        }
      });
    }
    return this.audio;
  }

  private destroyHls() {
    if (this.hlsInstance) {
      this.hlsInstance.destroy();
      this.hlsInstance = null;
    }
  }

  private updateMediaSession(playbackState: 'playing' | 'paused' | 'none') {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = playbackState;
      if (this.state.station && typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.state.station.name,
          artist: this.state.station.diocese,
          album: 'Candela · Radio Ortodox în direct',
          artwork: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
      }
      navigator.mediaSession.setActionHandler('play', () => {
        if (this.state.station) {
          void this.resume();
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
    } catch {
      // MediaSession not supported in this WebView
    }
  }

  async playStation(station: RadioStation): Promise<void> {
    const token = claimAudioPlayback(this.stopHandle);
    const audio = this.ensureAudio();
    this.destroyHls();

    this.emit({
      station,
      status: 'loading',
      errorMessage: null,
    });

    const isHls = station.streamUrl.toLowerCase().includes('.m3u8');

    try {
      if (isHls && !audio.canPlayType('application/vnd.apple.mpegurl')) {
        const { default: Hls } = await import('hls.js');
        if (!isAudioClaimCurrent(this.stopHandle, token)) return;
        if (Hls.isSupported()) {
          const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
          this.hlsInstance = hls;
          hls.loadSource(station.streamUrl);
          hls.attachMedia(audio);
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) {
              this.emit({
                status: 'error',
                errorMessage:
                  'Postul de radio nu a putut fi încărcat. Încearcă din nou sau deschide pagina oficială.',
              });
            }
          });
        } else {
          audio.src = station.streamUrl;
        }
      } else {
        audio.src = station.streamUrl;
      }

      if (!isAudioClaimCurrent(this.stopHandle, token)) return;
      await audio.play();
    } catch {
      if (!isAudioClaimCurrent(this.stopHandle, token)) return;
      releaseAudioPlayback(this.stopHandle);
      this.emit({
        status: 'error',
        errorMessage:
          'Redarea nu a putut porni. Verifică internetul sau încearcă un alt post.',
      });
    }
  }

  async resume(): Promise<void> {
    if (!this.state.station) return;
    if (!this.audio || !this.audio.src) {
      await this.playStation(this.state.station);
      return;
    }
    const token = claimAudioPlayback(this.stopHandle);
    try {
      this.emit({ status: 'loading', errorMessage: null });
      await this.audio.play();
    } catch {
      if (!isAudioClaimCurrent(this.stopHandle, token)) return;
      await this.playStation(this.state.station);
    }
  }

  pause(): void {
    releaseAudioPlayback(this.stopHandle);
    this.audio?.pause();
    this.emit({ status: 'paused' });
    this.updateMediaSession('paused');
  }

  stop(): void {
    releaseAudioPlayback(this.stopHandle);
    this.clearSleepTimer();
    this.destroyHls();
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.emit({
      station: null,
      status: 'idle',
      errorMessage: null,
      sleepTimerMinutes: null,
      sleepRemainingSeconds: null,
    });
    this.updateMediaSession('none');
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (this.audio) {
      this.audio.volume = clamped;
    }
    this.emit({ volume: clamped });
  }

  setSleepTimer(minutes: number | null): void {
    this.clearSleepTimer();
    if (!minutes || minutes <= 0) {
      this.emit({ sleepTimerMinutes: null, sleepRemainingSeconds: null });
      return;
    }
    let remaining = minutes * 60;
    this.emit({ sleepTimerMinutes: minutes, sleepRemainingSeconds: remaining });
    this.sleepInterval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        this.clearSleepTimer();
        this.pause();
        this.emit({ sleepTimerMinutes: null, sleepRemainingSeconds: null });
      } else {
        this.emit({ sleepRemainingSeconds: remaining });
      }
    }, 1000);
  }

  private clearSleepTimer() {
    if (this.sleepInterval) {
      clearInterval(this.sleepInterval);
      this.sleepInterval = null;
    }
  }
}

export const radioPlayer = new OrthodoxRadioPlayer();
