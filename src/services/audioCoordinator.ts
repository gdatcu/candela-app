/**
 * Coordinates single-source audio playback across Candela
 * (inline prayer players, Candela Audio library, and Orthodox Radio).
 */
export interface AudioStopHandle {
  stop: () => void;
}

let activeHandle: AudioStopHandle | null = null;
let requestCounter = 0;

/**
 * Claims active audio playback ownership, stopping any previously active player.
 * Returns a monotonic token so async loaders (e.g. IndexedDB blob lookups) can
 * verify they were not superseded before calling `audio.play()`.
 */
export function claimAudioPlayback(handle: AudioStopHandle): number {
  requestCounter += 1;
  if (activeHandle && activeHandle !== handle) {
    try {
      activeHandle.stop();
    } catch {
      // Ignore errors from tearing down a previous audio source
    }
  }
  activeHandle = handle;
  return requestCounter;
}

export function isAudioClaimCurrent(handle: AudioStopHandle, token: number): boolean {
  return activeHandle === handle && requestCounter === token;
}

export function releaseAudioPlayback(handle: AudioStopHandle): void {
  if (activeHandle === handle) {
    activeHandle = null;
  }
}

export function resetAudioCoordinatorForTests(): void {
  activeHandle = null;
  requestCounter = 0;
}
