import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { loadPreferences } from '../../services/localStore';
import { clearLivesMemoryCache } from '../../services/livesLoader';
import { getCalendarDay } from '../../services/orthodoxCalendar';
import type { SaintLife, SaintLivesMonth } from '../../types/orthodox';
import { SaintLifeView, formatLifeDay } from './SaintLifeView';
import { TodayCard } from './TodayCard';

// Read the month files from disk, like tests/security/livesDataIntegrity.test.ts, instead of importing
// ~450 KB of JSON per month as a module.
const readMonth = (mm: string): SaintLivesMonth =>
  JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'public/data/lives', `${mm}.json`), 'utf8')) as SaintLivesMonth;
const january = readMonth('01');
const february = readMonth('02');
const march = readMonth('03');
const april = readMonth('04');
const may = readMonth('05');
const june = readMonth('06');
const lifeOf = (day: string): SaintLife =>
  [...january.lives, ...february.lives, ...march.lives, ...april.lives, ...may.lives, ...june.lives].find((l) => l.day === day)!;
const monthFor = (url: string): SaintLivesMonth =>
  url.endsWith('/06.json')
    ? june
    : url.endsWith('/05.json')
      ? may
      : url.endsWith('/04.json')
        ? april
        : url.endsWith('/03.json')
          ? march
          : url.endsWith('/02.json')
            ? february
            : january;

function serveLives() {
  const fetchMock = vi.fn(
    async (url: string) =>
      ({ ok: true, status: 200, json: async () => monthFor(url) }) as unknown as Response
  );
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
    expect(formatLifeDay('02-29')).toBe('29 februarie');
    expect(formatLifeDay('03-25')).toBe('25 martie');
    expect(formatLifeDay('04-23')).toBe('23 aprilie');
    expect(formatLifeDay('05-21')).toBe('21 mai');
    expect(formatLifeDay('06-24')).toBe('24 iunie');
  });

  it('opens the life in the reader with its sections, its sources and a link to report a mistake', async () => {
    const fetchSpy = serveLives();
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
    serveLives();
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

  it('in the app: Azi in February opens the day\u2019s life from the February file', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 1, 10, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('02-10');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/02.json');
  });

  it('in the app: Azi on 25 March opens the Annunciation from the March file', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 25, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('03-25');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/03.json');
  });

  it('in the app: Azi on 23 April opens St George from the April file', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 3, 23, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('04-23');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/04.json');
  });

  it('in the app: Azi on 21 May opens Sts Constantine and Helen from the May file', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 4, 21, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('05-21');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/05.json');
  });

  it('in the app: Azi on 24 June opens the Nativity of St John the Baptist from the June file', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 5, 24, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('06-24');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/06.json');
  });
});
