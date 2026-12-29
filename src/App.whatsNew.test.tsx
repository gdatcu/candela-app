import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import releaseNotes from './data/release-notes.json';
import { checkForAppUpdate } from './services/appUpdater';
import { WHATS_NEW_KEY } from './services/whatsNew';

// Web app unless a test switches it to the Android APK
const platform = vi.hoisted(() => ({ android: false }));

// The app runs as the newest version in release-notes.json (in tests it would otherwise be 0.1.0)
vi.mock('./services/appUpdater', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/appUpdater')>();
  const notes = (await import('./data/release-notes.json')).default as Record<string, string>;
  return {
    ...actual,
    APP_VERSION: Object.keys(notes)[0],
    isNativeAndroid: () => platform.android,
    // The APK checks downloads/version.json on start; no network in tests
    checkForAppUpdate: vi.fn(async () => ({ status: 'up-to-date' as const, message: '' })),
  };
});

afterEach(() => {
  platform.android = false;
  vi.mocked(checkForAppUpdate).mockClear();
});

const notes: Record<string, string> = releaseNotes;
const latest = Object.keys(notes)[0];
const cardName = `Ce este nou în versiunea ${latest}`;

describe('Ce este nou card in the app', () => {
  it('is not shown on a new install, also not on the next start', () => {
    const first = render(<App />);
    expect(screen.queryByRole('status', { name: cardName })).not.toBeInTheDocument();
    expect(localStorage.getItem(WHATS_NEW_KEY)).toBe(latest);
    first.unmount();

    render(<App />);
    expect(screen.queryByRole('status', { name: cardName })).not.toBeInTheDocument();
  });

  it('shows the note once after an update, and not again after it is closed', async () => {
    localStorage.setItem(WHATS_NEW_KEY, '0.0.1');
    const user = userEvent.setup();
    const first = render(<App />);

    const card = screen.getByRole('status', { name: cardName });
    expect(card).toHaveTextContent(notes[latest]);
    // Not stored until it is closed: if the app is closed first, the card comes back next time
    expect(localStorage.getItem(WHATS_NEW_KEY)).toBe('0.0.1');

    await user.click(screen.getByRole('button', { name: 'Închide anunțul Ce este nou' }));
    expect(screen.queryByRole('status', { name: cardName })).not.toBeInTheDocument();
    expect(localStorage.getItem(WHATS_NEW_KEY)).toBe(latest);
    first.unmount();

    render(<App />);
    expect(screen.queryByRole('status', { name: cardName })).not.toBeInTheDocument();
  });

  it('is shown to someone who used Candela before the card existed', () => {
    localStorage.setItem(
      'candela_preferences_v1',
      JSON.stringify({ version: 1, data: { theme: 'pergament', fontSize: 18 } })
    );
    render(<App />);
    expect(screen.getByRole('status', { name: cardName })).toHaveTextContent(notes[latest]);
  });

  it('is not shown in the Android app, whose update banner already shows the note', async () => {
    platform.android = true;
    // Same start as the update test above, where the web app shows the card
    localStorage.setItem(WHATS_NEW_KEY, '0.0.1');
    render(<App />);

    // It really runs as the APK: its own update check starts
    await waitFor(() => expect(vi.mocked(checkForAppUpdate)).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('status', { name: cardName })).not.toBeInTheDocument();
    // Nothing is stored either, so the stored version stays as it was
    expect(localStorage.getItem(WHATS_NEW_KEY)).toBe('0.0.1');
  });
});
