import { describe, expect, it } from 'vitest';
import { liveBuildBound, pickTestedRun, testedArtifactName } from '../../scripts/tested-build.mjs';

// scripts/tested-build.mjs: after a merge, ship the PR run's build only when it tested exactly this code
const REPO = 'gdatcu/candela-app';
const TREE = 'a'.repeat(40);
const HEAD = 'b'.repeat(40);

const run = (over: Record<string, unknown> = {}) => ({
  id: 100,
  run_number: 300,
  event: 'pull_request',
  status: 'completed',
  conclusion: 'success',
  head_sha: HEAD,
  head_repository: { full_name: REPO },
  ...over,
});
const artifacts = (names: string[], expired = false) => names.map((name) => ({ name, expired }));
const ALL = [testedArtifactName(TREE, true), 'candela-web-dist', 'candela-apk-release', 'candela-web-fingerprint'];
const pick = (runs: ReturnType<typeof run>[], artifactsByRun: Record<number, unknown[]>, liveBuildNumber = 290) =>
  pickTestedRun({ repo: REPO, tree: TREE, prHeadSha: HEAD, runs, artifactsByRun, liveBuildNumber });

describe('Ship what was tested — choosing the PR run', () => {
  it('names the marker after the tree and the signing', () => {
    expect(testedArtifactName(TREE, true)).toBe(`candela-tested-${TREE}-signed`);
    expect(testedArtifactName(TREE, false)).toBe(`candela-tested-${TREE}-unsigned`);
  });

  it('ships a green PR run that tested this tree with a signed APK and a newer build', () => {
    expect(pick([run()], { 100: artifacts(ALL) })).toMatchObject({ runId: '100', runNumber: 300 });
  });

  it('takes the newest run that qualifies', () => {
    const result = pick([run({ id: 102, conclusion: 'failure' }), run({ id: 101 }), run()], {
      101: artifacts(ALL),
      100: artifacts(ALL),
    });
    expect(result.runId).toBe('101');
    expect(result.reasons.join('\n')).toContain('run 102: run is failure');
  });

  it('runs the full pipeline when the PR run tested another tree (main moved after the test)', () => {
    const other = [testedArtifactName('c'.repeat(40), true), 'candela-web-dist', 'candela-apk-release'];
    expect(pick([run()], { 100: artifacts(other) }).runId).toBe('');
  });

  it('never ships an unsigned APK', () => {
    const unsigned = [testedArtifactName(TREE, false), 'candela-web-dist', 'candela-apk-release'];
    expect(pick([run()], { 100: artifacts(unsigned) }).runId).toBe('');
  });

  it('needs both shipped artifacts, not expired', () => {
    expect(pick([run()], { 100: artifacts([testedArtifactName(TREE, true), 'candela-web-dist']) }).runId).toBe('');
    expect(pick([run()], { 100: artifacts(ALL, true) }).runId).toBe('');
  });

  it('needs a build number newer than the live one (the app compares build numbers)', () => {
    expect(pick([run()], { 100: artifacts(ALL) }, 300).runId).toBe('');
    expect(pick([run()], { 100: artifacts(ALL) }, Number.NaN).runId).toBe('');
    // A missing live build number must not read as 0 and let any run through (review, PR #25)
    expect(pick([run()], { 100: artifacts(ALL) }, 0).runId).toBe('');
    expect(pick([run()], { 100: artifacts(ALL) }, -1).runId).toBe('');
  });

  it('ignores runs of other events, other heads and PRs from forks', () => {
    for (const over of [
      { event: 'push' },
      { head_sha: 'd'.repeat(40) },
      { head_repository: { full_name: 'someone/candela-app' } },
      { status: 'in_progress', conclusion: null },
    ]) {
      expect(pick([run(over)], { 100: artifacts(ALL) }).runId, JSON.stringify(over)).toBe('');
    }
  });

  it('says why when nothing qualifies', () => {
    expect(pick([], {}).reasons).toEqual(['no pull_request run of this workflow on the PR head']);
  });
});

describe('Ship what was tested — the newest build that can be live', () => {
  it('uses the latest successful main run when the site cannot be read (HTML challenge page)', () => {
    expect(liveBuildBound([310, 305], Number.NaN)).toBe(310);
  });

  it('uses the site when it shows a higher build', () => {
    expect(liveBuildBound([310], 312)).toBe(312);
  });

  it('is unknown when neither source gives a positive integer, so nothing is shipped', () => {
    expect(liveBuildBound([], Number.NaN)).toBeNaN();
    expect(liveBuildBound([0, -1], 0)).toBeNaN();
  });
});
