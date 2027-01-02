import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '../..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts') && !entry.name.endsWith('.test.tsx')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Layer 4 — Static Security & Privacy Policy Checks', () => {
  it('contains zero dangerous DOM/JS sinks in src/', () => {
    const files = walkFiles(SRC_DIR);
    expect(files.length).toBeGreaterThan(10);

    const forbiddenPatterns: { name: string; regex: RegExp }[] = [
      { name: 'dangerouslySetInnerHTML', regex: /dangerouslySetInnerHTML/ },
      { name: 'eval()', regex: /\beval\s*\(/ },
      { name: 'new Function()', regex: /new\s+Function\s*\(/ },
      { name: 'innerHTML assignment', regex: /\.innerHTML\s*=/ },
      { name: 'document.write()', regex: /document\.write\s*\(/ },
      { name: 'analytics/tracking SDK', regex: /(gtag\(|google-analytics|googletagmanager|facebook\.net|mixpanel|amplitude|sentry\.io)/i },
    ];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(ROOT_DIR, file);
      for (const { name, regex } of forbiddenPatterns) {
        expect(content, `Forbidden pattern "${name}" found in ${rel}`).not.toMatch(regex);
      }
    }
  });

  it('enforces strict security headers in public/.htaccess', () => {
    const htaccess = fs.readFileSync(path.join(ROOT_DIR, 'public/.htaccess'), 'utf8');
    expect(htaccess).toContain('X-Content-Type-Options "nosniff"');
    expect(htaccess).toContain('X-Frame-Options "DENY"');
    expect(htaccess).toContain('Referrer-Policy "no-referrer"');
    expect(htaccess).toContain('Content-Security-Policy');
    expect(htaccess).toContain("default-src 'self'");
    expect(htaccess).toContain("frame-ancestors 'none'");
    expect(htaccess).toMatch(/Strict-Transport-Security "max-age=\d{8,}/);
  });

  it('sends nothing to third-party font services and never allows CORS from any origin', () => {
    const htaccess = fs.readFileSync(path.join(ROOT_DIR, 'public/.htaccess'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    const fontsCss = fs.readFileSync(path.join(SRC_DIR, 'fonts.css'), 'utf8');
    const sources: Array<[string, string]> = [
      ['public/.htaccess', htaccess],
      ['index.html', html],
      ['vite.config.ts', viteConfig],
      ['src/fonts.css', fontsCss],
    ];
    for (const [name, content] of sources) {
      expect(content, `Google Fonts reference in ${name}`).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    }
    expect(htaccess).not.toMatch(/Access-Control-Allow-Origin\s+["']?\*/);
  });

  it('always revalidates the saints\u2019 lives, so a corrected month reaches every browser at once', () => {
    const htaccess = fs.readFileSync(path.join(ROOT_DIR, 'public/.htaccess'), 'utf8');
    const rule = htaccess.match(/<FilesMatch "([^"]+)">\s*\n\s*Header always set Cache-Control "no-cache"\s*\n\s*<\/FilesMatch>/);
    expect(rule, 'no-cache rule for data/lives/MM.json').not.toBeNull();
    const pattern = new RegExp(rule![1]);
    for (const dir of ['public/data/lives', 'public/data/history']) {
      const files = fs.readdirSync(path.join(ROOT_DIR, dir));
      expect(files.length, dir).toBeGreaterThan(0);
      for (const file of files) expect(pattern.test(file), `${dir}/${file}`).toBe(true);
    }
    for (const other of ['version.json', 'index.html', 'sw.js', 'manifest.webmanifest', 'audio-manifest.json', '13.json']) {
      expect(pattern.test(other), other).toBe(false);
    }
  });

  it('the CI artifact keeps dist/.htaccess so the headers really reach the server', () => {
    const workflow = fs.readFileSync(path.join(ROOT_DIR, '.github/workflows/release-pipeline.yml'), 'utf8');
    const steps = workflow.split(/\n\s*- name:/);
    const upload = steps.filter((s) => s.includes('upload-artifact') && s.includes('name: candela-web-dist'));
    expect(upload).toHaveLength(1);
    expect(upload[0]).toMatch(/^\s*include-hidden-files:\s*true\b/m);
  });

  it('never precaches .htaccess in the Service Worker (Apache answers 403 and the install fails)', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    const includeAssets = viteConfig.match(/includeAssets:\s*\[([\s\S]*?)\]/);
    expect(includeAssets).not.toBeNull();
    expect(includeAssets![1]).not.toMatch(/['"]\.htaccess['"]/);
  });

  it('every self-hosted font in src/fonts.css exists in public/fonts/', () => {
    const css = fs.readFileSync(path.join(SRC_DIR, 'fonts.css'), 'utf8');
    const urls = [...css.matchAll(/url\('(\/fonts\/[^']+\.woff2)'\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThanOrEqual(10);
    for (const url of urls) {
      expect(fs.existsSync(path.join(ROOT_DIR, 'public', url)), `Missing font file public${url}`).toBe(true);
    }
  });

  it('index.html viewport never blocks pinch-to-zoom (accessibility rule)', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    expect(html).not.toMatch(/user-scalable\s*=\s*no/i);
    expect(html).not.toMatch(/maximum-scale\s*=\s*1(\.0)?\b/i);
  });
});
