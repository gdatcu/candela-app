import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Bookmarks saved on the 1988 Bible (before 2.6.24) whose verse has another number in the 1914 text
const BOOKMARKS_KEY = 'candela_bible_bookmarks_v1';
const NOTICE_KEY = 'candela_bible_1914_notice_v1';
const OLD_BOOKMARKS = {
  version: 1,
  data: [
    {
      id: 'facerea:8:22',
      bookId: 'facerea',
      bookName: 'Facerea (Geneza)',
      chapter: 8,
      verse: 22,
      text: 'Cât va fi pământul, semănatul și seceratul nu vor înceta.',
      createdAt: '2026-12-20T09:00:00.000Z',
    },
    {
      id: 'ioil:3:1',
      bookId: 'ioil',
      bookName: 'Ioil',
      chapter: 3,
      verse: 1,
      text: 'Și după aceasta, voi turna Duhul Meu peste tot trupul.',
      createdAt: '2026-12-21T09:00:00.000Z',
      note: 'Pentru Rusalii',
    },
  ],
};

// Same rule as tests/e2e/accessibility.spec.ts: every visible control at least 44x44 CSS px
async function smallTapTargets(page: Page): Promise<string[]> {
  return page.locator('#root').evaluate((root) =>
    Array.from(root.querySelectorAll<HTMLElement>('button, a[href], [role="tab"], summary, input, select, textarea'))
      .map((el) => {
        const r = el.getBoundingClientRect();
        const name = (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 40);
        return { name, w: r.width, h: r.height };
      })
      .filter((t) => t.w > 0 && t.h > 0 && (t.w < 43.5 || t.h < 43.5))
      .map((t) => `${t.name} (${Math.round(t.w)}x${Math.round(t.h)})`)
  );
}

// Scoped to what this change adds: the notice, and the bookmark cards with their new line
async function severeViolations(page: Page, selector: string) {
  const scan = await new AxeBuilder({ page }).include(selector).withTags(['wcag2a', 'wcag2aa']).analyze();
  return scan.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

const notice = (page: Page) => page.getByRole('region', { name: 'Semne de carte din ediția anterioară' });

test.describe('Layer 3 — Bookmarks from the 1988 Bible after the switch to 1914', () => {
  // The reloads below stand for app starts; keep the Service Worker out of the way
  test.use({ serviceWorkers: 'block' });

  test('a one-time notice, a line under each moved bookmark, full-size targets, no serious WCAG issue', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [BOOKMARKS_KEY, JSON.stringify(OLD_BOOKMARKS)]
    );
    await page.reload();

    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await expect(notice(page)).toBeVisible();
    await expect(notice(page)).toContainText('2 semne de carte salvate înainte pot arăta acum alt verset');
    expect(await smallTapTargets(page), 'Biblie with the notice').toEqual([]);
    const light = await severeViolations(page, 'section[aria-labelledby="bible-edition-notice-title"]');
    expect(light, JSON.stringify(light, null, 2)).toEqual([]);

    await page.getByRole('button', { name: 'Vezi semnele de carte' }).click();
    await expect(page.getByRole('heading', { name: 'Semne de carte și Notițe' })).toBeVisible();
    await expect(page.getByText('În ediția 1914, versetul este probabil Facerea (Geneza) 8:21.')).toBeVisible();
    await expect(page.getByText('În ediția 1914, versetul este probabil Ioil 2:28.')).toBeVisible();
    expect(await smallTapTargets(page), 'Semne de carte').toEqual([]);
    const list = await severeViolations(page, 'article');
    expect(list, JSON.stringify(list, null, 2)).toEqual([]);

    await page.getByRole('button', { name: /Comută la tema/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);
    const dark = await severeViolations(page, 'article');
    expect(dark, JSON.stringify(dark, null, 2)).toEqual([]);

    // Deschide goes to the chapter where the verse is now (Ioil 2 in the 1914 text)
    await page.getByRole('button', { name: 'Deschide Ioil 2:28' }).click();
    await expect(page.getByText('Capitolul 2', { exact: true })).toBeVisible();

    // Seen once: not again after a restart, but the bookmarks are unchanged
    expect(await page.evaluate((key) => localStorage.getItem(key), NOTICE_KEY)).toBe('closed');
    await page.reload();
    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    const stored = await page.evaluate((key) => localStorage.getItem(key), BOOKMARKS_KEY);
    expect(JSON.parse(stored ?? '{}')).toEqual(OLD_BOOKMARKS);
  });
});
