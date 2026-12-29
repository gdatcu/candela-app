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

const PSALMI: BibleBook = {
  id: 'psalmi',
  name: 'Psalmii',
  testament: 'VT',
  chapters: [
    {
      number: 1,
      heading: 'Psalmul lui David.',
      verses: [{ number: 1, text: 'Fericit bărbatul, care n-a umblat în sfatul necredincioșilor.' }],
    },
  ],
};

const LONG_OPENING = `În anul al doilea al împărăției lui Artaxercs cel mare, vis a văzut Mardoheu. ${'Și iată glas și tulburare, tunete și cutremur. '.repeat(8)}`;

const ESTERA: BibleBook = {
  id: 'estera',
  name: 'Cartea Esterei',
  testament: 'VT',
  chapters: [
    {
      number: 1,
      heading: LONG_OPENING,
      verses: [{ number: 1, text: 'Și a fost după cuvintele acestea în zilele lui Artaxercs.' }],
    },
  ],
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

describe('BibleView chapter headings (verse 0 of the 1914 text)', () => {
  beforeEach(() => {
    mockedLoad.mockReset();
  });

  async function openFirstChapter(bookName: RegExp, book: BibleBook) {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValueOnce(book);
    renderBible();
    await user.click(screen.getByRole('tab', { name: 'Vechiul Testament' }));
    await user.click(screen.getByRole('button', { name: bookName }));
    await user.click(await screen.findByRole('button', { name: '1' }));
  }

  it('shows a psalm title as a small heading above verse 1, not as a numbered verse', async () => {
    await openFirstChapter(/^Psalmii/, PSALMI);

    const title = screen.getByRole('heading', { level: 3, name: 'Psalmul lui David.' });
    expect(title.closest('button')).toBeNull();
    expect(screen.queryByRole('button', { name: /Psalmul lui David/ })).not.toBeInTheDocument();

    const firstVerse = screen.getByRole('button', { name: /Fericit bărbatul/ });
    expect(firstVerse.querySelector('sup')).toHaveTextContent('1');
    // The heading comes before verse 1 in the reading order
    expect(title.compareDocumentPosition(firstVerse) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows a long opening (Estera 1) as an unnumbered paragraph, not as a heading', async () => {
    await openFirstChapter(/^Cartea Esterei/, ESTERA);

    const opening = screen.getByText(LONG_OPENING.trim());
    expect(opening.tagName).toBe('P');
    expect(opening.closest('button')).toBeNull();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Și a fost după cuvintele acestea/ })).toBeInTheDocument();
  });
});

/** A book file with one short verse in each of the given chapters (the footer only needs the numbers). */
function bookWithChapters(
  id: string,
  name: string,
  testament: BibleBook['testament'],
  numbers: number[]
): BibleBook {
  return {
    id,
    name,
    testament,
    chapters: numbers.map((number) => ({
      number,
      verses: [{ number: 1, text: `Versetul 1 din capitolul ${number}.` }],
    })),
  };
}

/** The labels of the previous/next chapter buttons under the chapter, in page order. */
function chapterButtonLabels() {
  return screen
    .queryAllByRole('button', { name: /^Cap\. \d+$/ })
    .map((button) => button.textContent);
}

describe('BibleView previous/next chapter buttons (no "Cap. 0")', () => {
  beforeEach(() => {
    mockedLoad.mockReset();
  });

  async function openChapter(book: BibleBook, bookName: RegExp, chapter: number, tab?: string) {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue(book);
    renderBible();
    if (tab) await user.click(screen.getByRole('tab', { name: tab }));
    await user.click(screen.getByRole('button', { name: bookName }));
    await user.click(await screen.findByRole('button', { name: String(chapter) }));
    expect(await screen.findByText(`Versetul 1 din capitolul ${chapter}.`)).toBeInTheDocument();
    return user;
  }

  it('chapter 1 shows only the next-chapter button, a middle chapter shows both', async () => {
    const user = await openChapter(
      bookWithChapters('matei', 'Sfânta Evanghelie după Matei', 'NT', [1, 2, 3]),
      /Sfânta Evanghelie după Matei/,
      1
    );
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);
    expect(screen.queryByText('Cap. 0')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cap. 2' }));
    expect(await screen.findByText('Versetul 1 din capitolul 2.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 1', 'Cap. 3']);
  });

  it('the last chapter (Matei 28) shows only the previous-chapter button', async () => {
    await openChapter(
      bookWithChapters('matei', 'Sfânta Evanghelie după Matei', 'NT', [27, 28]),
      /Sfânta Evanghelie după Matei/,
      28
    );
    expect(chapterButtonLabels()).toEqual(['Cap. 27']);
    expect(screen.queryByText('Cap. 29')).not.toBeInTheDocument();
  });

  it('Psaltire: Ps. 1 opened from Catisma 1 has no "Cap. 0"', async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue(bookWithChapters('psalmi', 'Psalmii', 'VT', [1, 2]));
    renderBible();
    await user.click(screen.getByRole('tab', { name: 'Psaltire (20 Catisme)' }));
    // Catisma 1 is open at first
    await user.click(screen.getByRole('button', { name: 'Ps. 1' }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);
    expect(screen.queryByText('Cap. 0')).not.toBeInTheDocument();
  });

  it('Psalm 151, the last psalm, has no "Cap. 152"', async () => {
    await openChapter(
      bookWithChapters('psalmi', 'Psalmii', 'VT', [150, 151]),
      /^Psalmii/,
      151,
      'Vechiul Testament'
    );
    expect(chapterButtonLabels()).toEqual(['Cap. 150']);
    expect(screen.queryByText('Cap. 152')).not.toBeInTheDocument();
  });

  it('a one-chapter book (Avdie) shows no chapter buttons at all', async () => {
    await openChapter(bookWithChapters('avdie', 'Avdie', 'VT', [1]), /^Avdie/, 1, 'Vechiul Testament');
    expect(chapterButtonLabels()).toEqual([]);
    expect(screen.queryByText(/^Cap\. \d+$/)).not.toBeInTheDocument();
  });
});
