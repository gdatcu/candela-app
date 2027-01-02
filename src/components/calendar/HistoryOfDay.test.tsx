import fs from 'node:fs';
import path from 'node:path';
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearHistoryMemoryCache } from '../../services/historyLoader';
import type { HistoryMonth } from '../../types/orthodox';
import { formatHistoryDate, HistoryOfDay } from './HistoryOfDay';

// Read the real month file from disk, as the data integrity test does
const january = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/data/history', '01.json'), 'utf8')
) as HistoryMonth;

describe('„Pe această zi” on Azi', () => {
  beforeEach(() => clearHistoryMemoryCache());
  afterEach(() => vi.unstubAllGlobals());

  it('formats the date of the event in Romanian', () => {
    expect(formatHistoryDate({ day: '01-24', year: 1859 })).toBe('24 ianuarie 1859');
    expect(formatHistoryDate({ day: '12-01', year: 1918 })).toBe('1 decembrie 1918');
  });

  it('shows the day\u2019s event with its kind, date, text and sources', async () => {
    const event = january.events[0];
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => january }) as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);
    render(<HistoryOfDay monthDayKey={event.day} />);
    const card = await screen.findByRole('region', { name: event.title });
    expect(fetchMock).toHaveBeenCalledWith('/data/history/01.json');
    expect(within(card).getByRole('heading', { level: 2, name: 'Pe această zi' })).toBeInTheDocument();
    expect(within(card).getByText(event.kind === 'bor' ? 'Din istoria Bisericii' : 'Din istoria României')).toBeInTheDocument();
    expect(within(card).getByText(new RegExp(`^${formatHistoryDate(event)}`))).toBeInTheDocument();
    for (const paragraph of event.paragraphs) expect(within(card).getByText(paragraph)).toBeInTheDocument();
    expect(within(card).getByText(`Surse (${event.sources.length})`)).toBeInTheDocument();
    for (const source of event.sources) {
      const link = within(card).getByRole('link', { name: source.title, hidden: true });
      expect(link).toHaveAttribute('href', source.url);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('shows nothing when the month cannot be loaded (offline before the first visit)', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('offline');
    });
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<HistoryOfDay monthDayKey={january.events[0].day} />);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('Pe această zi')).not.toBeInTheDocument();
  });
});
