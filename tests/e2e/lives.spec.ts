import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Item 27: the full life of the day's saint, opened from Azi, read in the prayers' reader, and still there offline.
const JANUARY_DAY = new Date('2027-01-17T09:00:00');

test.describe('Layer 3 — Saints\u2019 lives', () => {
  test('Azi opens the full life, the reader passes axe with 44 px targets, and it works offline after one visit', async ({
    page,
    context,
  }) => {
    await page.clock.setFixedTime(JANUARY_DAY);
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Reload once so the Service Worker controls the page (and so caches the month's file)
    await page.reload();

    await expect(page.getByText('Sfântul Cuvios Antonie cel Mare').first()).toBeVisible();
    await page.getByRole('button', { name: 'Citește viețile sfinților' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /Antonie cel Mare/ })).toBeVisible();
    // 17 January tells two calendar lines: both are named under the title, each linked to its part
    const contents = page.getByRole('navigation', { name: 'Sfinții din această pagină' });
    await expect(contents.getByRole('link')).toHaveCount(2);
    await contents.getByRole('link', { name: 'Sfântul Cuvios Antonie cel Nou din Veria' }).click();
    await expect(page.getByRole('heading', { level: 3, name: /Antonie cel Nou din Veria/ }).first()).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Semnalează o greșeală' })).toHaveAttribute(
      'href',
      /^https:\/\/github\.com\/gdatcu\/candela-app\/issues\/new\?/
    );

    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const severe = axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(severe, JSON.stringify(severe.map((v) => `${v.id}: ${v.nodes.length}`))).toEqual([]);
    const small = await page.locator('#root').evaluate((root) =>
      Array.from(root.querySelectorAll<HTMLElement>('button, a[href], summary'))
        .map((el) => ({ name: (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40), r: el.getBoundingClientRect() }))
        .filter((t) => t.r.width > 0 && t.r.height > 0 && (t.r.width < 43.5 || t.r.height < 43.5))
        .map((t) => `${t.name} (${Math.round(t.r.width)}x${Math.round(t.r.height)})`)
    );
    expect(small).toEqual([]);

    await page.getByRole('button', { name: 'Înapoi la listă' }).click();
    await expect(page.getByRole('button', { name: 'Citește viețile sfinților' })).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: 'Citește viețile sfinților' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /Antonie cel Mare/ })).toBeVisible();
    await context.setOffline(false);
  });
});
