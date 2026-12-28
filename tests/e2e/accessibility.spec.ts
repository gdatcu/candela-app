import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Every visible control must be at least 44x44 CSS px (WCAG 2.5.5, PROJECT_CONTEXT.md section 1).
// Elements inside a collapsed <details> have no box and are skipped.
async function smallTapTargets(page: Page): Promise<string[]> {
  return page.locator('#root').evaluate((root) =>
    Array.from(root.querySelectorAll<HTMLElement>('button, a[href], [role="tab"], summary'))
      .map((el) => {
        const r = el.getBoundingClientRect();
        const name = (el.getAttribute('aria-label') || el.innerText || el.tagName)
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, 40);
        return { name, w: r.width, h: r.height };
      })
      .filter((t) => t.w > 0 && t.h > 0 && (t.w < 43.5 || t.h < 43.5))
      .map((t) => `${t.name} (${Math.round(t.w)}x${Math.round(t.h)})`)
  );
}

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

  test('keeps every tap target >= 44x44px on Azi, Rugăciuni, the reader, Biblie and Mai multe', async ({
    page,
  }) => {
    await page.goto('/');
    expect(await smallTapTargets(page), 'Azi').toEqual([]);

    await page.getByRole('button', { name: 'Rugăciuni', exact: true }).click();
    await expect(page.getByRole('searchbox').first()).toBeVisible();
    expect(await smallTapTargets(page), 'Rugăciuni').toEqual([]);

    await page.getByRole('button', { name: /Rânduiala Rugăciunilor Dimineții/ }).first().click();
    await expect(page.getByRole('button', { name: 'Înapoi la listă' })).toBeVisible();
    // Open the table of contents so its links are measured too
    await page.getByText(/^Cuprins \(\d+ (de )?secțiuni\)$/).click();
    await expect(page.locator('#root details[open] a[href^="#reader-sec-"]').first()).toBeVisible();
    expect(await smallTapTargets(page), 'Rânduiala Rugăciunilor Dimineții').toEqual([]);

    // The reader toolbar is one row of 44 px controls (it used to take two rows, ~240 px on a phone)
    const toolbarRow = await page.getByRole('group', { name: 'Unelte de citire' }).boundingBox();
    expect(toolbarRow).not.toBeNull();
    expect(toolbarRow!.height, 'reader toolbar row height').toBeLessThanOrEqual(52);

    // Everything in the Opțiuni panel is a full-size target with no serious WCAG issue
    await page.getByRole('button', { name: 'Opțiuni' }).click();
    await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeVisible();
    expect(await smallTapTargets(page), 'Rânduiala, Opțiuni').toEqual([]);
    const optionsScan = await new AxeBuilder({ page })
      .include('#reader-options')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const optionsSevere = optionsScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(optionsSevere, JSON.stringify(optionsSevere, null, 2)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeHidden();

    // Same panel scan in Nocturn: switch with the header button (the only theme switch), then reopen
    await page.getByRole('button', { name: /Comută la tema/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Opțiuni' }).click();
    await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeVisible();
    await page.waitForTimeout(300);
    const nocturnOptionsScan = await new AxeBuilder({ page })
      .include('#reader-options')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const nocturnOptionsSevere = nocturnOptionsScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(nocturnOptionsSevere, JSON.stringify(nocturnOptionsSevere, null, 2)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeHidden();

    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();
    expect(await smallTapTargets(page), 'Biblie').toEqual([]);

    await page.getByRole('button', { name: 'Mai multe', exact: true }).click();
    await expect(page.getByRole('button', { name: /Pomelnic/ }).first()).toBeVisible();
    expect(await smallTapTargets(page), 'Mai multe').toEqual([]);
  });

  test('Mai multe sections and grouped search results: full-size targets, no serious WCAG issue', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Mai multe', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Rugăciune personală' })).toBeVisible();
    const moreScan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const moreSevere = moreScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(moreSevere, JSON.stringify(moreSevere, null, 2)).toEqual([]);

    await page.getByRole('button', { name: 'Căutare globală', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Căutare globală' }).fill('ioan');
    await expect(page.getByRole('region', { name: /^Biblie/ })).toBeVisible();
    expect(await smallTapTargets(page), 'Căutare globală').toEqual([]);
    const searchScan = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const searchSevere = searchScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(searchSevere, JSON.stringify(searchSevere, null, 2)).toEqual([]);
  });
});
