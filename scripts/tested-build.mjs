// Test once, ship what was tested (CI, after a merge to main; Node 22, no dependencies).
//
// A pull request runs every layer on GitHub's test merge of the PR into main. When the merge commit has
// exactly that tree, the code on main IS the code that was tested, so the run after the merge does not
// need to build and test it again: it ships that PR run's web app and signed APK.
//
// Prints run_id=<id> to $GITHUB_OUTPUT when it is safe, else run_id= (empty), and the full pipeline runs.
// Safe means all of: this commit merges a PR into main; a green pull_request run of this workflow on that
// PR's head, from this repository; that run tested this commit's tree with a signed APK (artifact
// candela-tested-<tree>-signed, written by Layer 5); its web app and APK artifacts are still there; and
// its build number is newer than the live one (the app compares build numbers). Any error or doubt gives
// an empty run_id.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SHIPPED_ARTIFACTS = ['candela-web-dist', 'candela-apk-release'];

/** Name of the marker artifact Layer 5 uploads: the tested tree and whether the APK is release-signed. */
export function testedArtifactName(tree, signed) {
  return `candela-tested-${tree}-${signed ? 'signed' : 'unsigned'}`;
}

/**
 * The newest build that can be live: the run number of the latest successful run on main (a deploy ships
 * that run's build or an older PR run's, never a newer one), or the live version.json's buildNumber when
 * it could be read and is higher. NaN when neither is known (then nothing is shipped).
 */
export function liveBuildBound(mainRunNumbers, siteBuildNumber) {
  const known = [...mainRunNumbers, siteBuildNumber].filter((n) => Number.isInteger(n) && n > 0);
  return known.length ? Math.max(...known) : Number.NaN;
}

/** The PR run to ship (newest first), or none, with the reasons for each run left out. */
export function pickTestedRun({ repo, tree, prHeadSha, runs, artifactsByRun, liveBuildNumber }) {
  const reasons = [];
  for (const run of runs) {
    const why = [];
    if (run.event !== 'pull_request') why.push('not a pull_request run');
    if (run.status !== 'completed' || run.conclusion !== 'success') why.push(`run is ${run.conclusion || run.status}`);
    if (run.head_sha !== prHeadSha) why.push('another PR head');
    if (run.head_repository?.full_name !== repo) why.push('PR from another repository');
    // A missing or broken live build number never counts as "older" (Number(null) is 0)
    if (!Number.isInteger(liveBuildNumber) || liveBuildNumber <= 0 || !(run.run_number > liveBuildNumber)) {
      why.push(`build ${run.run_number} is not newer than the live build ${liveBuildNumber}`);
    }
    const names = new Set((artifactsByRun[run.id] || []).filter((a) => !a.expired).map((a) => a.name));
    if (!names.has(testedArtifactName(tree, true))) why.push('tested another tree, or the APK is not signed');
    for (const need of SHIPPED_ARTIFACTS) if (!names.has(need)) why.push(`no ${need} artifact`);
    if (!why.length) return { runId: String(run.id), runNumber: run.run_number, reasons };
    reasons.push(`run ${run.id}: ${why.join('; ')}`);
  }
  if (!runs.length) reasons.push('no pull_request run of this workflow on the PR head');
  return { runId: '', runNumber: null, reasons };
}

async function main() {
  const { GITHUB_REPOSITORY: repo, GITHUB_SHA: sha, GH_TOKEN: token, GITHUB_OUTPUT: output } = process.env;
  let result = { runId: '', runNumber: null, reasons: [] };
  try {
    const api = async (path) => {
      const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`GET ${path.split('?')[0]} -> ${res.status}`);
      return res.json();
    };
    const commit = await api(`/commits/${sha}`);
    if (commit.parents?.length !== 2) throw new Error('not a merge commit, so no PR run tested it');
    const tree = commit.commit.tree.sha;
    const prHeadSha = commit.parents[1].sha;
    const pulls = await api(`/commits/${sha}/pulls`);
    const pr = pulls.find((p) => p.merge_commit_sha === sha && p.head.sha === prHeadSha && p.base.ref === 'main');
    if (!pr) throw new Error('no PR into main was merged as this commit');
    const runs = (
      await api(`/actions/workflows/release-pipeline.yml/runs?event=pull_request&head_sha=${prHeadSha}&per_page=20`)
    ).workflow_runs;
    const artifactsByRun = {};
    for (const run of runs.filter((r) => r.conclusion === 'success')) {
      artifactsByRun[run.id] = (await api(`/actions/runs/${run.id}/artifacts?per_page=100`)).artifacts;
    }
    // The live build number, without depending on the site: Hostico sometimes answers runners with an
    // HTML challenge page (30 Dec 2026, PR #25's merge). The latest successful run on main is a safe upper
    // bound; version.json is used too when it reads as JSON.
    const mainRuns = (await api('/actions/workflows/release-pipeline.yml/runs?branch=main&status=success&per_page=5'))
      .workflow_runs.map((r) => r.run_number);
    let siteBuildNumber = Number.NaN;
    try {
      const live = await fetch(`https://candela.qualiadept.eu/downloads/version.json?t=${Date.now()}`, {
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      });
      const raw = JSON.parse(await live.text()).buildNumber;
      if (typeof raw === 'number') siteBuildNumber = raw;
    } catch (error) {
      console.log(`- live version.json not readable (${String(error?.message || error).slice(0, 80)}); using GitHub only`);
    }
    const liveBuildNumber = liveBuildBound(mainRuns, siteBuildNumber);
    console.log(`Merge of PR #${pr.number} (head ${prHeadSha.slice(0, 7)}), tree ${tree.slice(0, 7)}, live build ${liveBuildNumber}`);
    result = pickTestedRun({ repo, tree, prHeadSha, runs, artifactsByRun, liveBuildNumber });
  } catch (error) {
    result.reasons.push(String(error?.message || error));
  }
  for (const reason of result.reasons) console.log(`- ${reason}`);
  console.log(
    result.runId
      ? `Shipping PR run ${result.runId} (build ${result.runNumber}): it tested exactly this tree`
      : 'No PR run tested exactly this code: running the full pipeline'
  );
  if (output) appendFileSync(output, `run_id=${result.runId}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
