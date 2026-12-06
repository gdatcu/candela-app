import { describe, expect, it } from 'vitest';
import {
  getGeoNavigationUrl,
  getOpenStreetMapUrl,
  MONASTERIES,
  projectRomaniaPoint,
} from './pilgrimageStore';

const CEDILLA_REGEX = /[şţŞŢ]/;

describe('v1.4 Pilgrimage & Monasteries dataset', () => {
  it('ships at least 25 Romanian Orthodox monasteries with valid coordinates and diacritics', () => {
    expect(MONASTERIES.length).toBeGreaterThanOrEqual(25);
    const ids = new Set<string>();

    for (const m of MONASTERIES) {
      expect(ids.has(m.id)).toBe(false);
      ids.add(m.id);

      expect(m.lat).toBeGreaterThan(43.5);
      expect(m.lat).toBeLessThan(48.5);
      expect(m.lng).toBeGreaterThan(20.0);
      expect(m.lng).toBeLessThan(30.0);

      expect(m.name).not.toMatch(CEDILLA_REGEX);
      expect(m.region).not.toMatch(CEDILLA_REGEX);
      expect(m.county).not.toMatch(CEDILLA_REGEX);
      expect(m.patronSaint).not.toMatch(CEDILLA_REGEX);
      expect(m.description).not.toMatch(CEDILLA_REGEX);

      const pt = projectRomaniaPoint(m.lat, m.lng);
      expect(pt.x).toBeGreaterThanOrEqual(0);
      expect(pt.x).toBeLessThanOrEqual(360);
      expect(pt.y).toBeGreaterThanOrEqual(0);
      expect(pt.y).toBeLessThanOrEqual(240);

      expect(getOpenStreetMapUrl(m)).toContain('https://www.openstreetmap.org/');
      expect(getGeoNavigationUrl(m)).toMatch(/^geo:\d/);
    }
  });
});
