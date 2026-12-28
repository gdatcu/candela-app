import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBibleBook } from '../../services/bibleLoader';
import { DEFAULT_PREFERENCES } from '../../services/localStore';
import type { BibleBook } from '../../types/orthodox';
import { BibleView } from './BibleView';

vi.mock('../../services/bibleLoader', () => ({
  loadBibleBook: vi.fn(),
}));

const mockedLoad = vi.mocked(loadBibleBook);

const MATEI: BibleBook = {
  id: 'matei',
  name: 'Sfânta Evanghelie după Matei',
  testament: 'NT',
  chapters: [{ number: 1, verses: [{ number: 1, text: 'Cartea neamului lui Iisus Hristos.' }] }],
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderBible() {
  render(
    <BibleView
      preferences={DEFAULT_PREFERENCES}
      bookmarks={[]}
      readingProgress={null}
      onChangeFontSize={vi.fn()}
      onToggleReadingFont={vi.fn()}
      onSaveProgress={vi.fn()}
      onUpsertBookmark={vi.fn()}
      onRemoveBookmark={vi.fn()}
    />
  );
}

describe('BibleView loading feedback', () => {
  beforeEach(() => {
    mockedLoad.mockReset();
  });

  it('answers the tap at once with a loading message, then shows the chapters', async () => {
    const user = userEvent.setup();
    const pending = deferred<BibleBook>();
    mockedLoad.mockReturnValueOnce(pending.promise);
    renderBible();

    await user.click(screen.getByRole('button', { name: /Sfânta Evanghelie după Matei/ }));

    // The chapter screen opens before the book file has arrived
    expect(screen.getByRole('heading', { name: 'Sfânta Evanghelie după Matei' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Se încarcă Sfânta Evanghelie după Matei…');
    expect(screen.queryByRole('button', { name: '1' })).not.toBeInTheDocument();

    pending.resolve(MATEI);
    expect(await screen.findByRole('button', { name: '1' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says when a book could not load and lets the user try again', async () => {
    const user = userEvent.setup();
    mockedLoad.mockRejectedValueOnce(new Error('HTTP 503 loading matei'));
    mockedLoad.mockResolvedValueOnce(MATEI);
    renderBible();

    await user.click(screen.getByRole('button', { name: /Sfânta Evanghelie după Matei/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cartea nu s-a putut încărca.');

    await user.click(screen.getByRole('button', { name: 'Încearcă din nou' }));
    expect(await screen.findByRole('button', { name: '1' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mockedLoad).toHaveBeenCalledTimes(2);
  });

  it('opens the reader with a loading message for "Continuă lectura" instead of an empty chapter', async () => {
    const user = userEvent.setup();
    const pending = deferred<BibleBook>();
    mockedLoad.mockReturnValueOnce(pending.promise);
    render(
      <BibleView
        preferences={DEFAULT_PREFERENCES}
        bookmarks={[]}
        readingProgress={{
          bookId: 'matei',
          bookName: 'Sfânta Evanghelie după Matei',
          chapter: 1,
          updatedAt: '2026-12-28T10:00:00.000Z',
        }}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
        onSaveProgress={vi.fn()}
        onUpsertBookmark={vi.fn()}
        onRemoveBookmark={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /Capitolul 1/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Se încarcă');
    expect(screen.queryByText(/nu a fost importat/)).not.toBeInTheDocument();

    pending.resolve(MATEI);
    expect(await screen.findByText('Cartea neamului lui Iisus Hristos.')).toBeInTheDocument();
  });
});
