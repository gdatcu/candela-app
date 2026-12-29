import releaseNotesRaw from '../data/release-notes.json';
import { APP_VERSION, cleanReleaseNotes, compareSemver } from './appUpdater';

/**
 * "Ce este nou" after a silent web update. The Service Worker installs a new version of the web app
 * without asking, so people never saw what changed (the Android banner and Setări show the note only
 * when they look for an update). On the first start of a newer version the app now shows that
 * version's Romanian note in a small card, until it is closed. Only the last version seen is kept,
 * in localStorage on this device; nothing is sent anywhere.
 */
export const WHATS_NEW_KEY = 'candela_whats_new_v1';

/** Keys every earlier version wrote on its first start: if one exists, this is not a new install. */
const EARLIER_USE_KEYS = ['candela_preferences_v1', 'candela_theme'];

const RELEASE_NOTES: Record<string, string> = releaseNotesRaw;
const SEMVER = /^\d+\.\d+\.\d+$/;

export interface WhatsNewNote {
  version: string;
  note: string;
}

export interface WhatsNewDecision {
  /** The card to show now, or null. */
  show: WhatsNewNote | null;
  /** A version to store at once, with no card (new install, same or older version, no note). */
  remember: string | null;
}

export interface WhatsNewInput {
  currentVersion: string;
  /** The version this device last saw, as stored; null when there is none. */
  lastSeenVersion: string | null;
  /** Candela has run on this device before (it saved preferences), even before this card existed. */
  usedBefore: boolean;
  notes?: Record<string, string>;
}

/** Whether to show the "Ce este nou" card on this start: once per newer version, never on a new install. */
export function decideWhatsNew({
  currentVersion,
  lastSeenVersion,
  usedBefore,
  notes = RELEASE_NOTES,
}: WhatsNewInput): WhatsNewDecision {
  if (!SEMVER.test(currentVersion)) return { show: null, remember: null };
  const seen = lastSeenVersion && SEMVER.test(lastSeenVersion) ? lastSeenVersion : null;
  if (seen === currentVersion) return { show: null, remember: null };

  // With no version stored, a device that already holds Candela data was installed before this card
  // existed and has just been updated; a device with no data at all is a new install.
  const updated = seen ? compareSemver(currentVersion, seen) > 0 : usedBefore;
  const note = Object.prototype.hasOwnProperty.call(notes, currentVersion)
    ? cleanReleaseNotes(notes[currentVersion])
    : undefined;
  if (!updated || !note) return { show: null, remember: currentVersion };
  return { show: { version: currentVersion, note }, remember: null };
}

export function loadLastSeenVersion(): string | null {
  try {
    return localStorage.getItem(WHATS_NEW_KEY);
  } catch {
    return null;
  }
}

export function saveLastSeenVersion(version: string): void {
  try {
    localStorage.setItem(WHATS_NEW_KEY, version);
  } catch {
    // Private mode or a full storage: the card may show again next time, which is harmless
  }
}

export function hasEarlierUse(): boolean {
  try {
    return EARLIER_USE_KEYS.some((key) => localStorage.getItem(key) !== null);
  } catch {
    return false;
  }
}

/** The decision for this start, read from this device. Call it before the app saves its preferences. */
export function whatsNewOnStart(currentVersion: string = APP_VERSION): WhatsNewDecision {
  return decideWhatsNew({
    currentVersion,
    lastSeenVersion: loadLastSeenVersion(),
    usedBefore: hasEarlierUse(),
  });
}
