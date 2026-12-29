# Audio components

Shared audio UI for **Candela**.

- `AudioPlayerControls.tsx`: the common player controls (scrubber, -15 s / +30 s, play/pause, speed) used by Candela Audio and by the inline player in the prayer rules.

Related code elsewhere:
- `src/components/tools/AudioPrayersView.tsx`: the Candela Audio library (categories, continuous playback, repeat, sleep timer).
- `src/components/reader/InlinePrayerAudioBar.tsx`: the Citit / Cântat player shown inside a prayer or rule.
- `src/components/tools/RadioView.tsx` with `src/services/radioPlayer.ts`: live Orthodox radio (`hls.js`, `MediaSession`, sleep timer).
- `src/services/audioCoordinator.ts`: makes sure only one source plays at a time (prayer audio, radio, text-to-speech).
- `src/services/offlineAudioStore.ts`: optional offline cache of MP3s in IndexedDB.
- `src/data/audio-prayers.json`: the index of recordings (titles, voices, `/audio/<file>` URLs).
- `src/data/audio-manifest.json`: every MP3 the index plays, with its size in bytes and SHA-256.

## Where the MP3s are

The recordings are **not in git** (since 29 Dec 2026). They are served from Hostico, in the site's `audio/` folder (`https://candela.qualiadept.eu/audio/<file>`), and are not bundled in the APK: the Android app streams them from the site and can save them for offline use.

- The FTP deploy excludes `audio/`, so it never uploads or deletes anything there.
- CI fails if an audio file is committed to the repo.
- The deploy checks every MP3 in the manifest on the live site, before and after the sync: it must answer with `audio/mpeg` (a missing file gets the app's `index.html`), have exactly the manifest's size, and send `Access-Control-Allow-Origin: https://localhost` (the Android app). Run the same check yourself with `node scripts/audio-manifest.mjs check-live`.
- Git is no longer a copy of the audio: keep the original files, and a second copy somewhere else (a Hostico backup, or a zip on your own storage).

## Adding or replacing a recording

1. Name the file in lower case with dashes, for example `rugaciunea-de-seara-citit.mp3` (long recordings: `...-part-01.mp3`, `...-part-02.mp3`).
2. Upload it to the site's `audio/` folder (cPanel File Manager or FTP). To replace a recording, upload it under a **new** name rather than overwriting the old file: the Service Worker keeps a played MP3 in its cache for up to a year, so a file with the same name would keep playing the old version on phones that already played it.
3. Add it to the manifest: `node scripts/audio-manifest.mjs add path/to/rugaciunea-de-seara-citit.mp3` (writes its size and SHA-256 into `src/data/audio-manifest.json`).
4. Add or update its entry in `src/data/audio-prayers.json`, bump the version and add the Romanian release note and the CHANGELOG section, then open a PR. The catalog test fails if a catalog file is missing from the manifest (or the manifest lists a file the catalog never plays), and the deploy stops before uploading anything if the file is not live yet.
5. Delete an old file from Hostico only after the release that stopped using it is live.

For local development, put copies in `public/audio/` (git ignores it) so `npm run dev` can play them. The files that used to be in the repo can be restored from history while it still has them: `git archive 82ccbca public/audio | tar -x`.
