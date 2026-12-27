# Audio components

Shared audio UI for **Candela**.

- `AudioPlayerControls.tsx`: the common player controls (scrubber, -15 s / +30 s, play/pause, speed) used by Candela Audio and by the inline player in the prayer rules.

Related code elsewhere:
- `src/components/tools/AudioPrayersView.tsx`: the Candela Audio library (categories, continuous playback, repeat, sleep timer).
- `src/components/reader/InlinePrayerAudioBar.tsx`: the Citit / Cântat player shown inside a prayer or rule.
- `src/components/tools/RadioView.tsx` with `src/services/radioPlayer.ts`: live Orthodox radio (`hls.js`, `MediaSession`, sleep timer).
- `src/services/audioCoordinator.ts`: makes sure only one source plays at a time (prayer audio, radio, text-to-speech).
- `src/services/offlineAudioStore.ts`: optional offline cache of MP3s in IndexedDB.
- `src/data/audio-prayers.json`: the index of recordings; the files are in `public/audio/` and are not bundled in the APK.
