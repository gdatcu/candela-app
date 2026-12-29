import { describe, expect, it, vi } from 'vitest';
import {
  APK_LATEST_URL,
  checkForAppUpdate,
  cleanReleaseNotes,
  MAX_RELEASE_NOTES_LENGTH,
  compareSemver,
  isUpdateAvailable,
  isValidApkUrl,
} from './appUpdater';

describe('appUpdater service', () => {
  it('compares semantic versions accurately', () => {
    expect(compareSemver('1.0.1', '1.0.0')).toBe(1);
    expect(compareSemver('1.2.0', '1.10.0')).toBe(-1);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
  });

  it('enforces strict HTTPS Hostico origin pinning for APK URLs', () => {
    expect(isValidApkUrl(APK_LATEST_URL)).toBe(true);
    expect(isValidApkUrl('http://candela.qualiadept.eu/downloads/candela-latest.apk')).toBe(false);
    expect(isValidApkUrl('https://evil.example.com/downloads/candela-latest.apk')).toBe(false);
    expect(isValidApkUrl('https://candela.qualiadept.eu/downloads/not-an-apk.exe')).toBe(false);
  });

  it('detects newer version or higher buildNumber', () => {
    const base = {
      version: '0.1.0',
      buildNumber: 12,
      apkUrl: APK_LATEST_URL,
      releasedAt: '2026-12-05T21:00:00Z',
    };
    expect(isUpdateAvailable('0.1.0', 11, base)).toBe(true);
    expect(isUpdateAvailable('0.1.0', 12, base)).toBe(false);
    expect(isUpdateAvailable('0.0.9', 99, base)).toBe(true);
    expect(isUpdateAvailable('0.2.0', 1, base)).toBe(false);
  });

  it('handles available update, rejected untrusted URL, and offline errors safely', async () => {
    const mockFetchAvailable = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        version: '9.9.9',
        buildNumber: 999,
        apkUrl: APK_LATEST_URL,
        releasedAt: '2026-12-05T21:00:00Z',
      }),
    });
    const res1 = await checkForAppUpdate(mockFetchAvailable as unknown as typeof fetch);
    expect(res1.status).toBe('available');
    expect(res1.manifest?.version).toBe('9.9.9');

    const mockFetchUntrusted = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        version: '9.9.9',
        buildNumber: 999,
        apkUrl: 'https://attacker.tld/malware.apk',
        releasedAt: '2026-12-05T21:00:00Z',
      }),
    });
    const res2 = await checkForAppUpdate(mockFetchUntrusted as unknown as typeof fetch);
    expect(res2.status).toBe('offline');

    const mockFetchOffline = vi.fn().mockRejectedValue(new Error('Network down'));
    const res3 = await checkForAppUpdate(mockFetchOffline as unknown as typeof fetch);
    expect(res3.status).toBe('offline');
  });

  it('keeps a real release note, drops the old generic one and caps long text', async () => {
    expect(cleanReleaseNotes('  Textul se poate\n mări  în toată aplicația. ')).toBe(
      'Textul se poate mări în toată aplicația.'
    );
    expect(cleanReleaseNotes('Cea mai nouă versiune Candela')).toBeUndefined();
    expect(cleanReleaseNotes('   ')).toBeUndefined();
    expect(cleanReleaseNotes(42)).toBeUndefined();
    const long = cleanReleaseNotes('a'.repeat(MAX_RELEASE_NOTES_LENGTH + 50));
    expect(long).toHaveLength(MAX_RELEASE_NOTES_LENGTH);
    expect(long?.endsWith('…')).toBe(true);

    const withNote = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        version: '9.9.9',
        buildNumber: 999,
        apkUrl: APK_LATEST_URL,
        releasedAt: '2026-12-29T09:00:00Z',
        notes: 'Anunțul de actualizare spune ce s-a schimbat.',
      }),
    });
    const res = await checkForAppUpdate(withNote as unknown as typeof fetch);
    expect(res.status).toBe('available');
    expect(res.manifest?.notes).toBe('Anunțul de actualizare spune ce s-a schimbat.');
  });
});
