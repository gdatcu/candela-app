import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { loadPreferences } from '../../services/localStore';
import { clearLivesMemoryCache } from '../../services/livesLoader';
import { getCalendarDay } from '../../services/orthodoxCalendar';
import type { SaintLife, SaintLivesMonth } from '../../types/orthodox';
import januaryRaw from '../../../public/data/lives/01.json';
import { SaintLifeView, formatLifeDay } from './SaintLifeView';
import { TodayCard } from './TodayCard';

const january = januaryRaw as unknown as SaintLivesMonth;
const lifeOf = (day: string): SaintLife => january.lives.find((l) => l.day === day)!;

function serveJanuary() {
  const fetchMock = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => january }) as unknown as Response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('Saint life reader', () => {
  beforeEach(() => clearLivesMemoryCache());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('formats the day in Romanian', () => {
    expect(formatLifeDay('01-07')).toBe('7 ianuarie');
    expect(formatLifeDay('01-30')).toBe('30 ianuarie');
  });

  it('opens the life in the reader with its sections, its sources and a link to report a mistake', async () => {
    const fetchSpy = serveJanuary();
    const life = lifeOf('01-17');
    const onBack = vi.fn();
    const user = userEvent.setup();
    render(
      <SaintLifeView
        monthDayKey="01-17"
        preferences={loadPreferences()}
        onBack={onBack}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/01.json');
    expect(screen.getByText('Pomenit în calendar pe 17 ianuarie')).toBeInTheDocument();
    for (const section of life.sections) {
      expect(screen.getByRole('heading', { level: 3, name: section.heading })).toBeInTheDocument();
    }
    for (const source of life.sources) {
      const link = screen.getByRole('link', { name: source.title });
      expect(link).toHaveAttribute('href', source.url);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    const report = screen.getByRole('link', { name: 'Semnalează o greșeală' });
    expect(report.getAttribute('href')).toMatch(/^https:\/\/github\.com\/gdatcu\/candela-app\/issues\/new\?title=/);
    expect(report).toHaveAttribute('target', '_blank');
    // The reader's own controls (text size, Opțiuni) are there
    expect(screen.getByRole('button', { name: 'Mărește textul' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Înapoi la listă' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('says how to read it offline when the month cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    const onBack = vi.fn();
    render(
      <SaintLifeView
        monthDayKey="01-17"
        preferences={loadPreferences()}
        onBack={onBack}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByText(/Viața nu a putut fi încărcată/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Înapoi la Azi' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('Azi keeps the short line and shows the button only when a life exists', async () => {
    const onOpenLife = vi.fn();
    const day = getCalendarDay(new Date(2027, 0, 1));
    const { rerender } = render(
      <TodayCard day={day} onPrevDay={vi.fn()} onNextDay={vi.fn()} onResetToday={vi.fn()} onOpenLife={onOpenLife} />
    );
    expect(screen.getByRole('button', { name: 'Sinaxar' })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    expect(onOpenLife).toHaveBeenCalledTimes(1);
    rerender(<TodayCard day={day} onPrevDay={vi.fn()} onNextDay={vi.fn()} onResetToday={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Citește viața întreagă' })).not.toBeInTheDocument();
  });

  it('in the app: Azi in January opens the day\u2019s life and goes back; December has no button', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 7, 10, 0, 0));
    serveJanuary();
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('01-07');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Înapoi la listă' }));
    expect(screen.getByRole('button', { name: 'Citește viața întreagă' })).toBeInTheDocument();
    unmount();

    vi.setSystemTime(new Date(2026, 11, 31, 10, 0, 0));
    render(<App />);
    expect(screen.getByText('Sfinții zilei')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Citește viața întreagă' })).not.toBeInTheDocument();
  });
});
