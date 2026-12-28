import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { applyThemeColor, THEME_COLORS } from './themeColors';

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');

describe('theme colours', () => {
  afterEach(() => {
    document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  });

  it('match the Tailwind backgrounds, index.html and the PWA manifest', () => {
    const tailwind = read('tailwind.config.js');
    expect(tailwind).toMatch(new RegExp(`pergament: \\{\\s*bg: '${THEME_COLORS.pergament}'`));
    expect(tailwind).toMatch(new RegExp(`nocturn: \\{\\s*bg: '${THEME_COLORS.nocturn}'`));

    const html = read('index.html');
    expect(html).toContain(`<meta name="theme-color" content="${THEME_COLORS.pergament}"`);
    expect(html).toContain(`<meta name="theme-color" content="${THEME_COLORS.nocturn}"`);

    const vite = read('vite.config.ts');
    expect(vite).toContain(`theme_color: '${THEME_COLORS.pergament}'`);
    expect(vite).toContain(`background_color: '${THEME_COLORS.pergament}'`);
  });

  it('sets every theme-color tag to the theme chosen in the app', () => {
    for (const media of ['(prefers-color-scheme: light)', '(prefers-color-scheme: dark)']) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.setAttribute('media', media);
      document.head.appendChild(meta);
    }
    const contents = () =>
      Array.from(document.head.querySelectorAll('meta[name="theme-color"]')).map((m) =>
        m.getAttribute('content')
      );

    applyThemeColor('nocturn');
    expect(contents()).toEqual([THEME_COLORS.nocturn, THEME_COLORS.nocturn]);
    applyThemeColor('pergament');
    expect(contents()).toEqual([THEME_COLORS.pergament, THEME_COLORS.pergament]);
  });
});
