import { Capacitor } from '@capacitor/core';

export interface CachedAudioTrack {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  addedAt: string;
}

interface StoredAudioRecord extends CachedAudioTrack {
  blob: Blob;
}

const DB_NAME = 'candela_audio_cache_v1';
const STORE_NAME = 'tracks';
export const REMOTE_AUDIO_ORIGIN = 'https://candela.qualiadept.eu';

/**
 * On native Android (Capacitor), audio MP3s are excluded from the APK bundle
 * to keep installs lightweight and are fetched on demand from candela.qualiadept.eu.
 * On Web/PWA, relative /audio/... URLs stay same-origin.
 */
export function resolveAudioUrl(
  url: string,
  isNative: boolean = Capacitor.isNativePlatform()
): string {
  if (isNative && url.startsWith('/audio/')) {
    return `${REMOTE_AUDIO_ORIGIN}${url}`;
  }
  return url;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponibil'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Eroare IndexedDB'));
  });
}

export async function listCachedAudioTracks(): Promise<CachedAudioTrack[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredAudioRecord[]) ?? [];
        resolve(
          records
            .map(({ id, title, mimeType, sizeBytes, addedAt }) => ({
              id,
              title,
              mimeType,
              sizeBytes,
              addedAt,
            }))
            .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveAudioTrackToCache(file: File): Promise<CachedAudioTrack> {
  const db = await openDb();
  const cleanTitle = file.name.replace(/\.[^.]+$/, '').trim() || 'Înregistrare audio';
  const record: StoredAudioRecord = {
    id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    addedAt: new Date().toISOString(),
    blob: file,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    id: record.id,
    title: record.title,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    addedAt: record.addedAt,
  };
}

export async function saveUrlAudioToCache(
  id: string,
  title: string,
  url: string
): Promise<CachedAudioTrack> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Fișierul audio nu a putut fi descărcat.');
  }
  const blob = await response.blob();
  const db = await openDb();
  const record: StoredAudioRecord = {
    id,
    title,
    mimeType: blob.type || 'audio/mpeg',
    sizeBytes: blob.size,
    addedAt: new Date().toISOString(),
    blob,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    id: record.id,
    title: record.title,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    addedAt: record.addedAt,
  };
}

export async function getAudioTrackBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredAudioRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as StoredAudioRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!record?.blob) return null;
    return URL.createObjectURL(record.blob);
  } catch {
    return null;
  }
}

export async function deleteAudioTrackFromCache(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
