import monasteriesRaw from '../data/monasteries.json';

export interface Monastery {
  id: string;
  name: string;
  type: 'manastire' | 'catedrala' | 'schit';
  region: string;
  county: string;
  patronSaint: string;
  feastDate: string;
  founded: string;
  lat: number;
  lng: number;
  description: string;
}

export interface PilgrimageEntry {
  bookmarked: boolean;
  visited: boolean;
  note?: string;
}

export type PilgrimageMap = Record<string, PilgrimageEntry>;

const PILGRIMAGE_KEY = 'candela_pilgrimage_v1';

export const MONASTERIES: Monastery[] = monasteriesRaw as Monastery[];

export function loadPilgrimageState(): PilgrimageMap {
  try {
    const raw = localStorage.getItem(PILGRIMAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as PilgrimageMap;
  } catch {
    return {};
  }
}

export function savePilgrimageState(state: PilgrimageMap): void {
  try {
    localStorage.setItem(PILGRIMAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getOpenStreetMapUrl(m: Monastery): string {
  return `https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=15/${m.lat}/${m.lng}`;
}

export function getGeoNavigationUrl(m: Monastery): string {
  const encodedName = encodeURIComponent(m.name);
  return `geo:${m.lat},${m.lng}?q=${m.lat},${m.lng}(${encodedName})`;
}

/**
 * Projects Romania lat/lng bounds (lat 43.6..48.3, lng 20.2..29.8) into SVG coordinates (viewBox 0 0 360 240).
 */
export function projectRomaniaPoint(lat: number, lng: number): { x: number; y: number } {
  const minLng = 20.2;
  const maxLng = 29.8;
  const minLat = 43.6;
  const maxLat = 48.3;
  const x = 18 + ((lng - minLng) / (maxLng - minLng)) * 324;
  const y = 222 - ((lat - minLat) / (maxLat - minLat)) * 204;
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
  };
}
