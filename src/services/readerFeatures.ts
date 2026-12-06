export interface WakeLockController {
  release: () => Promise<void>;
}

export function isWakeLockSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof (navigator as Navigator & { wakeLock?: { request?: unknown } }).wakeLock?.request ===
      'function'
  );
}

export async function requestScreenWakeLock(): Promise<WakeLockController | null> {
  if (!isWakeLockSupported()) return null;
  try {
    const sentinel = await (
      navigator as Navigator & {
        wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock.request('screen');
    return {
      release: async () => {
        try {
          await sentinel.release();
        } catch {
          // Ignore already-released sentinel
        }
      },
    };
  } catch {
    return null;
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function speakRomanianText(
  text: string,
  onEnd?: () => void,
  onError?: () => void
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ro-RO';
    utterance.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const roVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ro'));
    if (roVoice) {
      utterance.voice = roVoice;
    }
    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = onError;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onError?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
