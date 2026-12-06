import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const svgContent = fs.readFileSync(path.join(PUBLIC_DIR, 'icon.svg'), 'utf8');

// Full-bleed maskable SVG (safe-zone padded at ~78% on solid #FAF6EE background)
const innerSvg = svgContent
  .replace(/<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="512" height="512" rx="112"[^>]*\/>/, '');

const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" fill="#FAF6EE" />
  <g transform="translate(56, 56) scale(0.78125)">
    ${innerSvg}
  </g>
</svg>`;

const TARGETS = [
  { file: 'favicon-32x32.png', size: 32, svg: svgContent },
  { file: 'apple-touch-icon.png', size: 180, svg: maskableSvg },
  { file: 'icon-192.png', size: 192, svg: svgContent },
  { file: 'icon-512.png', size: 512, svg: svgContent },
  { file: 'icon-512-maskable.png', size: 512, svg: maskableSvg },
];

async function main() {
  const browser = await chromium.launch();
  try {
    for (const target of TARGETS) {
      const page = await browser.newPage({
        viewport: { width: target.size, height: target.size },
        deviceScaleFactor: 1,
      });
      await page.setContent(
        `<!doctype html><html><body style="margin:0;padding:0;background:transparent;overflow:hidden;width:${target.size}px;height:${target.size}px;">${target.svg.replace(
          '<svg ',
          `<svg width="${target.size}" height="${target.size}" `
        )}</body></html>`
      );
      await page.screenshot({
        path: path.join(PUBLIC_DIR, target.file),
        omitBackground: true,
      });
      await page.close();
      console.log(`Generated public/${target.file} (${target.size}x${target.size})`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
