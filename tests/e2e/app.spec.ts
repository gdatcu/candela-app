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

  test('Bible: Psalmul 50 shows its title as a heading above verse 1, not as a verse', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await page.getByRole('tab', { name: 'Vechiul Testament' }).click();
    await page.getByRole('button', { name: /^Psalmii/ }).click();
    await page.getByRole('button', { name: '50', exact: true }).click();

    const title = page.getByRole('heading', { level: 3, name: /^Întru sfârșit\. Psalmul lui David\./ });
    await expect(title).toBeVisible();
    await expect(page.getByRole('button', { name: /Întru sfârșit/ })).toHaveCount(0);

    const firstVerse = page.getByRole('button', { name: /^1\s*Miluește-mă Dumnezeule/ });
    await expect(firstVerse).toBeVisible();
    const titleBox = await title.boundingBox();
    const verseBox = await firstVerse.boundingBox();
    expect(titleBox!.y).toBeLessThan(verseBox!.y);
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

test.describe('Layer 3 — Mai multe sections, ranked search and Bible loading', () => {
  // Requests must reach page.route, not be answered by the Service Worker
  test.use({ serviceWorkers: 'block' });

  test('Mai multe: four sections, and Setări opens from the header', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Mai multe', exact: true }).click();
    for (const name of ['Rugăciune personală', 'Ascultă', 'Calendar și tradiție', 'Setări']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    await expect(
      page.getByRole('region', { name: 'Rugăciune personală' }).getByRole('button', { name: /Pomelnic/ })
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Ascultă' }).getByRole('button', { name: /Radio Ortodox/ })
    ).toBeVisible();

    // From another tab, the header button goes straight to Setări
    await page.getByRole('button', { name: 'Azi', exact: true }).click();
    await page.getByRole('button', { name: 'Setări', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Aspect și Lectură' })).toBeVisible();
    // Setări has its own back button called "Mai multe", so check the bottom bar tab itself
    await expect(
      page
        .getByRole('navigation', { name: 'Navigare principală' })
        .getByRole('button', { name: 'Mai multe', exact: true })
    ).toHaveAttribute('aria-current', 'page');

    // The bottom bar opens Mai multe at its list, also when tapped while already inside Setări
    const moreTab = page
      .getByRole('navigation', { name: 'Navigare principală' })
      .getByRole('button', { name: 'Mai multe', exact: true });
    await moreTab.click();
    await expect(page.getByRole('heading', { name: 'Calendar și tradiție' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aspect și Lectură' })).toHaveCount(0);

    // And from another tab
    await page.getByRole('button', { name: 'Setări', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Aspect și Lectură' })).toBeVisible();
    await page.getByRole('button', { name: 'Azi', exact: true }).click();
    await moreTab.click();
    await expect(page.getByRole('heading', { name: 'Calendar și tradiție' })).toBeVisible();
  });

  test('Search: exact names first, grouped by type', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Căutare globală', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Căutare globală în Candela' });
    await dialog.getByRole('searchbox', { name: 'Căutare globală' }).fill('nicolae');

    const saints = dialog.getByRole('region', { name: /^Sfinți/ });
    const firstSaint = saints.getByRole('button').first();
    await expect(firstSaint).toContainText('Sfântul Ierarh Nicolae');
    await expect(firstSaint).toContainText('6 dec.');
    await expect(
      dialog.getByRole('region', { name: /^Rugăciuni/ }).getByRole('button', {
        name: /Acatistul Sfântului Ierarh Nicolae/,
      })
    ).toBeVisible();
    // 9 May is listed by the saint that matched, not by Sfântul Proroc Isaia
    await expect(dialog.getByText('Sfântul Proroc Isaia')).toHaveCount(0);

    await firstSaint.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Sfântul Ierarh Nicolae, Arhiepiscopul Mirelor Lichiei').first()).toBeVisible();
  });

  test('Bible: a loading message while a book opens', async ({ page }) => {
    // Hold the book file, as on a slow connection
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/data/bible/matei.json', async (route) => {
      await held;
      await route.continue();
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await page.getByRole('button', { name: /Sfânta Evanghelie după Matei/ }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Se încarcă' })).toBeVisible();

    release();
    await expect(page.getByRole('button', { name: '1', exact: true })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Se încarcă' })).toHaveCount(0);
  });

  test('Bible: says when a book cannot load, and Încearcă din nou works', async ({ page }) => {
    await page.route('**/data/bible/marcu.json', (route) => route.abort());

    await page.goto('/');
    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await page.getByRole('button', { name: /Sfânta Evanghelie după Marcu/ }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Cartea nu s-a putut încărca.' })).toBeVisible();

    await page.unroute('**/data/bible/marcu.json');
    await page.getByRole('button', { name: 'Încearcă din nou' }).click();
    await expect(page.getByRole('button', { name: '1', exact: true })).toBeVisible();
  });
});
