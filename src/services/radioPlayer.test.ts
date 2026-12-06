import { describe, expect, it } from 'vitest';
import { DEFAULT_RADIO_STATIONS, formatCountdown } from './radioPlayer';
import { formatAudioTime } from './offlineAudioStore';

const CEDILLA_REGEX = /[şţŞŢ]/;

describe('v1.3 Audio & Live Orthodox Radio', () => {
  it('ships curated Romanian Orthodox radio stations with HTTPS streams and valid diacritics', () => {
    expect(DEFAULT_RADIO_STATIONS.length).toBeGreaterThanOrEqual(4);
    const ids = new Set<string>();

    for (const st of DEFAULT_RADIO_STATIONS) {
      expect(ids.has(st.id)).toBe(false);
      ids.add(st.id);
      expect(st.streamUrl.startsWith('https://')).toBe(true);
      expect(st.websiteUrl.startsWith('https://')).toBe(true);
      expect(st.name).not.toMatch(CEDILLA_REGEX);
      expect(st.diocese).not.toMatch(CEDILLA_REGEX);
      expect(st.description).not.toMatch(CEDILLA_REGEX);
    }

    expect(DEFAULT_RADIO_STATIONS.some((s) => s.id === 'radio-trinitas')).toBe(true);
    expect(DEFAULT_RADIO_STATIONS.some((s) => s.id === 'radio-doxologia')).toBe(true);
    expect(DEFAULT_RADIO_STATIONS.some((s) => s.id === 'radio-renasterea')).toBe(true);
  });

  it('formats sleep timer countdowns and audio timestamps cleanly', () => {
    expect(formatCountdown(null)).toBe('');
    expect(formatCountdown(0)).toBe('');
    expect(formatCountdown(905)).toBe('15:05');

    expect(formatAudioTime(-1)).toBe('0:00');
    expect(formatAudioTime(65)).toBe('1:05');
    expect(formatAudioTime(3600)).toBe('60:00');
  });
});
