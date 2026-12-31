import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Every visible control must be at least 44x44 CSS px (WCAG 2.5.5, PROJECT_CONTEXT.md section 1):
// buttons, links, tabs, <summary>, and the form fields (text boxes, date/time pickers, selects, text areas).
// A checkbox or radio inside a <label> is measured by its label, which is what the finger hits.
// Elements inside a collapsed <details> and hidden file inputs have no box and are skipped.
async function smallTapTargets(page: Page): Promise<string[]> {
  return page.locator('#root').evaluate((root) =>
    Array.from(
      root.querySelectorAll<HTMLElement>(
        'button, a[href], [role="tab"], summary, input:not([type="hidden"]), select, textarea'
      )
    )
      .map((el) => {
        const type = el instanceof HTMLInputElement ? el.type : '';
        const target =
          (type === 'checkbox' || type === 'radio') && el.closest('label') ? el.closest('label')! : el;
        const r = target.getBoundingClientRect();
        const name = (
          el.getAttribute('aria-label') ||
          el.innerText ||
          el.getAttribute('placeholder') ||
          `${el.tagName}${type ? `[${type}]` : ''}`
        )
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, 40);
        return { name, w: r.width, h: r.height };
      })
      .filter((t) => t.w > 0 && t.h > 0 && (t.w < 43.5 || t.h < 43.5))
      .map((t) => `${t.name} (${Math.round(t.w)}x${Math.round(t.h)})`)
  );
}

// George's decision (29 Dec 2026, item 10): at 150% on a 360-375 px phone the 7 columns of Calendar lunar leave each
// day cell just under 44 px wide (43.5 px on 360 px since 2.6.34), accepted rather than another layout. Only those
// cells are let through, and only when they are at least 42 px wide and 44 px tall: any other small target still fails.
const CALENDAR_DAY_CELL = /^(Luni|Marți|Miercuri|Joi|Vineri|Sâmbătă|Duminică), \d{1,2} [a-z]+ \d{4}/;
function withoutAcceptedDayCells(targets: string[]): string[] {
  return targets.filter((target) => {
    const size = /\((\d+)x(\d+)\)$/.exec(target);
    return !(CALENDAR_DAY_CELL.test(target) && size && Number(size[1]) >= 42 && Number(size[2]) >= 44);
  });
}

// Anything wider than the screen (outside a horizontal scroller) means sideways scrolling or clipped text.
async function horizontalOverflow(page: Page): Promise<string[]> {
  return page.locator('#root').evaluate((root) => {
    const limit = Math.max(document.documentElement.clientWidth, window.innerWidth) + 1;
    const inHorizontalScroller = (el: Element) => {
      for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
        const overflowX = getComputedStyle(p).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') return true;
      }
      return false;
    };
    return Array.from(root.querySelectorAll('*'))
      .filter((el) => !(el instanceof SVGElement))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > limit && !inHorizontalScroller(el);
      })
      .slice(0, 5)
      .map((el) => {
        const text = ((el as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30);
        return `${el.tagName.toLowerCase()} "${text}" right=${Math.round(el.getBoundingClientRect().right)}`;
      });
  });
}

// Anything that sticks out of its card by more than 1 px. On a 360 px phone with large text a button or a
// title block too wide for its row pokes out of the rounded box it sits in (or is clipped by it) even when
// the page itself doesn't scroll sideways. The card is the nearest rounded box with a border or a
// background; things inside a horizontal scroller and positioned overlays are skipped.
async function cardOverflow(page: Page): Promise<string[]> {
  return page.locator('#root').evaluate((root) => {
    const isCard = (el: Element) => {
      const style = getComputedStyle(el);
      const background = style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';
      return parseFloat(style.borderTopLeftRadius) >= 6 && (parseFloat(style.borderLeftWidth) > 0 || background);
    };
    const inHorizontalScroller = (el: Element) => {
      for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
        const overflowX = getComputedStyle(p).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') return true;
      }
      return false;
    };
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()} "${((el as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
    const found: string[] = [];
    for (const el of Array.from(root.querySelectorAll('*'))) {
      if (el instanceof SVGElement) continue;
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.position === 'absolute' || style.position === 'fixed') continue;
      if (inHorizontalScroller(el)) continue;
      let card = el.parentElement;
      while (card && card !== root && !isCard(card)) card = card.parentElement;
      if (!card || card === root) continue;
      const cardBox = card.getBoundingClientRect();
      const past = Math.max(box.right - cardBox.right, cardBox.left - box.left);
      if (past > 1) found.push(`${describe(el)} ${Math.round(past)} px past ${describe(card)}`);
      if (found.length === 5) break;
    }
    return found;
  });
}

// Every screen of Mai multe, by the start of its row title in the menu
const MORE_SCREENS = [
  'Pravila Zilnică',
  'Pomelnic',
  'Ghid de Spovedanie',
  'Jurnal Duhovnicesc',
  'Radio Ortodox',
  'Rugăciuni & Psaltire Audio',
  'Onomastici',
  'Calculator Parastas',
  'Zile în care nu se fac nunți',
  'Harta Mănăstirilor',
  'Dicționar Ortodox',
  'Setări, Biblie',
];

// Two Bible bookmarks for the bookmarks screen: one with the longest book name and a note, saved on the
// 1914 text, and one from the 1988 text whose verse moved (the notice and the "probably verse ..." line)
const BOOKMARKS_KEY = 'candela_bible_bookmarks_v1';
const SEEDED_BOOKMARKS = {
  version: 1,
  data: [
    {
      id: '2-petru:1:19',
      bookId: '2-petru',
      bookName: 'Epistola a II-a sobornicească a lui Petru',
      chapter: 1,
      verse: 19,
      text: 'Și avem cuvântul proorocesc mai întărit, la care bine faceți luând aminte.',
      createdAt: '2027-01-02T09:00:00.000Z',
      note: 'De citit în fiecare dimineață, înainte de rugăciune',
    },
    {
      id: 'ioil:3:1',
      bookId: 'ioil',
      bookName: 'Ioil',
      chapter: 3,
      verse: 1,
      text: 'Și după aceasta, voi turna Duhul Meu peste tot trupul.',
      createdAt: '2026-12-21T09:00:00.000Z',
    },
  ],
};

// Saved data for the large-text test on the screens that show it (item 21): long names and notes, a name day
// and a parastas date on the fixed test day, a Spovedanie PIN (1234) with items checked, journal entries and
// saved/visited monasteries. Keys and envelopes as in src/services/localStore.ts and pilgrimageStore.ts.
const SAVED_DATA_DAY = new Date('2027-08-16T10:00:00'); // Sfinții Martiri Brâncoveni, the longest feast title
const PIN_1234_HASH = '5eb402d5ee4bf3dd32fb947b129781400734bf1606a17c9f5b790c2bd135d322'; // SHA-256 of candela-pin-v1:1234
const SAVED_DATA: Record<string, unknown> = {
  candela_pomelnic_v1: {
    version: 1,
    data: [
      {
        id: 'pom-1',
        name: 'Arhimandritul Teofil cu toată obștea mănăstirii',
        note: 'pentru sănătate, mântuire și ajutor în toate, cu toată familia',
        group: 'vii',
        order: 0,
      },
      { id: 'pom-2', name: 'Maria', group: 'vii', order: 1 },
      { id: 'pom-3', name: 'Constantin-Alexandru', note: 'bunicul, cu tot neamul', group: 'adormiti', order: 0 },
    ],
  },
  candela_confession_v1: {
    version: 1,
    data: {
      checkedIds: ['d1', 'a2', 's2'],
      customNotes: 'De spus duhovnicului: neliniștea din ultimele săptămâni și grija pentru familie.',
      pinHash: PIN_1234_HASH,
      updatedAt: '2027-08-15T10:00:00.000Z',
    },
  },
  candela_onomastici_v1: {
    version: 1,
    data: [
      {
        id: 'ono-1',
        personName: 'Mama Elena-Alexandra Constantinescu',
        saintName: 'Sfinții Martiri Brâncoveni',
        monthDay: '08-16',
      },
      { id: 'ono-2', personName: 'Nicu', saintName: 'Sfântul Ierarh Nicolae', monthDay: '12-06' },
    ],
  },
  candela_parastas_v1: {
    version: 1,
    data: [
      { id: 'par-1', personName: 'Ioan-Constantin Popescu-Vlădescu (tata)', passingDate: '2027-07-07' },
      { id: 'par-2', personName: 'Maria', passingDate: '2020-03-02' },
    ],
  },
  candela_journal_v1: [
    {
      id: 'jur-1',
      createdAt: '2027-08-15T08:00:00.000Z',
      dateLabel: 'duminică, 15 august 2027',
      tag: 'Cuvânt de folos',
      title: 'Gânduri după Sfânta Liturghie de la Mănăstirea Sihăstria Putnei',
      content:
        'Părintele a spus că smerenia începe cu recunoștința pentru lucrurile mici. Am stat mult la icoana Maicii Domnului.',
    },
    {
      id: 'jur-2',
      createdAt: '2027-08-14T08:00:00.000Z',
      dateLabel: 'sâmbătă, 14 august 2027',
      tag: 'Recunoștință',
      title: '',
      content: 'Mulțumesc pentru familie.',
    },
  ],
  candela_pilgrimage_v1: {
    'manastirea-pestera-sf-andrei': { bookmarked: true, visited: true },
    'manastirea-putna': { bookmarked: true, visited: false },
    'manastirea-voronet': { bookmarked: false, visited: true },
  },
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function openMoreScreen(page: Page, title: string): Promise<void> {
  // The bottom-bar tab (every sub-screen also has a back button called "Mai multe")
  await page
    .getByRole('navigation', { name: 'Navigare principală' })
    .getByRole('button', { name: 'Mai multe', exact: true })
    .click();
  const menuHeading = page.getByRole('heading', { name: 'Rugăciune personală' });
  await expect(menuHeading).toBeVisible();
  await page.getByRole('button', { name: new RegExp(`^${escapeRegExp(title)}`) }).click();
  await expect(menuHeading).toBeHidden();
}

// The screens that show saved data (item 21), at 137,5% and then 150%: Azi on the longest feast with a name day,
// Pomelnic (both lists, editing a name), Spovedanie with a PIN (locked, unlocked, PIN options), Jurnal, Onomastici,
// Parastas, Harta with a monastery selected, the reader's audio bar with its controls, search, the Rugăciuni &
// Psaltire Audio player and the radio bar.
// `at` names the width in the messages ("at 360 px"). Call it first on a fresh page whose viewport is already set:
// it refuses https, fixes the clock, seeds the data and opens the app.
async function checkSavedDataScreens(page: Page, at: string): Promise<void> {
  // Nothing leaves the test machine: the radio streams (and anything else on https) are refused
  await page.context().route(/^https:\/\//, (route) => route.abort());
  await page.clock.setFixedTime(SAVED_DATA_DAY);
  // Set once, before the app starts (a later reload keeps what the app saved)
  await page.addInitScript((data) => {
    for (const [key, value] of Object.entries(data)) {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    }
  }, SAVED_DATA);
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  const bigger = page.getByRole('button', { name: 'Text mai mare în aplicație' });
  const backToList = page.getByRole('button', { name: 'Înapoi la listă' });
  let clicks = 0;

  // On 2.6.31 at 360 px: the reader's audio bar while a prayer plays stuck out of its card and the screen
  // already at 100% (Controale 70 px, up to 218 px at 150%), the player's previous/next buttons 29-62 px,
  // Anulează while editing a Pomelnic name 9/42 px and the map's OSM link 9 px at 150%.
  // On 2.6.33, at every width: the Parastas delete buttons 28 px (21 px next to a long name), the audio bar's
  // parts and Redare continuă 36 px tall and its time line 8 px, the radio volume 8-12 px and its site link 20-30 px.
  // On 2.6.34, at every width: the Rugăciuni & Psaltire Audio player's time slider 8-12 px and the part buttons under
  // each prayer in its list 36-43 px (its 1x button, 35 px wide at 100% only, is pinned in AudioPlayerControls.test.tsx)
  for (const [label, steps] of [
    ['137,5%', 3],
    ['150%', 4],
  ] as const) {
    const checkScreen = async (name: string) => {
      const where = `${name} ${at} and ${label}, with saved data`;
      expect(await smallTapTargets(page), `${where}: tap targets under 44x44 px`).toEqual([]);
      expect(await horizontalOverflow(page), `${where}: wider than the screen`).toEqual([]);
      expect(await cardOverflow(page), `${where}: sticks out of its card`).toEqual([]);
    };

    await page.getByRole('button', { name: 'Setări', exact: true }).click();
    for (; clicks < steps; clicks++) await bigger.click();
    await expect(page.getByText(`Text în toată aplicația (${label})`)).toBeVisible();

    // Azi on the day of the longest feast title, with today's name day
    await nav.getByRole('button', { name: 'Azi', exact: true }).click();
    await page.getByRole('tab', { name: 'Ziua', exact: true }).click();
    await expect(page.getByText('Mama Elena-Alexandra Constantinescu')).toBeVisible();
    await checkScreen('Azi');

    await openMoreScreen(page, 'Pomelnic');
    await expect(page.getByText('Arhimandritul Teofil cu toată obștea mănăstirii')).toBeVisible();
    await checkScreen('Pomelnic, Vii');
    await page.getByRole('button', { name: 'Editează Arhimandritul Teofil cu toată obștea mănăstirii' }).click();
    await expect(page.getByRole('button', { name: 'Salvează', exact: true })).toBeVisible();
    await checkScreen('Pomelnic, editing a name');
    await page.getByRole('button', { name: 'Anulează', exact: true }).click();
    await page.getByRole('tab', { name: /^Adormiți/ }).click();
    await expect(page.getByText('Constantin-Alexandru')).toBeVisible();
    await checkScreen('Pomelnic, Adormiți');

    await openMoreScreen(page, 'Ghid de Spovedanie');
    await expect(page.getByRole('heading', { name: 'Ghid de Spovedanie protejat' })).toBeVisible();
    await checkScreen('Ghid de Spovedanie, locked');
    // A password box has no textbox role, so find it by its label
    await page.getByLabel('Cod PIN din 4 cifre').fill('1234');
    await page.getByRole('button', { name: 'Deblochează', exact: true }).click();
    await expect(page.getByRole('button', { name: 'PIN activ', exact: true })).toBeVisible();
    await checkScreen('Ghid de Spovedanie, PIN set');
    await page.getByRole('button', { name: 'PIN activ', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Blochează acum', exact: true })).toBeVisible();
    await checkScreen('Ghid de Spovedanie, PIN options');

    await openMoreScreen(page, 'Jurnal Duhovnicesc');
    await expect(page.getByText('Gânduri după Sfânta Liturghie de la Mănăstirea Sihăstria Putnei')).toBeVisible();
    await checkScreen('Jurnal Duhovnicesc');

    await openMoreScreen(page, 'Onomastici');
    await expect(page.getByText('Astăzi! La mulți ani!')).toBeVisible();
    await checkScreen('Onomastici');

    await openMoreScreen(page, 'Calculator Parastas');
    await expect(page.getByText('Ioan-Constantin Popescu-Vlădescu (tata)').first()).toBeVisible();
    await checkScreen('Calculator Parastas');

    await openMoreScreen(page, 'Harta Mănăstirilor');
    await page.getByRole('button', { name: /^Mănăstirea Peștera Sfântului Apostol Andrei/ }).first().click();
    await expect(page.getByRole('link', { name: 'OSM' })).toBeVisible();
    await checkScreen('Harta Mănăstirilor, a monastery selected');

    // The reader's audio bar while a sung prayer in 7 parts "plays" (there are no MP3s here, so it stops
    // with an error, but the time line, the parts and Controale stay, as on a phone)
    await nav.getByRole('button', { name: 'Rugăciuni', exact: true }).click();
    await page.getByRole('button', { name: /^Paraclisul Preasfintei Născătoare de Dumnezeu/ }).first().click();
    await expect(backToList).toBeVisible();
    await page
      .getByRole('group', { name: 'Stil audio rugăciune' })
      .getByRole('button', { name: 'Cântat', exact: true })
      .click();
    await page.getByRole('button', { name: /^Ascultă .*\(Cântat\)$/ }).click();
    await page.getByRole('button', { name: 'Controale', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Înapoi 15 secunde' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Redare continuă/ })).toBeVisible();
    await checkScreen('Paraclis, audio bar with its controls');
    await backToList.click();
    await expect(page.getByRole('searchbox').first()).toBeVisible();

    await page.getByRole('button', { name: 'Căutare globală', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Căutare globală' }).fill('sfântul');
    await expect(page.getByRole('region', { name: /^Sfinți/ })).toBeVisible();
    await checkScreen('Căutare globală, many results');
    await page.getByRole('button', { name: 'Închide căutarea' }).click();
    await expect(page.getByRole('searchbox', { name: 'Căutare globală' })).toBeHidden();

    // The Rugăciuni & Psaltire Audio player while the sung Paraclis (7 parts) "plays": there are no MP3s here either,
    // so it stops with an error, but the player stays with its time line, speeds and sleep timer
    await openMoreScreen(page, 'Rugăciuni & Psaltire Audio');
    await page
      .getByRole('group', { name: 'Stil redare audio' })
      .getByRole('button', { name: 'Cântat', exact: true })
      .click();
    await page.getByRole('button', { name: /^Paraclisul Preasfintei Născătoare de Dumnezeu/ }).first().click();
    const audioPlayer = page.getByRole('region', { name: 'Player audio activ' });
    await expect(audioPlayer.getByRole('slider', { name: 'Progres audio' })).toBeVisible();
    await expect(audioPlayer.getByRole('button', { name: '1x', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: /^Părțile pentru Paraclisul/ })).toBeVisible();
    await checkScreen('Rugăciuni & Psaltire Audio, a prayer playing');

    // Last, and closed again: the radio bar sits above the bottom bar on every screen
    await openMoreScreen(page, 'Radio Ortodox');
    await page.getByRole('button', { name: 'Ascultă Radio Trinitas', exact: true }).click();
    const radioBar = page.getByRole('region', { name: 'Player Radio Ortodox' });
    await expect(radioBar).toBeVisible();
    await checkScreen('Radio Ortodox, a station on');
    await radioBar.getByRole('button', { name: 'Închide player radio' }).click();
    await expect(radioBar).toBeHidden();
  }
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

  test('Calendar lunar on 360 and 375 px phones at 100%: day cells and month controls >= 44x44px; Sunday readings label not clipped', async ({
    page,
  }) => {
    // A fixed Sunday with no feast title, so the readings card says "Lecturi de Duminică"
    await page.clock.setFixedTime(new Date('2027-01-03T10:00:00'));
    await page.goto('/');
    const dayTab = page.getByRole('tab', { name: 'Ziua', exact: true });
    const monthTab = page.getByRole('tab', { name: 'Calendar lunar', exact: true });
    const nextMonth = page.getByRole('button', { name: 'Luna următoare' });
    // The month header's "Azi" (only shown for another month); the bottom bar also has an "Azi" button
    const backToThisMonth = page.getByRole('main').getByRole('button', { name: 'Azi', exact: true });

    for (const width of [360, 375]) {
      await page.setViewportSize({ width, height: 780 });

      await dayTab.click();
      const occasion = page.getByText('Lecturi de Duminică', { exact: true });
      await expect(occasion).toBeVisible();
      const clipped = await occasion.evaluate((el) => {
        const card = el.closest('section')!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return el.scrollWidth > el.clientWidth + 1 || box.left < card.left || box.right > card.right;
      });
      expect(clipped, `"Lecturi de Duminică" cut off at ${width} px`).toBe(false);

      await monthTab.click();
      await expect(nextMonth).toBeVisible();
      expect(await smallTapTargets(page), `Calendar lunar at ${width} px`).toEqual([]);
      expect(await horizontalOverflow(page), `Calendar lunar at ${width} px`).toEqual([]);

      await nextMonth.click();
      await expect(backToThisMonth).toBeVisible();
      expect(await smallTapTargets(page), `Calendar lunar, next month, at ${width} px`).toEqual([]);
      await backToThisMonth.click();
      await expect(backToThisMonth).toBeHidden();
    }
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

  test('every Mai multe screen: text boxes, selects, date pickers and buttons are full-size targets', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    for (const title of MORE_SCREENS) {
      await openMoreScreen(page, title);
      expect(await smallTapTargets(page), title).toEqual([]);
    }
  });

  test('A−/A+ for the whole app: at the largest size (150%) nothing scrolls sideways or sticks out of its card and every target stays >= 44x44px, Bible chapters, bookmarks and Cuprins included', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const rootFontSize = () =>
      page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));

    // Two bookmarks for the Semne de carte screen (set once, before the app starts; the reload below keeps them)
    await page.addInitScript(
      ([key, value]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      },
      [BOOKMARKS_KEY, JSON.stringify(SEEDED_BOOKMARKS)]
    );
    await page.goto('/');
    const baseSize = await rootFontSize();
    await page.getByRole('button', { name: 'Setări', exact: true }).click();
    const bigger = page.getByRole('button', { name: 'Text mai mare în aplicație' });
    for (let i = 0; i < 4; i++) await bigger.click();
    await expect(bigger).toBeDisabled();
    await expect(page.getByText('Text în toată aplicația (150%)')).toBeVisible();
    expect(await rootFontSize()).toBeCloseTo(baseSize * 1.5, 1);

    // The choice is kept after a reload
    await page.reload();
    await expect.poll(rootFontSize).toBeCloseTo(baseSize * 1.5, 1);

    // On this profile's own screen (desktop 1280 px, Pixel 5 393 px); the 360 px tests below cover the narrowest phone
    const checkScreen = async (name: string) => {
      expect(await smallTapTargets(page), `${name} at 150%`).toEqual([]);
      expect(await horizontalOverflow(page), `${name} at 150%`).toEqual([]);
      expect(await cardOverflow(page), `${name} at 150%: sticks out of its card`).toEqual([]);
    };

    await checkScreen('Azi');
    await page.getByRole('tab', { name: 'Calendar lunar', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Luna următoare' })).toBeVisible();
    await checkScreen('Calendar lunar');
    await page.getByRole('button', { name: 'Luna următoare' }).click();
    await expect(page.getByRole('main').getByRole('button', { name: 'Azi', exact: true })).toBeVisible();
    await checkScreen('Calendar lunar, next month');
    await page.getByRole('button', { name: 'Rugăciuni', exact: true }).click();
    await expect(page.getByRole('searchbox').first()).toBeVisible();
    await checkScreen('Rugăciuni');

    await page.getByRole('button', { name: /Rânduiala Rugăciunilor Dimineții/ }).first().click();
    await expect(page.getByRole('button', { name: 'Înapoi la listă' })).toBeVisible();
    await checkScreen('Rânduiala Rugăciunilor Dimineții');
    // With the table of contents open (2 columns on desktop, 1 on a phone)
    await page.getByText(/^Cuprins \(\d+ (de )?secțiuni\)$/).click();
    await expect(page.locator('#root details[open] a[href^="#reader-sec-"]').first()).toBeVisible();
    await checkScreen('Rânduiala, Cuprins open');
    // The sticky reader toolbar stays below the (now taller) header once the text scrolls under it
    await page.locator('[id^="reader-sec-"]').last().scrollIntoViewIfNeeded();
    const headerBox = await page.locator('header').first().boundingBox();
    const toolbarBox = await page.getByRole('group', { name: 'Unelte de citire' }).boundingBox();
    expect(headerBox).not.toBeNull();
    expect(toolbarBox).not.toBeNull();
    expect(toolbarBox!.y, 'reader toolbar top vs header bottom').toBeGreaterThanOrEqual(
      headerBox!.y + headerBox!.height - 1
    );
    await page.getByRole('button', { name: 'Opțiuni' }).click();
    await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeVisible();
    await checkScreen('Rânduiala, Opțiuni');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();
    await checkScreen('Biblie');
    // Matei's chapter grid (7 columns on desktop, 5 on a phone), Matei 2 with its footer and the bookmarks screen.
    // Measured on live 2.6.32 at 1280 and 393 px with 137,5% and 150%: nothing past the screen or a card. This check
    // then found a one-line verse of Matei 2 on desktop to be a 32 px tap target (its row's padding sat outside the button)
    // Anchored: after Matei 2 the Continuă lectura card also names Matei
    await page.getByRole('button', { name: /^Sfânta Evanghelie după Matei/ }).click();
    await expect(page.getByRole('button', { name: '2', exact: true })).toBeVisible();
    await checkScreen('Matei, chapters');
    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Alte capitole' }).getByRole('button')).toHaveCount(2);
    await expect(page.getByRole('status').filter({ hasText: 'Se încarcă' })).toHaveCount(0);
    await checkScreen('Matei 2');
    await page.getByRole('button', { name: 'Înapoi la listă' }).click();
    await page.getByRole('button', { name: 'Cărți', exact: true }).click();
    await page.getByRole('button', { name: /^Semne de carte \(2\)/ }).click();
    await expect(page.getByRole('heading', { name: 'Semne de carte și Notițe' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Deschide Ioil/ })).toBeVisible();
    await checkScreen('Semne de carte');
    await page.getByRole('button', { name: 'Înapoi la Biblie' }).click();
    await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();

    await page.getByRole('button', { name: 'Mai multe', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Rugăciune personală' })).toBeVisible();
    await checkScreen('Mai multe');
    for (const title of MORE_SCREENS) {
      await openMoreScreen(page, title);
      await checkScreen(title);
    }

    await page.getByRole('button', { name: 'Căutare globală', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Căutare globală' }).fill('ioan');
    await expect(page.getByRole('region', { name: /^Biblie/ })).toBeVisible();
    await checkScreen('Căutare globală');
  });

  test('a 360 px phone at 150%: Setări and the Bible chapter buttons wrap to another row instead of sticking out', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Setări', exact: true }).click();
    const bigger = page.getByRole('button', { name: 'Text mai mare în aplicație' });
    for (let i = 0; i < 4; i++) await bigger.click();
    await expect(page.getByText('Text în toată aplicația (150%)')).toBeVisible();
    // On 2.6.29 the Notificare zilnică offline badge and time box stuck out of Setări here by 52-60 px
    expect(await horizontalOverflow(page), 'Setări at 360 px and 150%').toEqual([]);
    expect(await smallTapTargets(page), 'Setări at 360 px and 150%').toEqual([]);

    // Matei 2: "Cap. 1" and "Cap. 3", an ordinary pair (on 2.6.29 it was 14.5 px too wide for its row here)
    await page.getByRole('button', { name: 'Biblie', exact: true }).click();
    await page.getByRole('button', { name: /Sfânta Evanghelie după Matei/ }).click();
    await page.getByRole('button', { name: '2', exact: true }).click();
    const nav = page.getByRole('navigation', { name: 'Alte capitole' });
    await expect(nav.getByRole('button')).toHaveCount(2);
    await expect(page.getByRole('status').filter({ hasText: 'Se încarcă' })).toHaveCount(0);

    const box = await nav.evaluate((el) => {
      const n = el.getBoundingClientRect();
      return {
        left: n.left,
        right: n.right,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        buttons: Array.from(el.querySelectorAll('button')).map((b) => {
          const r = b.getBoundingClientRect();
          return { left: r.left, right: r.right, height: r.height };
        }),
      };
    });
    expect(box.scrollWidth, 'chapter buttons wider than their row').toBeLessThanOrEqual(box.clientWidth);
    box.buttons.forEach((b, i) => {
      expect(b.left, `button ${i + 1} left edge`).toBeGreaterThanOrEqual(box.left - 0.5);
      expect(b.right, `button ${i + 1} right edge`).toBeLessThanOrEqual(box.right + 0.5);
      expect(b.height, `button ${i + 1} height`).toBeGreaterThanOrEqual(43.5);
    });
    // The next chapter stays on the right, also when it has a row of its own
    expect(box.buttons[1].right, 'next button on the right').toBeGreaterThan(box.right - 1);
  });

  test('a 360 px phone at 137,5% and 150%: no screen is wider than the phone, nothing sticks out of its card and every target is >= 44x44px', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    // Set once, before the app starts (a later reload keeps what the app saved)
    await page.addInitScript(
      ([key, value]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value);
      },
      [BOOKMARKS_KEY, JSON.stringify(SEEDED_BOOKMARKS)]
    );
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navigare principală' });
    const bigger = page.getByRole('button', { name: 'Text mai mare în aplicație' });
    const backToList = page.getByRole('button', { name: 'Înapoi la listă' });
    let clicks = 0;

    // 137,5% = 3 steps up from 100%, 150% = 4 (on 2.6.30 at 150%: Distribuie on Azi, the Pomelnic and
    // Spovedanie top bars, the Jurnal and Harta titles, the map legend and two Setări labels stuck out;
    // on 2.6.33 the Calendar lunar day cells were 43 px wide at 137,5% and Matei's chapter buttons 43 / 41 px)
    for (const [label, steps] of [
      ['137,5%', 3],
      ['150%', 4],
    ] as const) {
      const checkScreen = async (name: string) => {
        const where = `${name} at 360 px and ${label}`;
        const small = await smallTapTargets(page);
        expect(
          label === '150%' && name.startsWith('Calendar lunar') ? withoutAcceptedDayCells(small) : small,
          `${where}: tap targets under 44x44 px`
        ).toEqual([]);
        expect(await horizontalOverflow(page), `${where}: wider than the screen`).toEqual([]);
        expect(await cardOverflow(page), `${where}: sticks out of its card`).toEqual([]);
      };

      await page.getByRole('button', { name: 'Setări', exact: true }).click();
      for (; clicks < steps; clicks++) await bigger.click();
      await expect(page.getByText(`Text în toată aplicația (${label})`)).toBeVisible();
      await checkScreen('Setări');

      await nav.getByRole('button', { name: 'Azi', exact: true }).click();
      await page.getByRole('tab', { name: 'Ziua', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Distribuie cuvântul de folos ca imagine' })).toBeVisible();
      await checkScreen('Azi');
      await page.getByRole('tab', { name: 'Calendar lunar', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Luna următoare' })).toBeVisible();
      await checkScreen('Calendar lunar');
      await page.getByRole('button', { name: 'Luna următoare' }).click();
      const backToThisMonth = page.getByRole('main').getByRole('button', { name: 'Azi', exact: true });
      await expect(backToThisMonth).toBeVisible();
      await checkScreen('Calendar lunar, next month');
      await backToThisMonth.click();
      await page.getByRole('tab', { name: 'Ziua', exact: true }).click();

      await nav.getByRole('button', { name: 'Rugăciuni', exact: true }).click();
      await expect(page.getByRole('searchbox').first()).toBeVisible();
      await checkScreen('Rugăciuni');
      await page.getByRole('button', { name: /Rânduiala Rugăciunilor Dimineții/ }).first().click();
      await expect(backToList).toBeVisible();
      await checkScreen('Rânduiala Rugăciunilor Dimineții');
      await page.getByRole('button', { name: 'Opțiuni' }).click();
      await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeVisible();
      await checkScreen('Rânduiala, Opțiuni');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('region', { name: 'Opțiuni de citire' })).toBeHidden();
      await backToList.click();
      await expect(page.getByRole('searchbox').first()).toBeVisible();

      await nav.getByRole('button', { name: 'Biblie', exact: true }).click();
      await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();
      await checkScreen('Biblie');
      // Anchored: from the second size on, the Continuă lectura card also names Matei
      await page.getByRole('button', { name: /^Sfânta Evanghelie după Matei/ }).click();
      await expect(page.getByRole('button', { name: '2', exact: true })).toBeVisible();
      await checkScreen('Matei, chapters');
      await page.getByRole('button', { name: '2', exact: true }).click();
      await expect(page.getByRole('navigation', { name: 'Alte capitole' }).getByRole('button')).toHaveCount(2);
      await expect(page.getByRole('status').filter({ hasText: 'Se încarcă' })).toHaveCount(0);
      await checkScreen('Matei 2');
      await backToList.click();
      await page.getByRole('button', { name: 'Cărți', exact: true }).click();
      await page.getByRole('button', { name: /^Semne de carte \(2\)/ }).click();
      await expect(page.getByRole('heading', { name: 'Semne de carte și Notițe' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Deschide Ioil/ })).toBeVisible();
      await checkScreen('Semne de carte');
      await page.getByRole('button', { name: 'Înapoi la Biblie' }).click();
      await expect(page.getByRole('tab', { name: 'Noul Testament' })).toBeVisible();

      await nav.getByRole('button', { name: 'Mai multe', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Rugăciune personală' })).toBeVisible();
      await checkScreen('Mai multe');
      for (const title of MORE_SCREENS) {
        await openMoreScreen(page, title);
        await checkScreen(title);
      }

      await page.getByRole('button', { name: 'Căutare globală', exact: true }).click();
      await page.getByRole('searchbox', { name: 'Căutare globală' }).fill('ioan');
      await expect(page.getByRole('region', { name: /^Biblie/ })).toBeVisible();
      await checkScreen('Căutare globală');
      await page.getByRole('button', { name: 'Închide căutarea' }).click();
      await expect(page.getByRole('searchbox', { name: 'Căutare globală' })).toBeHidden();
    }
  });

  test('a 360 px phone at 137,5% and 150% with saved data: Pomelnic, Spovedanie with a PIN, Jurnal, Onomastici, Parastas, Harta, the radio and audio bars, search (targets >= 44x44px)', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 360, height: 740 });
    await checkSavedDataScreens(page, 'at 360 px');
  });

  test('desktop (1280 px) and Pixel 5 (393 px) at 137,5% and 150% with saved data: no screen is wider than the screen, nothing sticks out of its card and every target is >= 44x44px', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    // Each profile at its own width (the desktop one has the sm: layouts). Measured on live 2.6.32 before this test
    // was added: nothing past the screen or a card on either width, at 137,5% or 150%. Tap targets measured on 2.6.33
    // at 1280 and 393 px: the same small ones as at 360 px (Parastas, the audio bar, the radio), fixed in 2.6.34
    const width = page.viewportSize()!.width;
    await checkSavedDataScreens(page, `at ${width} px`);
  });
});
