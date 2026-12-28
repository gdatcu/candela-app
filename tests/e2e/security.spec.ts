import { expect, test } from '@playwright/test';

// Only the local test server: fonts are self-hosted, so no third-party origin is allowed.
const ALLOWED_EXTERNAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

test.describe('Layer 4 — Runtime Security & Zero-Tracking Privacy', () => {
  test('makes zero outbound requests to analytics, trackers, or unauthorized origins', async ({
    page,
  }) => {
    const unauthorized: string[] = [];

    page.on('request', (req) => {
      try {
        const url = new URL(req.url());
        if (url.protocol === 'data:' || url.protocol === 'blob:') return;
        if (!ALLOWED_EXTERNAL_HOSTS.has(url.hostname)) {
          unauthorized.push(req.url());
        }
      } catch {
        // ignore non-standard URLs
      }
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Rugăciuni' }).click();
    await page.getByRole('button', { name: 'Biblie' }).click();
    await page.getByRole('button', { name: 'Mai multe' }).click();

    expect(unauthorized, `Unauthorized outbound requests: ${unauthorized.join(', ')}`).toEqual([]);
  });

  test('loads Inter, Lora and Playfair Display from the app itself, Romanian letters included', async ({
    page,
  }) => {
    const fontRequests: string[] = [];
    page.on('request', (req) => {
      if (req.resourceType() === 'font') fontRequests.push(req.url());
    });

    await page.goto('/');
    const loaded = await page.evaluate(async () => {
      const sample = 'Rugăciuni Îndreptar Știință Țară';
      const fonts = [
        '400 16px Inter',
        '600 16px Lora',
        'italic 400 16px Lora',
        '600 16px "Playfair Display"',
        'italic 500 16px "Playfair Display"',
      ];
      const results = await Promise.all(fonts.map((font) => document.fonts.load(font, sample)));
      return results.map((faces) => faces.length > 0 && faces.every((face) => face.status === 'loaded'));
    });
    expect(loaded).toEqual([true, true, true, true, true]);

    const appOrigin = new URL(page.url()).origin;
    expect(fontRequests.length).toBeGreaterThan(0);
    for (const url of fontRequests) {
      expect(new URL(url).origin, `Font loaded from another origin: ${url}`).toBe(appOrigin);
    }
  });

  test('neutralizes XSS payloads entered into Pomelnic and persists safely as text', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Mai multe' }).click();
    await page.getByRole('button', { name: /Pomelnic/i }).click();

    const payload = '<img src=x onerror="window.__xssTriggered=true">';
    await page.getByPlaceholder(/Ex: Ioan, Maria/i).fill(payload);
    await page.getByRole('button', { name: /Adaugă/i }).click();

    await expect(page.getByText(payload)).toBeVisible();
    const xssTriggered = await page.evaluate(() => Boolean((window as unknown as { __xssTriggered?: boolean }).__xssTriggered));
    expect(xssTriggered).toBe(false);
  });

  test('recovers cleanly from corrupted localStorage without crashing', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('candela_preferences_v1', '{corrupted');
      localStorage.setItem('candela_pomelnic_v1', 'not-json');
      localStorage.setItem('candela_confession_v1', '{{{');
    });

    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto('/');
    await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
