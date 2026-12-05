import { strict as assert } from 'node:assert';

async function switchToCapacitorWebView(): Promise<void> {
  await browser.waitUntil(
    async () => {
      const contexts = (await browser.getContexts()) as string[];
      return contexts.some((ctx) => ctx.includes('WEBVIEW_eu.qualiadept.candela'));
    },
    {
      timeout: 30_000,
      timeoutMsg: 'Capacitor WebView context did not appear within 30s',
    }
  );

  const contexts = (await browser.getContexts()) as string[];
  const webview = contexts.find((ctx) => ctx.includes('WEBVIEW_eu.qualiadept.candela'));
  assert.ok(webview, 'Expected WEBVIEW_eu.qualiadept.candela context');
  await browser.switchContext(webview);
}

describe('Layer 5 — Candela Android APK (Appium + Capacitor WebView)', () => {
  it('launches offline, navigates all 4 tabs, and persists Pomelnic across app restart', async () => {
    await switchToCapacitorWebView();

    const nav = await $('nav[aria-label="Navigare principală"]');
    await nav.waitForDisplayed({ timeout: 15_000 });

    // Navigate to Rugăciuni
    const prayersTab = await $('button=Rugăciuni');
    await prayersTab.click();
    const searchInput = await $('input[type="search"]');
    await searchInput.waitForDisplayed({ timeout: 10_000 });

    // Navigate to Biblie
    const bibleTab = await $('button=Biblie');
    await bibleTab.click();

    // Navigate to Mai multe -> Pomelnic and add a name
    const moreTab = await $('button=Mai multe');
    await moreTab.click();

    const pomelnicCard = await $('button*=Pomelnic');
    await pomelnicCard.waitForDisplayed({ timeout: 10_000 });
    await pomelnicCard.click();

    const nameInput = await $('input[placeholder*="Ioan"]');
    await nameInput.waitForDisplayed({ timeout: 10_000 });
    await nameInput.setValue('Vasile');

    const addBtn = await $('button*=Adaugă');
    await addBtn.click();

    const savedEntry = await $("//*[contains(text(), 'Vasile')]");
    await savedEntry.waitForDisplayed({ timeout: 10_000 });

    // Allow Android WebView to flush localStorage to disk before force-stopping
    await browser.pause(1000);

    // Terminate and relaunch app to verify on-device persistence
    await browser.switchContext('NATIVE_APP');
    await browser.terminateApp('eu.qualiadept.candela');
    await browser.activateApp('eu.qualiadept.candela');
    await switchToCapacitorWebView();

    const moreAfter = await $('button=Mai multe');
    await moreAfter.waitForDisplayed({ timeout: 15_000 });
    await moreAfter.click();

    const pomelnicAfter = await $('button*=Pomelnic');
    await pomelnicAfter.waitForDisplayed({ timeout: 15_000 });
    await pomelnicAfter.click();

    const persistedEntry = await $("//*[contains(text(), 'Vasile')]");
    await persistedEntry.waitForDisplayed({ timeout: 15_000 });
    assert.equal(await persistedEntry.isDisplayed(), true);
  });
});
