import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { changelogSection, releaseProblems } from '../../scripts/release.mjs';

// The same helpers CI uses for downloads/version.json and the GitHub Release (scripts/release.mjs)
const ROOT_DIR = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
const version: string = JSON.parse(read('package.json')).version;
const notes: Record<string, string> = JSON.parse(read('src/data/release-notes.json'));
const changelog = read('CHANGELOG.md');

const newerFirst = (a: string, b: string) => {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pb[i] - pa[i];
  return 0;
};

describe('Layer 4 — Release notes (update prompt and GitHub Release)', () => {
  it('the version in package.json has a Romanian note and a CHANGELOG section', () => {
    expect(releaseProblems(version, notes, changelog)).toEqual([]);
    expect(changelogSection(changelog, version).length).toBeGreaterThan(20);
  });

  it('every note is short plain Romanian with comma-below ș and ț', () => {
    for (const [v, note] of Object.entries(notes)) {
      expect(v, 'version key').toMatch(/^\d+\.\d+\.\d+$/);
      expect(note.length, v).toBeGreaterThanOrEqual(20);
      expect(note.length, v).toBeLessThanOrEqual(300);
      expect(note, `${v}: cedilla ş/ţ instead of ș/ț`).not.toMatch(/[şţŞŢ]/);
      expect(note, `${v}: markup`).not.toMatch(/[<>]/);
      expect(note, `${v}: spaces at the ends`).toBe(note.trim());
    }
  });

  it('notes are newest first, start with the current version, and each has a CHANGELOG section', () => {
    const versions = Object.keys(notes);
    expect(versions[0]).toBe(version);
    expect([...versions].sort(newerFirst)).toEqual(versions);
    for (const v of versions) expect(changelogSection(changelog, v), v).not.toBe('');
  });

  it('reads one CHANGELOG section up to the next heading', () => {
    const text = '# Changelog\n\n## 1.2.0 (1 Jan 2027)\n- B\n\n## 1.1.0 (1 Jan 2027)\n### Notes\n- A\n';
    expect(changelogSection(text, '1.2.0')).toBe('- B');
    expect(changelogSection(text, '1.1.0')).toBe('### Notes\n- A');
    expect(changelogSection(text, '1.1')).toBe('');
    expect(releaseProblems('9.9.9', {}, text)).toHaveLength(2);
    expect(releaseProblems('1.2.0', { '1.2.0': '  ' }, text)).toHaveLength(1);
  });
});
