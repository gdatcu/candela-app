import { describe, expect, it } from 'vitest';
import type { Prayer, PrayerCategory } from '../types/orthodox';
import { composePrayerBouquet, PRAYER_BOUQUETS } from './prayerBouquets';

const CEDILLA_REGEX = /[şţŞŢ]/;

const testLoaders: Record<PrayerCategory, () => Promise<{ default: Prayer[] }>> = {
  dimineata: () => import('../data/prayers/dimineata.json') as Promise<{ default: Prayer[] }>,
  seara: () => import('../data/prayers/seara.json') as Promise<{ default: Prayer[] }>,
  impartasanie: () => import('../data/prayers/impartasanie.json') as Promise<{ default: Prayer[] }>,
  acatiste: () => import('../data/prayers/acatiste.json') as Promise<{ default: Prayer[] }>,
  paraclise: () => import('../data/prayers/paraclise.json') as Promise<{ default: Prayer[] }>,
  diverse: () => import('../data/prayers/diverse.json') as Promise<{ default: Prayer[] }>,
};

describe('Structured Prayer Bouquets (Rânduieli complete)', () => {
  it('composes Dimineață, Seară, and Împărtășanie bouquets end-to-end with valid diacritics', async () => {
    expect(PRAYER_BOUQUETS).toHaveLength(3);

    for (const bouquet of PRAYER_BOUQUETS) {
      const composed = await composePrayerBouquet(bouquet, testLoaders);
      expect(composed.sections.length).toBeGreaterThanOrEqual(bouquet.steps.length + 1);
      expect(composed.title).not.toMatch(CEDILLA_REGEX);

      // Verify first step starts with "1." and closing prayer is included at the end
      expect(composed.sections[0].heading?.startsWith('1. ')).toBe(true);
      const last = composed.sections[composed.sections.length - 1];
      expect(last.heading).toContain('Încheierea');

      for (const sec of composed.sections) {
        if (sec.heading) expect(sec.heading).not.toMatch(CEDILLA_REGEX);
        if (sec.rubric) expect(sec.rubric).not.toMatch(CEDILLA_REGEX);
        for (const para of sec.paragraphs) {
          expect(para).not.toMatch(CEDILLA_REGEX);
        }
      }
    }
  });

  it('attaches audioPrayerId to matching steps and embedded Tatăl Nostru inside bouquets', async () => {
    const morning = PRAYER_BOUQUETS.find((b) => b.id === 'randuiala-diminetii');
    expect(morning).toBeDefined();
    const composedMorning = await composePrayerBouquet(morning!, testLoaders);
    const morningAudioIds = composedMorning.sections
      .map((s) => s.audioPrayerId)
      .filter((id): id is string => Boolean(id));

    expect(morningAudioIds).toContain('rugaciunile-incepatoare');
    expect(morningAudioIds).toContain('tatal-nostru');
    expect(morningAudioIds).toContain('psalmul-50');
    expect(morningAudioIds).toContain('crezul');

    const evening = PRAYER_BOUQUETS.find((b) => b.id === 'randuiala-serii');
    expect(evening).toBeDefined();
    const composedEvening = await composePrayerBouquet(evening!, testLoaders);
    const eveningAudioIds = composedEvening.sections
      .map((s) => s.audioPrayerId)
      .filter((id): id is string => Boolean(id));

    expect(eveningAudioIds).toContain('lumina-lina');

    const communion = PRAYER_BOUQUETS.find((b) => b.id === 'randuiala-impartasaniei');
    expect(communion).toBeDefined();
    const composedCommunion = await composePrayerBouquet(communion!, testLoaders);
    const communionAudioIds = composedCommunion.sections
      .map((s) => s.audioPrayerId)
      .filter((id): id is string => Boolean(id));

    expect(communionAudioIds).toContain('inainte-de-impartasanie');
  });

  it('keeps the step count in one place: one numbered heading per step, no count in the subtitle', async () => {
    for (const bouquet of PRAYER_BOUQUETS) {
      expect(bouquet.subtitle).not.toMatch(/\d+\s*pași|cap-coadă/);
      const composed = await composePrayerBouquet(bouquet, testLoaders);
      const numbered = composed.sections.filter((s) => /^\d+\. /.test(s.heading ?? ''));
      expect(numbered.map((s) => s.heading)).toHaveLength(bouquet.steps.length);
    }
  });
});
