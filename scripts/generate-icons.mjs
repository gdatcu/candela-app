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

    // Generate Android Splash Screen (1080x1920)
    const splashPage = await browser.newPage({
      viewport: { width: 1080, height: 1920 },
      deviceScaleFactor: 1,
    });
    await splashPage.setContent(`<!doctype html>
      <html>
        <body style="margin:0;width:1080px;height:1920px;background:radial-gradient(circle at 50% 42%, #FFFDF8 0%, #FAF6EE 58%, #EFE6D5 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Georgia,serif;">
          ${svgContent.replace('<svg ', '<svg width="320" height="320" ')}
          <div style="margin-top:44px;font-size:74px;font-weight:600;color:#1F1B16;letter-spacing:1px;">Candela</div>
          <div style="margin-top:16px;font-size:28px;color:#665C4E;font-family:system-ui,sans-serif;">Calendar Ortodox • Rugăciuni • Biblie</div>
        </body>
      </html>`);
    await splashPage.screenshot({
      path: path.join(PUBLIC_DIR, 'splash.png'),
    });
    await splashPage.close();
    console.log('Generated public/splash.png (1080x1920)');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
