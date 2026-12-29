import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import releaseNotes from './data/release-notes.json';
import { WHATS_NEW_KEY } from './services/whatsNew';

// The app runs as the newest version in release-notes.json (in tests it would otherwise be 0.1.0)
vi.mock('./services/appUpdater', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/appUpdater')>();
  const notes = (await import('./data/release-notes.json')).default as Record<string, string>;
  return { ...actual, APP_VERSION: Object.keys(notes)[0] };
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
});
