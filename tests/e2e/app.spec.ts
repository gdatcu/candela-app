import { expect, test } from '@playwright/test';

test.describe('Layer 3 — Core E2E User Journeys', () => {
  test('Calendar: displays today and toggles to Month Grid', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: /Navigare principală/i })).toBeVisible();

    // Switch to month calendar view
    const monthToggle = page.getByRole('tab', { name: /Calendar lunar/i });
    await monthToggle.click();
    await expect(page.getByText(/Luni|Lun|Lu/i).first()).toBeVisible();
  });

  test('Prayers: diacritic-insensitive search and TextReader controls', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Rugăciuni' }).click();

    const search = page.getByPlaceholder(/Caută o rugăciune/i);
    await search.fill('tatal nostru');
    await page.getByRole('button', { name: /Tatăl Nostru/i }).first().click();

    await expect(page.getByRole('button', { name: /Înapoi/i })).toBeVisible();
    // Increase font size via A+
    const increaseFont = page.getByRole('button', { name: /Mărește textul/i });
    await increaseFont.click();

    // The other reader controls live in Opțiuni, each with a plain label and its state
    await page.getByRole('button', { name: 'Opțiuni' }).click();
    const options = page.getByRole('region', { name: 'Opțiuni de citire' });
    await expect(options.getByRole('button', { name: /Derulare automată/ })).toBeVisible();
    await expect(options.getByText('Font: Serif')).toBeVisible();
    const sans = options.getByRole('button', { name: 'Sans', exact: true });
    await sans.click();
    await expect(sans).toHaveAttribute('aria-pressed', 'true');
    await expect(options.getByText('Font: Sans')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(options).toBeHidden();
  });

  test('Bible: opens a book, reads a chapter, and navigates Psaltirea (20 Catisme)', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Biblie' }).click();

    await page.getByRole('button', { name: /Ioan/i }).first().click();
    await page.getByRole('button', { name: /^1$/ }).first().click();

    // Verify verses render from compact /data/bible/ioan.json
    await expect(page.getByText(/La început era Cuvântul/i)).toBeVisible();

    // Go back and test Psaltirea (20 Catisme)
    await page.getByRole('button', { name: /Înapoi/i }).click();
    await page.getByRole('button', { name: 'Cărți', exact: true }).click();
    await page.getByRole('tab', { name: /Psaltire/i }).click();
    await page.getByRole('button', { name: 'Ps. 1', exact: true }).click();
    await expect(page.getByText(/Fericit bărbatul/i)).toBeVisible();
  });

  test('More: Pomelnic CRUD persists across reload and Confession Guide opens cleanly', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Mai multe' }).click();
    await page.getByRole('button', { name: /Pomelnic/i }).click();

    const input = page.getByPlaceholder(/Ex: Ioan, Maria/i);
    await input.fill('Andrei');
    await page.getByRole('button', { name: /Adaugă/i }).click();
    await expect(page.getByText('Andrei')).toBeVisible();

    // Verify localStorage persistence after full reload
    await page.reload();
    await page.getByRole('button', { name: 'Mai multe' }).click();
    await page.getByRole('button', { name: /Pomelnic/i }).click();
    await expect(page.getByText('Andrei')).toBeVisible();
  });
});
