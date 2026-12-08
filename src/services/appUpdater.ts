import { Capacitor } from '@capacitor/core';

export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '0.1.0';
export const APP_BUILD_NUMBER = Number(import.meta.env.VITE_BUILD_NUMBER || '0');

export const APK_DOWNLOAD_BASE = 'https://pravila.qualiadept.eu/downloads/';
export const APK_MANIFEST_URL = `${APK_DOWNLOAD_BASE}version.json`;
export const APK_LATEST_URL = `${APK_DOWNLOAD_BASE}pravila-latest.apk`;

export interface RemoteApkManifest {
  version: string;
  buildNumber: number;
  sha256?: string;
  apkUrl: string;
  releasedAt: string;
  notes?: string;
}

export interface UpdateCheckResult {
  status: 'available' | 'up-to-date' | 'offline';
  manifest?: RemoteApkManifest;
  message: string;
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

const ALLOWED_APK_HOSTS = new Set(['pravila.qualiadept.eu', 'candela.qualiadept.eu']);

export function isValidApkUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      ALLOWED_APK_HOSTS.has(parsed.hostname) &&
      parsed.pathname.startsWith('/downloads/') &&
      parsed.pathname.endsWith('.apk')
    );
  } catch {
    return false;
  }
}

export function isUpdateAvailable(
  localVersion: string,
  localBuildNumber: number,
  remote: RemoteApkManifest
): boolean {
  const semverDiff = compareSemver(remote.version, localVersion);
  if (semverDiff > 0) return true;
  if (semverDiff < 0) return false;
  return remote.buildNumber > localBuildNumber;
}

export async function checkForAppUpdate(
  fetchImpl: typeof fetch = fetch
): Promise<UpdateCheckResult> {
  try {
    const response = await fetchImpl(`${APK_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!response.ok) {
      return {
        status: 'offline',
        message: 'Nu s-a putut verifica ultima versiune. Încearcă din nou când ai conexiune.',
      };
    }

    const data = (await response.json()) as Partial<RemoteApkManifest>;
    if (
      !data ||
      typeof data.version !== 'string' ||
      typeof data.buildNumber !== 'number' ||
      typeof data.apkUrl !== 'string' ||
      !isValidApkUrl(data.apkUrl)
    ) {
      return {
        status: 'offline',
        message: 'Fișierul de versiune nu este valid.',
      };
    }

    const manifest: RemoteApkManifest = {
      version: data.version,
      buildNumber: data.buildNumber,
      sha256: typeof data.sha256 === 'string' ? data.sha256 : undefined,
      apkUrl: data.apkUrl,
      releasedAt: typeof data.releasedAt === 'string' ? data.releasedAt : '',
      notes: typeof data.notes === 'string' ? data.notes : undefined,
    };

    if (isUpdateAvailable(APP_VERSION, APP_BUILD_NUMBER, manifest)) {
      return {
        status: 'available',
        manifest,
        message: `Versiunea nouă ${manifest.version} (build #${manifest.buildNumber}) este disponibilă.`,
      };
    }

    return {
      status: 'up-to-date',
      manifest,
      message: `Ai deja cea mai nouă versiune (v${APP_VERSION}, build #${APP_BUILD_NUMBER}).`,
    };
  } catch {
    return {
      status: 'offline',
      message: 'Ești offline sau serverul nu răspunde momentan.',
    };
  }
}

export function openApkDownload(apkUrl: string = APK_LATEST_URL): void {
  if (!isValidApkUrl(apkUrl)) return;
  window.open(apkUrl, '_blank', 'noopener,noreferrer');
}
