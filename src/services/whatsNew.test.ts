import { describe, expect, it } from 'vitest';
import releaseNotes from '../data/release-notes.json';
import {
  decideWhatsNew,
  hasEarlierUse,
  loadLastSeenVersion,
  saveLastSeenVersion,
  WHATS_NEW_KEY,
  whatsNewOnStart,
} from './whatsNew';

const NOTES = {
  '2.6.27': 'După o actualizare, Candela arată o dată ce s-a schimbat.',
  '2.6.26': 'Fără butonul „Cap. 0” la primul capitol.',
};

describe('whatsNew: the "Ce este nou" card after a silent update', () => {
  it('shows nothing on a new install and remembers the version at once', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: null, usedBefore: false, notes: NOTES })
    ).toEqual({ show: null, remember: '2.6.27' });
  });

  it('shows the new version\'s note once after an update from an older version', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: '2.6.26', usedBefore: true, notes: NOTES })
    ).toEqual({ show: { version: '2.6.27', note: NOTES['2.6.27'] }, remember: null });
    // Several versions skipped: the note of the version now running
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: '2.5.9', usedBefore: true, notes: NOTES }).show
    ).toEqual({ version: '2.6.27', note: NOTES['2.6.27'] });
  });

  it('shows it to someone who used Candela before the card existed (data saved, no version stored)', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: null, usedBefore: true, notes: NOTES }).show
    ).toEqual({ version: '2.6.27', note: NOTES['2.6.27'] });
  });

  it('shows nothing again for the version already seen (after the card was closed)', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: '2.6.27', usedBefore: true, notes: NOTES })
    ).toEqual({ show: null, remember: null });
  });

  it('shows nothing after going back to an older version, or when the version has no note', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.26', lastSeenVersion: '2.6.27', usedBefore: true, notes: NOTES })
    ).toEqual({ show: null, remember: '2.6.26' });
    expect(
      decideWhatsNew({ currentVersion: '2.6.28', lastSeenVersion: '2.6.27', usedBefore: true, notes: NOTES })
    ).toEqual({ show: null, remember: '2.6.28' });
    expect(
      decideWhatsNew({ currentVersion: '2.6.28', lastSeenVersion: '2.6.27', usedBefore: true, notes: { '2.6.28': '   ' } })
    ).toEqual({ show: null, remember: '2.6.28' });
  });

  it('ignores a stored value that is not a version, and a running version that is not one', () => {
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: '{corrupted', usedBefore: true, notes: NOTES }).show
    ).toEqual({ version: '2.6.27', note: NOTES['2.6.27'] });
    expect(
      decideWhatsNew({ currentVersion: '2.6.27', lastSeenVersion: '{corrupted', usedBefore: false, notes: NOTES })
    ).toEqual({ show: null, remember: '2.6.27' });
    expect(
      decideWhatsNew({ currentVersion: 'dev', lastSeenVersion: '2.6.26', usedBefore: true, notes: NOTES })
    ).toEqual({ show: null, remember: null });
  });

  it('uses the bundled Romanian release notes by default', () => {
    const notes: Record<string, string> = releaseNotes;
    const latest = Object.keys(notes)[0];
    expect(
      decideWhatsNew({ currentVersion: latest, lastSeenVersion: '0.0.1', usedBefore: true }).show
    ).toEqual({ version: latest, note: notes[latest] });
  });

  it('reads and stores only the last version seen, in localStorage on this device', () => {
    expect(loadLastSeenVersion()).toBeNull();
    expect(hasEarlierUse()).toBe(false);
    expect(whatsNewOnStart('2.6.27')).toEqual({ show: null, remember: '2.6.27' });

    localStorage.setItem('candela_preferences_v1', JSON.stringify({ version: 1, data: { theme: 'nocturn' } }));
    expect(hasEarlierUse()).toBe(true);
    expect(whatsNewOnStart(Object.keys(releaseNotes)[0]).show).not.toBeNull();

    saveLastSeenVersion(Object.keys(releaseNotes)[0]);
    expect(localStorage.getItem(WHATS_NEW_KEY)).toBe(Object.keys(releaseNotes)[0]);
    expect(whatsNewOnStart(Object.keys(releaseNotes)[0])).toEqual({ show: null, remember: null });
  });
});
