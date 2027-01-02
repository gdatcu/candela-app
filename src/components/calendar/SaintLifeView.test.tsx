import fs from 'node:fs';
import path from 'node:path';
import { render, screen, within } from '@testing-library/react';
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
const july = readMonth('07');
const lifeOf = (day: string): SaintLife =>
  [...january.lives, ...february.lives, ...march.lives, ...april.lives, ...may.lives, ...june.lives, ...july.lives].find((l) => l.day === day)!;
const monthFor = (url: string): SaintLivesMonth =>
  url.endsWith('/07.json')
    ? july
    : url.endsWith('/06.json')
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
    expect(formatLifeDay('07-20')).toBe('20 iulie');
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
    expect(screen.getByText('Pomenire în calendar: 17 ianuarie')).toBeInTheDocument();
    // Every calendar line of the day is told (item 29): St Anthony the New of Veria has his own section
    expect(life.saints).toContain('Sfântul Cuvios Antonie cel Nou din Veria');
    expect(screen.queryByText(/Tot în această zi/)).not.toBeInTheDocument();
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

  it('names the saints of the page under the title, each linked to the start of its part', async () => {
    serveLives();
    const life = lifeOf('01-02');
    const { unmount } = render(
      <SaintLifeView
        monthDayKey="01-02"
        preferences={loadPreferences()}
        onBack={vi.fn()}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Sfinții din această pagină' });
    expect(within(nav).getByText('În această pagină:')).toBeInTheDocument();
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(life.saints);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(life.saintStarts!.map((i) => `#reader-sec-${i}`));
    // Serafim of Sarov's part starts at his own section, which names him
    expect(document.getElementById(`reader-sec-${life.saintStarts![1]}`)).toHaveTextContent(/Serafim/);
    unmount();

    // A page with a single calendar line has no such list
    render(
      <SaintLifeView
        monthDayKey="02-10"
        preferences={loadPreferences()}
        onBack={vi.fn()}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: lifeOf('02-10').title })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sfinții din această pagină' })).not.toBeInTheDocument();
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

  it('calls a feast a feast and names any calendar line a page does not tell', async () => {
    serveLives();
    const { unmount } = render(
      <SaintLifeView
        monthDayKey="01-01"
        preferences={loadPreferences()}
        onBack={vi.fn()}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: lifeOf('01-01').title })).toBeInTheDocument();
    expect(screen.getByText('Praznic în calendar: 1 ianuarie')).toBeInTheDocument();
    // 1 January tells all three calendar lines, St Emilia included (item 29)
    expect(screen.queryByText(/Tot în această zi/)).not.toBeInTheDocument();
    unmount();

    // A page that leaves a calendar line out (as a month after June may) names it, so nothing seems told that is not
    clearLivesMemoryCache();
    const withoutEmilia: SaintLivesMonth = {
      ...january,
      lives: january.lives.map((l) => (l.day === '01-01' ? { ...l, saints: l.saints.slice(0, 2) } : l)),
    };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => withoutEmilia }) as unknown as Response));
    const partial = render(
      <SaintLifeView
        monthDayKey="01-01"
        preferences={loadPreferences()}
        onBack={vi.fn()}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: lifeOf('01-01').title })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Tot în această zi, calendarul mai pomenește: Sfânta Emilia (mama Sfântului Vasile cel Mare). Candela va adăuga și aceste pomeniri.'
      )
    ).toBeInTheDocument();
    partial.unmount();
    serveLives();

    // 29 June: the feast of Sts Peter and Paul, whose page tells the day's only calendar line
    render(
      <SaintLifeView
        monthDayKey="06-29"
        preferences={loadPreferences()}
        onBack={vi.fn()}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
      />
    );
    expect(await screen.findByRole('heading', { level: 2, name: lifeOf('06-29').title })).toBeInTheDocument();
    expect(screen.getByText('Praznic în calendar: 29 iunie')).toBeInTheDocument();
    expect(screen.queryByText(/Tot în această zi/)).not.toBeInTheDocument();
  });

  it('Azi keeps the short line and shows the button only when a life exists', async () => {
    const onOpenLife = vi.fn();
    const day = getCalendarDay(new Date(2027, 0, 1));
    const { rerender } = render(
      <TodayCard day={day} onPrevDay={vi.fn()} onNextDay={vi.fn()} onResetToday={vi.fn()} onOpenLife={onOpenLife} />
    );
    expect(screen.getByRole('button', { name: 'Sinaxar' })).toBeInTheDocument();
    // 1 January is a feast (the Circumcision of the Lord): the button does not call it a „viață”
    await userEvent.setup().click(screen.getByRole('button', { name: 'Citește despre praznic' }));
    expect(onOpenLife).toHaveBeenCalledTimes(1);
    rerender(<TodayCard day={day} onPrevDay={vi.fn()} onNextDay={vi.fn()} onResetToday={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^Citește/ })).not.toBeInTheDocument();
  });

  it('in the app: Azi in January opens the day\u2019s life and goes back; December has no button', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 7, 10, 0, 0));
    serveLives();
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    // 7 January: the Synaxis of St John the Baptist, a feast
    await user.click(screen.getByRole('button', { name: 'Citește despre praznic' }));
    const life = lifeOf('01-07');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Înapoi la listă' }));
    expect(screen.getByRole('button', { name: 'Citește despre praznic' })).toBeInTheDocument();
    unmount();

    vi.setSystemTime(new Date(2026, 11, 31, 10, 0, 0));
    render(<App />);
    expect(screen.getByText('Sfinții zilei')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Citește/ })).not.toBeInTheDocument();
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
    await user.click(screen.getByRole('button', { name: 'Citește despre praznic' }));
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
    await user.click(screen.getByRole('button', { name: 'Citește viețile sfinților' }));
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
    await user.click(screen.getByRole('button', { name: 'Citește despre praznic' }));
    const life = lifeOf('06-24');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/06.json');
  });

  it('in the app: Azi on 20 July opens the Prophet Elijah from the July file, with no untold line', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 6, 20, 10, 0, 0));
    const fetchSpy = serveLives();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Citește viața întreagă' }));
    const life = lifeOf('07-20');
    expect(await screen.findByRole('heading', { level: 2, name: life.title })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/data/lives/07.json');
    expect(screen.queryByText(/Tot în această zi/)).not.toBeInTheDocument();
  });

  it('in the app: the logo and the name go back to Azi on today\u2019s date, from another day, a life or another tab', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 7, 10, 0, 0));
    serveLives();
    const user = userEvent.setup();
    render(<App />);
    const logo = () => screen.getByRole('button', { name: /mergi la ziua de azi/ });
    expect(screen.getByRole('heading', { level: 1 })).toContainElement(logo());

    // Another day (8 January, St George the Chozebite and St Domnica: two lives) -> today (7 January, a feast)
    await user.click(screen.getByRole('button', { name: 'Ziua următoare' }));
    expect(screen.getByRole('button', { name: 'Citește viețile sfinților' })).toBeInTheDocument();
    await user.click(logo());
    expect(screen.getByRole('button', { name: 'Citește despre praznic' })).toBeInTheDocument();

    // A life open in the reader -> the day card
    await user.click(screen.getByRole('button', { name: 'Citește despre praznic' }));
    expect(await screen.findByRole('heading', { level: 2, name: lifeOf('01-07').title })).toBeInTheDocument();
    await user.click(logo());
    expect(screen.queryByRole('heading', { level: 2, name: lifeOf('01-07').title })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Citește despre praznic' })).toBeInTheDocument();

    // Another tab -> Azi
    await user.click(screen.getByRole('button', { name: 'Rugăciuni' }));
    expect(screen.getByRole('button', { name: 'Rugăciuni' })).toHaveAttribute('aria-current', 'page');
    await user.click(logo());
    expect(screen.getByRole('button', { name: 'Azi' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Citește despre praznic' })).toBeInTheDocument();
  });
});
