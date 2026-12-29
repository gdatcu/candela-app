import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// The build under test carries the version from package.json, which is the newest note's version
const notes: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'src/data/release-notes.json'), 'utf8')
);
const version = Object.keys(notes)[0];
const WHATS_NEW_KEY = 'candela_whats_new_v1';

const card = (page: Page) =>
  page.getByRole('status', { name: `Ce este nou în versiunea ${version}` });

async function startApp(page: Page): Promise<void> {
  await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();
}

async function severeViolations(page: Page) {
  const scan = await new AxeBuilder({ page })
    .include('[role="status"]')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  return scan.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Layer 3 — Ce este nou after a silent web update', () => {
  // The reloads below stand for app starts; keep the Service Worker out of the way
  test.use({ serviceWorkers: 'block' });

  test('not on a new install; once after an update, until it is closed', async ({ page }) => {
    await page.goto('/');
    await startApp(page);
    await expect(page.getByText(/Ce este nou în versiunea/)).toHaveCount(0);
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), WHATS_NEW_KEY)).toBe(version);

    await page.reload();
    await startApp(page);
    await expect(page.getByText(/Ce este nou în versiunea/)).toHaveCount(0);

    // A newer version arrived silently: this device last ran an older one
    await page.evaluate((key) => localStorage.setItem(key, '2.6.0'), WHATS_NEW_KEY);
    await page.reload();
    await expect(card(page)).toBeVisible();
    await expect(card(page)).toContainText(notes[version]);

    const close = page.getByRole('button', { name: 'Închide anunțul Ce este nou' });
    const box = await close.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await close.click();
    await expect(card(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), WHATS_NEW_KEY)).toBe(version);

    await page.reload();
    await startApp(page);
    await expect(card(page)).toHaveCount(0);
  });

  test('also after updating from a version without the card; no serious WCAG issue in both themes', async ({
    page,
  }) => {
    await page.goto('/');
    await startApp(page);
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), WHATS_NEW_KEY)).toBe(version);
    // Saved preferences but no version stored: installed before 2.6.27
    await page.evaluate((key) => localStorage.removeItem(key), WHATS_NEW_KEY);
    await page.reload();
    await expect(card(page)).toBeVisible();

    const light = await severeViolations(page);
    expect(light, JSON.stringify(light, null, 2)).toEqual([]);

    await page.getByRole('button', { name: /Comută la tema/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);
    const dark = await severeViolations(page);
    expect(dark, JSON.stringify(dark, null, 2)).toEqual([]);
  });
});
