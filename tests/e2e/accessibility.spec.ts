import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Layer 3 — Accessibility & Elderly UX Checks', () => {
  test('has zero critical or serious WCAG violations in Pergament and Nocturn themes', async ({
    page,
  }) => {
    await page.goto('/');

    // Check Pergament (Light)
    const lightScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const lightSevere = lightScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(lightSevere, JSON.stringify(lightSevere, null, 2)).toEqual([]);

    // Switch to Nocturn (Dark) and allow CSS color transition (150ms) to settle
    await page.getByRole('button', { name: /Comută la tema/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);
    const darkScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const darkSevere = darkScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(darkSevere, JSON.stringify(darkSevere, null, 2)).toEqual([]);
  });

  test('never disables pinch-to-zoom and enforces >= 44x44px primary nav tap targets', async ({
    page,
  }) => {
    await page.goto('/');

    const viewport = await page
      .locator('meta[name="viewport"]')
      .getAttribute('content');
    expect(viewport ?? '').not.toMatch(/user-scalable\s*=\s*no/i);
    expect(viewport ?? '').not.toMatch(/maximum-scale\s*=\s*1(\.0)?\b/i);

    const navButtons = page.locator('nav[aria-label="Navigare principală"] button');
    const count = await navButtons.count();
    expect(count).toBe(4);

    for (let i = 0; i < count; i++) {
      const box = await navButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });
});
