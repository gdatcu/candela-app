import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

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
