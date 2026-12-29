// Release helpers used by CI (Node 22, no dependencies).
//   node scripts/release.mjs check
//       fails when the version in package.json has no Romanian note in src/data/release-notes.json
//       or no "## <version>" section in CHANGELOG.md
//   node scripts/release.mjs version-json <file>
//       writes downloads/version.json for the in-app updater, with this version's note;
//       reads BUILD_NUMBER, SHA256 and RELEASED_AT from the environment
//   node scripts/release.mjs changelog [version]
//       prints that version's CHANGELOG section (the text of its GitHub Release)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const readText = (file) => readFileSync(new URL(file, ROOT), 'utf8');

export const APK_URL = 'https://candela.qualiadept.eu/downloads/candela-latest.apk';

/** The lines under "## <version> ..." up to the next "## " heading, trimmed; '' when there is no such section. */
export function changelogSection(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line === `## ${version}` || line.startsWith(`## ${version} `));
  if (start === -1) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n').trim();
}

/** What is missing for `version` to be released; [] when both the note and the CHANGELOG section exist. */
export function releaseProblems(version, notes, changelog) {
  const problems = [];
  const note = notes[version];
  if (typeof note !== 'string' || !note.trim()) {
    problems.push(`src/data/release-notes.json has no note for ${version}`);
  }
  if (!changelogSection(changelog, version)) {
    problems.push(`CHANGELOG.md has no "## ${version}" section`);
  }
  return problems;
}

function main([command, arg]) {
  const version = JSON.parse(readText('package.json')).version;
  const notes = JSON.parse(readText('src/data/release-notes.json'));
  const changelog = readText('CHANGELOG.md');
  const problems = releaseProblems(version, notes, changelog);
  if (problems.length) {
    for (const problem of problems) console.error(problem);
    process.exit(1);
  }

  if (command === 'check') {
    console.log(`Release ${version}: note and CHANGELOG section OK`);
  } else if (command === 'version-json' && arg) {
    const buildNumber = Number(process.env.BUILD_NUMBER);
    if (!Number.isInteger(buildNumber) || buildNumber <= 0) {
      console.error('BUILD_NUMBER must be a positive integer');
      process.exit(1);
    }
    const manifest = {
      version,
      buildNumber,
      sha256: process.env.SHA256 || '',
      apkUrl: APK_URL,
      releasedAt: process.env.RELEASED_AT || new Date().toISOString(),
      notes: notes[version].trim(),
    };
    writeFileSync(arg, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(JSON.stringify(manifest, null, 2));
  } else if (command === 'changelog') {
    process.stdout.write(`${changelogSection(changelog, arg || version)}\n`);
  } else {
    console.error('usage: node scripts/release.mjs check | version-json <file> | changelog [version]');
    process.exit(2);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2));
}
