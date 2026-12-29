import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APP_ORIGIN,
  catalogFiles,
  liveProblems,
  manifestEntry,
  manifestProblems,
  upsertEntries,
} from '../../scripts/audio-manifest.mjs';

// The MP3s are served from Hostico, outside git. src/data/audio-manifest.json records each one
// (name, bytes, SHA-256); scripts/audio-manifest.mjs is what the deploy runs to check them live.
const ROOT_DIR = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
const manifest: { file: string; bytes: number; sha256: string }[] = JSON.parse(read('src/data/audio-manifest.json'));
const catalog = JSON.parse(read('src/data/audio-prayers.json'));

const headers = (values: Record<string, string>) => ({
  get: (name: string) => values[name.toLowerCase()] ?? null,
});
const entry = { file: 'tatal-nostru-citit.mp3', bytes: 648297, sha256: 'a'.repeat(64) };
const liveMp3 = {
  'content-type': 'audio/mpeg',
  'content-range': 'bytes 0-0/648297',
  'access-control-allow-origin': APP_ORIGIN,
};

describe('Layer 4 — Audio manifest (MP3s served from Hostico, outside git)', () => {
  it('the manifest is well formed: lower-case names, unique, sorted, real sizes and SHA-256s', () => {
    expect(manifest.length).toBeGreaterThan(0);
    expect(manifestProblems(manifest)).toEqual([]);
  });

  it('lists exactly the MP3s the catalog plays', () => {
    const { files, problems } = catalogFiles(catalog);
    expect(problems).toEqual([]);
    expect(files).toEqual(manifest.map((e) => e.file));
  });

  it('keeps the MP3s out of git', () => {
    expect(read('.gitignore')).toMatch(/^public\/audio\/$/m);
  });

  it('builds an entry from the file bytes and keeps the manifest sorted when adding or replacing', () => {
    const made = manifestEntry('abc.mp3', Buffer.from('abc'));
    expect(made).toEqual({
      file: 'abc.mp3',
      bytes: 3,
      sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    });
    const b = { file: 'b.mp3', bytes: 20_000, sha256: 'b'.repeat(64) };
    const c = { file: 'c.mp3', bytes: 20_000, sha256: 'c'.repeat(64) };
    const newC = { ...c, bytes: 30_000 };
    const a = { file: 'a.mp3', bytes: 20_000, sha256: 'd'.repeat(64) };
    expect(upsertEntries([b, c], [newC, a])).toEqual([a, b, newC]);
  });

  it('rejects bad entries', () => {
    const ok = { file: 'a.mp3', bytes: 20_000, sha256: 'a'.repeat(64) };
    expect(manifestProblems([])).toHaveLength(1);
    expect(manifestProblems([{ ...ok, file: 'Rugăciune 1.mp3' }])).toHaveLength(1);
    expect(manifestProblems([{ ...ok, file: 'a.wav' }])).toHaveLength(1);
    expect(manifestProblems([{ ...ok, bytes: 900 }])).toHaveLength(1);
    expect(manifestProblems([{ ...ok, sha256: 'A'.repeat(64) }])).toHaveLength(1);
    expect(manifestProblems([ok, ok]).join()).toMatch(/listed twice/);
    expect(manifestProblems([{ ...ok, file: 'b.mp3' }, ok]).join()).toMatch(/not in file-name order/);
    expect(catalogFiles([{ citit: { url: 'https://example.com/a.mp3' } }]).problems).toHaveLength(1);
    expect(catalogFiles([{ cantat: { url: '/audio/x/a.mp3' } }]).problems).toHaveLength(1);
  });

  it('accepts a live MP3 only with audio/mpeg, its exact size and the APK CORS header', () => {
    expect(liveProblems(entry, 206, headers(liveMp3))).toEqual([]);
    // A server that ignores Range: the full uncompressed length counts too
    expect(
      liveProblems(entry, 200, headers({ ...liveMp3, 'content-range': '', 'content-length': '648297' }))
    ).toEqual([]);
    // A missing file gets the app's index.html (SPA fallback), still 200/206
    const missing = liveProblems(
      entry,
      206,
      headers({ 'content-type': 'text/html', 'content-range': 'bytes 0-0/1943' })
    );
    expect(missing.join('\n')).toMatch(/text\/html instead of audio\/mpeg/);
    expect(missing.join('\n')).toMatch(/1943 bytes live, 648297 in the manifest/);
    expect(missing.join('\n')).toMatch(/Access-Control-Allow-Origin \(none\)/);
    expect(liveProblems(entry, 206, headers({ ...liveMp3, 'content-range': 'bytes 0-0/648296' }))).toHaveLength(1);
    expect(
      liveProblems(entry, 206, headers({ ...liveMp3, 'access-control-allow-origin': '*' }))
    ).toHaveLength(1);
    // Compressed without a range: no trustworthy size
    expect(
      liveProblems(
        entry,
        200,
        headers({ ...liveMp3, 'content-range': '', 'content-encoding': 'br', 'content-length': '600000' })
      ).join()
    ).toMatch(/no file size/);
    expect(liveProblems(entry, 404, headers({})).join()).toMatch(/HTTP 404/);
    expect(liveProblems(entry, 301, headers(liveMp3)).join()).toMatch(/HTTP 301/);
  });
});
