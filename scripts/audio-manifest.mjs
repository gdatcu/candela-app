// Audio manifest helpers (Node 22, no dependencies). The MP3s are served from Hostico
// (https://candela.qualiadept.eu/audio/) and are not in git; src/data/audio-manifest.json records
// each file's name, size and SHA-256 (src/components/audio/README.md says how to add one).
//   node scripts/audio-manifest.mjs add <file.mp3> [...]
//       adds or replaces those files' entries (name, bytes, SHA-256) in the manifest
//   node scripts/audio-manifest.mjs check-live [base URL]
//       checks every MP3 in the manifest on the live site (default https://candela.qualiadept.eu):
//       it answers with audio/mpeg (a missing file gets the app's index.html), has exactly the
//       manifest's size, and sends the CORS header the Android app needs to save it offline. Each request
//       waits at most REQUEST_TIMEOUT_MS and the whole check CHECK_TIME_LIMIT_MS, so a stalled server fails
//       the deploy in minutes instead of hanging it
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MANIFEST_FILE = 'src/data/audio-manifest.json';
export const LIVE_BASE_URL = 'https://candela.qualiadept.eu';
// The Android app (Capacitor) reads the MP3s from this origin
export const APP_ORIGIN = 'https://localhost';
export const MIN_BYTES = 10_000;
// Hostico sometimes stalls GitHub's runners (30 Dec 2026): without a limit, fetch waits about 5 minutes for an
// answer that never comes. One request gets 15 s, the whole check of every MP3 2 minutes.
export const REQUEST_TIMEOUT_MS = 15_000;
export const CHECK_TIME_LIMIT_MS = 120_000;
const FILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*\.mp3$/;
const SHA256 = /^[0-9a-f]{64}$/;

/** The manifest entry for one MP3: its file name (no folder), size in bytes and SHA-256. */
export function manifestEntry(name, data) {
  return { file: name, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
}

const byFile = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0);

/** The manifest with `entries` added, replacing entries of the same name, sorted by file name. */
export function upsertEntries(files, entries) {
  const merged = new Map(files.map((entry) => [entry.file, entry]));
  for (const entry of entries) merged.set(entry.file, entry);
  return [...merged.values()].sort(byFile);
}

/** What is wrong with the manifest itself; [] when every entry is well formed, unique and sorted. */
export function manifestProblems(files) {
  if (!Array.isArray(files) || files.length === 0) return ['the audio manifest is empty'];
  const problems = [];
  const seen = new Set();
  files.forEach((entry, i) => {
    const name = entry?.file;
    if (typeof name !== 'string' || !FILE_NAME.test(name)) problems.push(`entry ${i}: file name ${JSON.stringify(name)} is not lower-case-with-dashes.mp3`);
    if (seen.has(name)) problems.push(`${name}: listed twice`);
    seen.add(name);
    if (!Number.isInteger(entry?.bytes) || entry.bytes < MIN_BYTES) problems.push(`${name}: bytes must be an integer of at least ${MIN_BYTES}`);
    if (typeof entry?.sha256 !== 'string' || !SHA256.test(entry.sha256)) problems.push(`${name}: sha256 must be 64 lower-case hex digits`);
    if (i > 0 && byFile(files[i - 1], entry) >= 0) problems.push(`${name}: not in file-name order`);
  });
  return problems;
}

/** Every MP3 file name the catalog (src/data/audio-prayers.json) plays, with any URL that is not /audio/<file>. */
export function catalogFiles(catalog) {
  const files = new Set();
  const problems = [];
  const add = (url) => {
    if (typeof url === 'string' && url.startsWith('/audio/') && !url.slice(7).includes('/')) files.add(url.slice(7));
    else problems.push(`catalog URL ${JSON.stringify(url)} is not /audio/<file>`);
  };
  for (const item of catalog) {
    for (const variant of [item.citit, item.cantat]) {
      if (!variant) continue;
      add(variant.url);
      for (const part of variant.parts ?? []) add(part.url);
    }
  }
  return { files: [...files].sort(), problems };
}

/**
 * What is wrong with the live answer for one MP3, asked for with `Range: bytes=0-0` (so only one byte
 * travels). `headers` only needs get(). [] when it is the right file.
 */
export function liveProblems(entry, status, headers) {
  const name = entry.file;
  const problems = [];
  if (status !== 206 && status !== 200) problems.push(`${name}: HTTP ${status}`);
  const type = (headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'audio/mpeg') {
    problems.push(`${name}: content-type ${type || '(none)'} instead of audio/mpeg (a missing file gets the app's index.html)`);
  }
  let size = null;
  if (status === 206) {
    const range = /^bytes \d+-\d+\/(\d+)$/.exec(headers.get('content-range') || '');
    if (range) size = Number(range[1]);
  } else if (status === 200) {
    const encoding = headers.get('content-encoding');
    const length = headers.get('content-length');
    if ((!encoding || encoding === 'identity') && /^\d+$/.test(length || '')) size = Number(length);
  }
  if (size === null) problems.push(`${name}: the answer gives no file size`);
  else if (size !== entry.bytes) problems.push(`${name}: ${size} bytes live, ${entry.bytes} in the manifest`);
  const origin = headers.get('access-control-allow-origin');
  if (origin !== APP_ORIGIN) problems.push(`${name}: Access-Control-Allow-Origin ${origin ?? '(none)'} instead of ${APP_ORIGIN}`);
  return problems;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const duration = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${Math.round(ms / 100) / 10} s`);

/**
 * Asks for one MP3 up to `attempts` times; returns its problems ([] when it is the right file). Each request is
 * aborted after `timeoutMs`, or sooner when the check's `deadline` (a Date.now() value) is nearer, and no new
 * attempt starts after the deadline. `fetchImpl` and `now` are there for the tests.
 */
export async function checkOne(baseUrl, entry, options = {}) {
  const {
    attempts = 3,
    timeoutMs = REQUEST_TIMEOUT_MS,
    deadline = Infinity,
    retryPauseMs = 2000,
    fetchImpl = fetch,
    now = Date.now,
  } = options;
  let problems = [];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const limit = Math.min(timeoutMs, deadline - now());
    if (limit <= 0) {
      if (problems.length === 0) problems = [`${entry.file}: not checked, the check reached its time limit`];
      break;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, limit);
    try {
      const response = await fetchImpl(`${baseUrl}/audio/${entry.file}`, {
        headers: { Range: 'bytes=0-0', 'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache' },
        redirect: 'manual',
        signal: controller.signal,
      });
      await response.body?.cancel();
      problems = liveProblems(entry, response.status, response.headers);
    } catch (error) {
      problems = [timedOut ? `${entry.file}: no answer within ${duration(limit)}` : `${entry.file}: ${error.message}`];
    } finally {
      clearTimeout(timer);
    }
    if (problems.length === 0) return problems;
    if (attempt < attempts) await pause(Math.max(0, Math.min(retryPauseMs * attempt, deadline - now())));
  }
  return problems;
}

/**
 * Checks every manifest entry on the live site, `parallel` at a time, within `timeLimitMs` overall; returns every
 * problem found. The MP3s not reached in time are counted in one problem, so a stalled server fails the check.
 * Other options go to checkOne.
 */
export async function checkLive(files, baseUrl = LIVE_BASE_URL, options = {}) {
  const { parallel = 6, timeLimitMs = CHECK_TIME_LIMIT_MS, now = Date.now, ...requestOptions } = options;
  const deadline = now() + timeLimitMs;
  const queue = [...files];
  const problems = [];
  const worker = async () => {
    while (queue.length > 0 && now() < deadline) {
      const entry = queue.shift();
      problems.push(...(await checkOne(baseUrl, entry, { ...requestOptions, deadline, now })));
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  if (queue.length > 0) {
    problems.push(`${queue.length} of ${files.length} MP3s not checked: the check stopped at its ${duration(timeLimitMs)} time limit`);
  }
  return problems;
}

async function main([command, ...args]) {
  const manifestUrl = new URL(`../${MANIFEST_FILE}`, import.meta.url);
  const files = JSON.parse(readFileSync(manifestUrl, 'utf8'));

  if (command === 'add' && args.length > 0) {
    const entries = args.map((file) => manifestEntry(basename(file), readFileSync(file)));
    const next = upsertEntries(files, entries);
    const problems = manifestProblems(next);
    if (problems.length) {
      for (const problem of problems) console.error(problem);
      process.exit(1);
    }
    writeFileSync(manifestUrl, `${JSON.stringify(next, null, 2)}\n`);
    for (const entry of entries) console.log(`${entry.file}: ${entry.bytes} bytes, sha256 ${entry.sha256}`);
    console.log(`${MANIFEST_FILE}: ${next.length} files`);
  } else if (command === 'check-live') {
    const baseUrl = (args[0] || LIVE_BASE_URL).replace(/\/+$/, '');
    const started = Date.now();
    const problems = [...manifestProblems(files), ...(await checkLive(files, baseUrl))];
    if (problems.length) {
      for (const problem of problems) console.error(`::error::${problem}`);
      console.error(`${problems.length} problem(s) with the MP3s at ${baseUrl}/audio/ (${duration(Date.now() - started)})`);
      process.exit(1);
    }
    const total = files.reduce((sum, entry) => sum + entry.bytes, 0);
    console.log(`All ${files.length} MP3s live at ${baseUrl}/audio/ (${total} bytes): audio/mpeg, exact size, CORS ${APP_ORIGIN} (${duration(Date.now() - started)})`);
  } else {
    console.error('usage: node scripts/audio-manifest.mjs add <file.mp3> [...] | check-live [base URL]');
    process.exit(2);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main(process.argv.slice(2));
}
