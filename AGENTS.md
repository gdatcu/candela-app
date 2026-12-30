# AGENTS.md: rules for AI agents in this repo

This file is read automatically by Google Antigravity (and other coding agents) in every conversation.

## The repo
- **Candela**: a free, ad-free, offline-first Romanian Orthodox companion app (calendar, prayers, Bible, audio prayers, radio, pomelnic, confession guide). Live PWA at https://candela.qualiadept.eu, plus a signed Android APK.
- React 18 + Vite 6 + TypeScript (strict) + Tailwind CSS 3.4, `vite-plugin-pwa` (Workbox), Capacitor 8 for Android. `android/` is generated in CI and is not in git.
- `PROJECT_CONTEXT.md` holds the product rules (privacy, offline, design system, calendar rules). `ROADMAP.md` holds the quality architecture.
- GitHub Actions (`.github/workflows/release-pipeline.yml`) tests every PR and deploys only `main` to Hostico over FTPS, after all 5 test layers pass.

## Your role: tester and reviewer only
The code is written by the owner's other assistant. Your job is to **review the diff**, then report.

**CI is the test of record.** GitHub Actions runs every test layer (1 to 5) on the pull request's head commit, and nothing is merged unless all of it is green on exactly that commit. Do not run the same tests again here: it only tests the code twice (see "How to review a branch").

Hard rules:
1. **Do not change the repo.** No edits, commits, pushes, merges, rebases, branch deletions or force pushes, and no pull requests. Never touch `main`. If a fix is obvious, describe it in your report (file, line, what to change) instead of applying it.
2. **Do not change GitHub settings**, secrets, workflows or releases, and do not re-run or cancel workflow runs.
3. **Do not deploy**, do not connect to the FTP server and do not touch the Android signing keystore. Against https://candela.qualiadept.eu, make read-only GET requests, and only when you are asked to check the live site.
4. **No secrets in output.** Do not print environment variables, tokens or `.env` files.
5. **Non-interactive commands only** (`CI=1`, `--yes`), so nothing waits for input.
6. **Stay small.** Read the diff, report. Do not explore unrelated files or refactor anything.

## How to review a branch
```bash
git fetch --force --tags origin
git checkout <branch>             # reading a branch is fine; confirm HEAD is the commit named in the prompt
git diff --stat origin/main...HEAD
git diff origin/main...HEAD       # the change to review
```
- **Do not run `scripts/agent-setup.sh` or `scripts/check.sh` by default.** CI runs the same steps (Vitest with coverage, audit, type check and build, Playwright on desktop and mobile) plus layer 5 on the same commit.
- Run something only when the prompt asks for it: to reproduce a CI failure (`bash scripts/agent-setup.sh` once, then only that test: `npx vitest run <file> -t "<name>"` or `npx playwright test <file> -g "<name>"`), or for a check CI cannot do, such as a read-only check of the live site. `bash scripts/check.sh [full]` stays available for that.
- **Layer 5 (Android APK build + Appium on an emulator) runs only in CI**: it needs KVM, the Android SDK and the signing secrets. Do not try to run it here.

## Use the plan's usage carefully
- Do what the prompt asks. Explore other files or suggest a refactor only when it is needed to explain a failure or a finding, and say why.
- Start with `git diff --stat`, then read only the changed files. Large JSON data files and MP3s: check their structure and the diff, do not read them whole.
- Run no tests unless the prompt asks for one (see above). When it does, run only that test, and do not re-run steps that passed.
- Do not open the browser, use helpers or subagents, or start `/swarm` unless the prompt asks for a visual check.
- Keep reports short, with only the relevant log lines.
- If a failure is still unclear after 2 attempts, stop and report what you found.

## What to review
- **Romanian text.** All UI text and content is Romanian with correct diacritics (ă, â, î, and ș / ț with a comma below, not ş / ţ with a cedilla), natural grammar and agreement. Liturgical names spelled as in the Romanian Orthodox tradition.
- **Tone and design.** Warm, quiet and reverent, following the Pergament / Nocturn design system in `PROJECT_CONTEXT.md`: no hype, no flashy gradients or noisy animations. Both themes must look right.
- **Privacy.** No analytics, trackers, accounts, backend calls or new outbound requests. Personal data (pomelnic, confession list, journal, bookmarks, preferences) stays on the device. `tests/e2e/security.spec.ts` lists the only allowed hosts.
- **Content-Security-Policy.** No new external scripts, fonts or CDNs. A new origin must be added deliberately to the CSP in `public/.htaccess`; flag every such change.
- **Offline.** The app must work offline after the first load. Check precache and runtime-cache rules in `vite.config.ts` for new assets. Bible JSON, audio and `splash.png` are excluded from precache on purpose, and MP3s are excluded from the APK (`rm -rf dist/audio` in CI).
- **Audio lives on Hostico, not in git.** The MP3s are served from `https://candela.qualiadept.eu/audio/` and recorded in `src/data/audio-manifest.json` (name, bytes, SHA-256); there is no `public/audio` in a checkout and no test needs one. Never add audio files to the repo (CI fails), and never remove `audio/**` from the FTP `exclude` list (the sync would delete the live MP3s).
- **Accessibility.** Many users are elderly: tap targets at least 44x44 px, good contrast in both themes, labels on icon buttons, keyboard access. Never `user-scalable=no` or `maximum-scale=1` in the viewport.
- **Liturgical correctness.** Orthodox Easter uses the Julian Meeus algorithm converted to Gregorian, never the Western formula. Fasting and cross rules follow `PROJECT_CONTEXT.md` section 5.
- **Data.** New or changed JSON in `src/data/` or `public/data/` passes the data-integrity tests and keeps the existing schema.
- **Safe code.** No `dangerouslySetInnerHTML`, `eval` or `new Function`. User input is rendered as text. TypeScript stays strict, with no new `any` or `@ts-ignore` without a reason.
- **Versioning.** A user-visible change bumps `version` in `package.json` (the in-app updater compares it with `downloads/version.json`).
- **Tests.** New behaviour has a test, and the test checks the right thing (read it; CI runs it). No test was weakened or skipped to make it pass.

## How to report
Post **one comment on the pull request** (if there is no PR yet, reply in the conversation). Keep it under about 60 lines and paste only the relevant log lines:

```
## Antigravity check: <branch> @ <short sha>
Result: PASS | FAIL

Tests: not run here (CI runs layers 1 to 5 on this commit), or what the prompt asked you to run, with its result

### Failures (only when you ran something)
1. <test>: exact error, file:line, likely cause, suggested fix

### Review findings
1. [blocker | should-fix | nit] file:line: finding and suggested change

### Not checked
- what you could not run, and why

Model fit: <model> / <effort>: enough | lighter would do | needs stronger, and why (one line)
```
