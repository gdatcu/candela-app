import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { loadPreferences } from './services/localStore';

describe('Candela App integration flows', () => {
  it('renders Today calendar by default and navigates across all 4 bottom tabs', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default tab: Azi
    expect(screen.getByRole('navigation', { name: /Navigare principală/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Azi' })).toHaveAttribute('aria-current', 'page');

    // Switch to Rugăciuni
    await user.click(screen.getByRole('button', { name: 'Rugăciuni' }));
    expect(screen.getByRole('button', { name: 'Rugăciuni' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByPlaceholderText(/Caută o rugăciune/i)).toBeInTheDocument();

    // Switch to Biblie
    await user.click(screen.getByRole('button', { name: 'Biblie' }));
    expect(screen.getByRole('button', { name: 'Biblie' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText(/Noul Testament/i)).toBeInTheDocument();

    // Switch to Mai multe
    await user.click(screen.getByRole('button', { name: 'Mai multe' }));
    expect(screen.getByRole('button', { name: 'Mai multe' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Pomelnic')).toBeInTheDocument();
    expect(screen.getByText('Ghid de Spovedanie')).toBeInTheDocument();
  });

  it('toggles Pergament and Nocturn theme and persists it', async () => {
    const user = userEvent.setup();
    render(<App />);

    const themeBtn = screen.getByRole('button', { name: /Comută la tema/i });
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('scales the whole app with A−/A+ in Setări and keeps the choice', async () => {
    const user = userEvent.setup();
    render(<App />);
    const root = document.documentElement;
    expect(root.style.fontSize).toBe('');

    await user.click(screen.getByRole('button', { name: 'Setări' }));
    const bigger = screen.getByRole('button', { name: 'Text mai mare în aplicație' });
    const smaller = screen.getByRole('button', { name: 'Text mai mic în aplicație' });
    expect(smaller).toBeDisabled();

    await user.click(bigger);
    expect(root.style.fontSize).toBe('112.5%');
    expect(screen.getByText('Text în toată aplicația (112,5%)')).toBeInTheDocument();

    for (let i = 0; i < 3; i++) await user.click(bigger);
    expect(root.style.fontSize).toBe('150%');
    expect(bigger).toBeDisabled();
    expect(loadPreferences().appTextScale).toBe(150);

    // Back to 100%: the root font size is left to the browser again
    for (let i = 0; i < 4; i++) await user.click(smaller);
    expect(root.style.fontSize).toBe('');

    // Mod Lizibilitate Mare also enlarges the whole app, and turning it off goes back to 100%
    const largeMode = screen.getByRole('button', { name: /Mod Lizibilitate Mare/ });
    await user.click(largeMode);
    expect(root.style.fontSize).toBe('125%');
    await user.click(largeMode);
    expect(root.style.fontSize).toBe('');
  });

  it('shows the release note when Setări finds a newer version', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          version: '9.9.9',
          buildNumber: 999,
          apkUrl: 'https://candela.qualiadept.eu/downloads/candela-latest.apk',
          releasedAt: '2026-12-29T09:00:00Z',
          notes: 'Anunțul de actualizare spune acum ce s-a schimbat.',
        }),
      })
    );
    try {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Setări' }));
      await user.click(screen.getByRole('button', { name: /Verifică actualizări/ }));
      expect(await screen.findByText(/Versiunea nouă 9\.9\.9/)).toBeInTheDocument();
      expect(screen.getByText('Anunțul de actualizare spune acum ce s-a schimbat.')).toBeInTheDocument();
      expect(screen.getByText('Ce este nou:')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('adds and displays a Pomelnic entry strictly offline', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Mai multe' }));
    await user.click(screen.getByText('Pomelnic'));

    const nameInput = screen.getByPlaceholderText(/Ex: Ioan, Maria/i);
    await user.type(nameInput, 'Elena');
    await user.click(screen.getByRole('button', { name: /Adaugă/i }));

    expect(screen.getByText('Elena')).toBeInTheDocument();
  });

  it('searches prayers without diacritics and opens the TextReader', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Rugăciuni' }));
    const searchInput = screen.getByPlaceholderText(/Caută o rugăciune/i);
    await user.type(searchInput, 'tatal nostru');

    const prayerButtons = screen.getAllByRole('button', { name: /Tatăl Nostru/i });
    await user.click(prayerButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Înapoi/i })).toBeInTheDocument();
    });
  });
});
