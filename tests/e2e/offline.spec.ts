import { expect, test } from '@playwright/test';

test.describe('Layer 3 — Offline-First PWA Verification', () => {
  test('registers Service Worker and stays 100% functional when offline', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    // Wait for Service Worker to register and take control
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swReady).toBe(true);

    // Reload once so the active Service Worker controls the page
    await page.reload();
    await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();

    // Go completely offline
    await context.setOffline(true);

    // Reload while offline and verify core tabs still render from precache
    await page.reload();
    await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();

    await page.getByRole('button', { name: 'Rugăciuni' }).click();
    await expect(page.getByPlaceholder(/Caută o rugăciune/i)).toBeVisible();

    await page.getByRole('button', { name: 'Biblie' }).click();
    await expect(page.getByText(/Noul Testament/i)).toBeVisible();

    await page.getByRole('button', { name: 'Mai multe' }).click();
    await expect(page.getByText('Pomelnic')).toBeVisible();

    await context.setOffline(false);
  });
});
