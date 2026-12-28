import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PREFERENCES } from '../../services/localStore';
import { requestScreenWakeLock } from '../../services/readerFeatures';
import type { UserPreferences } from '../../types/orthodox';
import { TextReader } from './TextReader';

const mockSpeak = vi.fn<(text: string, onEnd?: () => void, onError?: () => void) => boolean>();
const mockStopSpeaking = vi.fn();

vi.mock('../../services/readerFeatures', () => ({
  isSpeechSynthesisSupported: () => true,
  isWakeLockSupported: () => true,
  requestScreenWakeLock: vi.fn(async () => ({ release: vi.fn(async () => undefined) })),
  speakRomanianText: (text: string, onEnd?: () => void, onError?: () => void) =>
    mockSpeak(text, onEnd, onError),
  stopSpeaking: () => mockStopSpeaking(),
}));

function renderReader(overrides: Partial<UserPreferences> = {}, extra: { isFavorite?: boolean } = {}) {
  const handlers = {
    onBack: vi.fn(),
    onChangeFontSize: vi.fn(),
    onToggleReadingFont: vi.fn(),
    onToggleFavorite: vi.fn(),
  };
  render(
    <TextReader
      title="Tatăl nostru"
      sections={[{ paragraphs: ['Tatăl nostru, Care ești în ceruri, sfințească-se numele Tău.'] }]}
      preferences={{ ...DEFAULT_PREFERENCES, ...overrides }}
      isFavorite={extra.isFavorite ?? false}
      {...handlers}
    />
  );
  return handlers;
}

describe('TextReader toolbar', () => {
  beforeEach(() => {
    mockSpeak.mockReset();
    mockSpeak.mockReturnValue(true);
    mockStopSpeaking.mockReset();
  });

  it('keeps one row: Înapoi, A−, A+ and Opțiuni', () => {
    renderReader();
    const row = screen.getByRole('group', { name: 'Unelte de citire' });
    const names = within(row)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') || b.textContent?.trim());
    expect(names).toEqual(['Înapoi la listă', 'Micșorează textul', 'Mărește textul', 'Opțiuni']);
    expect(screen.queryByRole('region', { name: 'Opțiuni de citire' })).not.toBeInTheDocument();
  });

  it('opens Opțiuni with a plain-language label and state for every control', async () => {
    const user = userEvent.setup();
    renderReader({ fontSize: 20 });
    const optionsButton = screen.getByRole('button', { name: 'Opțiuni' });
    expect(optionsButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(optionsButton);
    expect(optionsButton).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('region', { name: 'Opțiuni de citire' });
    expect(within(panel).getByText('Mărime text: 20 px')).toBeInTheDocument();
    expect(within(panel).getByText('Font: Serif')).toBeInTheDocument();
    for (const label of [
      'Derulare automată',
      'Ecran mereu aprins',
      'Citire cu voce (offline)',
      'Adaugă la favorite',
    ]) {
      expect(within(panel).getByRole('button', { name: new RegExp(label.replace(/[()]/g, '\\$&')) })).toBeVisible();
    }
    // The theme switch lives only in the header (one per screen)
    expect(within(panel).queryByRole('button', { name: /Temă/ })).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /Derulare automată/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('closes Opțiuni on Escape (focus back on the button) and on a tap outside', async () => {
    const user = userEvent.setup();
    renderReader();
    const optionsButton = screen.getByRole('button', { name: 'Opțiuni' });

    await user.click(optionsButton);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Opțiuni de citire' })).not.toBeInTheDocument();
    expect(optionsButton).toHaveFocus();

    await user.click(optionsButton);
    fireEvent.pointerDown(screen.getByRole('article'));
    expect(screen.queryByRole('region', { name: 'Opțiuni de citire' })).not.toBeInTheDocument();
  });

  it('shows the current font and only switches when the other font is chosen', async () => {
    const user = userEvent.setup();
    const { onToggleReadingFont } = renderReader({ readingFont: 'serif' });
    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));

    const serif = screen.getByRole('button', { name: 'Serif' });
    const sans = screen.getByRole('button', { name: 'Sans' });
    expect(serif).toHaveAttribute('aria-pressed', 'true');
    expect(sans).toHaveAttribute('aria-pressed', 'false');

    await user.click(serif);
    expect(onToggleReadingFont).not.toHaveBeenCalled();
    await user.click(sans);
    expect(onToggleReadingFont).toHaveBeenCalledTimes(1);
  });

  it('auto-scroll closes the panel and leaves a visible stop button', async () => {
    const user = userEvent.setup();
    renderReader();
    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));
    await user.click(screen.getByRole('button', { name: /Derulare automată/ }));

    expect(screen.queryByRole('region', { name: 'Opțiuni de citire' })).not.toBeInTheDocument();
    const stop = screen.getByRole('button', { name: 'Oprește derularea automată' });
    await user.click(stop);
    expect(screen.queryByRole('button', { name: 'Oprește derularea automată' })).not.toBeInTheDocument();
  });

  it('the voice reader shows a visible stop button while it speaks', async () => {
    const user = userEvent.setup();
    renderReader();
    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));
    await user.click(screen.getByRole('button', { name: /Citire cu voce/ }));

    expect(mockSpeak).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Oprește citirea vocală' }));
    expect(mockStopSpeaking).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Oprește citirea vocală' })).not.toBeInTheDocument();
  });

  it('favourite stays one tap away inside Opțiuni', async () => {
    const user = userEvent.setup();
    const { onToggleFavorite } = renderReader({}, { isFavorite: true });
    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));

    await user.click(screen.getByRole('button', { name: 'Elimină de la favorite' }));
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
  });

  it('turns "Ecran mereu aprins" back off when another text opens', async () => {
    const user = userEvent.setup();
    const release = vi.fn(async () => undefined);
    vi.mocked(requestScreenWakeLock).mockResolvedValueOnce({ release });
    const props = {
      sections: [{ paragraphs: ['Tatăl nostru, Care ești în ceruri, sfințească-se numele Tău.'] }],
      preferences: DEFAULT_PREFERENCES,
      onBack: vi.fn(),
      onChangeFontSize: vi.fn(),
      onToggleReadingFont: vi.fn(),
    };
    const { rerender } = render(<TextReader title="Tatăl nostru" {...props} />);

    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));
    await user.click(screen.getByRole('button', { name: /Ecran mereu aprins/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Ecran mereu aprins/ })).toHaveAttribute(
        'aria-pressed',
        'true'
      )
    );

    // Another prayer opens: the lock is released and the panel must say so
    rerender(<TextReader title="Psalmul 50" {...props} />);
    expect(release).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Opțiuni' }));
    const row = screen.getByRole('button', { name: /Ecran mereu aprins/ });
    expect(row).toHaveAttribute('aria-pressed', 'false');
    expect(within(row).getByText('Oprit')).toBeInTheDocument();
  });
});
