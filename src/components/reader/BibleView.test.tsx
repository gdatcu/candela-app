import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBibleBook } from '../../services/bibleLoader';
import { DEFAULT_PREFERENCES } from '../../services/localStore';
import type { BibleBook, VerseBookmark } from '../../types/orthodox';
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

/** The previous/next chapter buttons under the chapter (their full names), in page order. */
function chapterButtonLabels() {
  const nav = screen.queryByRole('navigation', { name: 'Alte capitole' });
  return nav ? within(nav).getAllByRole('button').map((button) => button.textContent) : [];
}

/** Books by id for the loader mock: each one with a verse in the given chapters. */
function loaderFor(books: Record<string, BibleBook>) {
  mockedLoad.mockImplementation(async (id: string) => {
    const book = books[id];
    if (!book) throw new Error(`HTTP 404 loading ${id}`);
    return book;
  });
}

describe('BibleView previous/next chapter buttons (no "Cap. 0", on into the next book)', () => {
  beforeEach(() => {
    mockedLoad.mockReset();
  });

  async function openChapter(book: BibleBook, bookName: RegExp, chapter: number, tab?: string) {
    const user = userEvent.setup();
    if (!mockedLoad.getMockImplementation()) mockedLoad.mockResolvedValue(book);
    renderBible();
    if (tab) await user.click(screen.getByRole('tab', { name: tab }));
    await user.click(screen.getByRole('button', { name: bookName }));
    await user.click(await screen.findByRole('button', { name: String(chapter) }));
    expect(await screen.findByText(`Versetul 1 din capitolul ${chapter}.`)).toBeInTheDocument();
    return user;
  }

  it('Facerea 1 has nothing before it, a middle chapter shows both chapters', async () => {
    const user = await openChapter(
      bookWithChapters('facerea', 'Facerea (Geneza)', 'VT', [1, 2, 3]),
      /^Facerea \(Geneza\)/,
      1,
      'Vechiul Testament'
    );
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);
    expect(screen.queryByText('Cap. 0')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cap. 2' }));
    expect(await screen.findByText('Versetul 1 din capitolul 2.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 1', 'Cap. 3']);
  });

  it('lets the chapter buttons wrap on a narrow screen with large text, the next one staying on the right', async () => {
    await openChapter(
      bookWithChapters('facerea', 'Facerea (Geneza)', 'VT', [1, 2, 3]),
      /^Facerea \(Geneza\)/,
      2,
      'Vechiul Testament'
    );
    const nav = screen.getByRole('navigation', { name: 'Alte capitole' });
    // At 150% on a 360 px phone "Cap. 1" and "Cap. 3" don't fit side by side (the e2e test measures it)
    expect(nav).toHaveClass('flex-wrap');
    const [previous, next] = within(nav).getAllByRole('button');
    expect(previous).toHaveTextContent('Cap. 1');
    expect(next).toHaveTextContent('Cap. 3');
    expect(next).toHaveClass('ml-auto');
  });

  it('makes the whole verse row the tap target: the button takes the row padding and is at least 44 px tall', async () => {
    await openChapter(
      bookWithChapters('facerea', 'Facerea (Geneza)', 'VT', [1, 2, 3]),
      /^Facerea \(Geneza\)/,
      2,
      'Vechiul Testament'
    );
    // On 2.6.32 the row's py-2 sat outside the button, so a one-line verse was a 32 px target on desktop at 150%
    const verse = screen.getByRole('button', { name: /Versetul 1 din capitolul 2\./ });
    expect(verse).toHaveClass('-my-2', 'py-2', 'min-h-[44px]', 'block', 'w-full');
  });

  it('the last chapter (Matei 28) opens Marcu 1, and Marcu 1 goes back to Matei 28', async () => {
    const onSaveProgress = vi.fn();
    loaderFor({
      matei: bookWithChapters('matei', 'Sfânta Evanghelie după Matei', 'NT', [27, 28]),
      marcu: bookWithChapters('marcu', 'Sfânta Evanghelie după Marcu', 'NT', [1, 2]),
    });
    const user = userEvent.setup();
    render(
      <BibleView
        preferences={DEFAULT_PREFERENCES}
        bookmarks={[]}
        readingProgress={null}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
        onSaveProgress={onSaveProgress}
        onUpsertBookmark={vi.fn()}
        onRemoveBookmark={vi.fn()}
      />
    );
    await user.click(screen.getByRole('button', { name: /Sfânta Evanghelie după Matei/ }));
    await user.click(await screen.findByRole('button', { name: '28' }));
    expect(await screen.findByText('Versetul 1 din capitolul 28.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual([
      'Cap. 27',
      'Cartea următoare: Sfânta Evanghelie după Marcu, Mc. 1',
    ]);
    expect(screen.queryByText('Cap. 29')).not.toBeInTheDocument();
    // The short name is the visible text; the full name before it is for screen readers
    expect(screen.getByText('Mc. 1').tagName).toBe('SPAN');

    await user.click(screen.getByRole('button', { name: /Mc\. 1$/ }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(mockedLoad).toHaveBeenCalledWith('marcu');
    expect(screen.getByRole('heading', { name: 'Sfânta Evanghelie după Marcu' })).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual([
      'Cartea anterioară: Sfânta Evanghelie după Matei, Mt. 28',
      'Cap. 2',
    ]);
    // "Continuă lectura" follows the reader into the next book
    expect(onSaveProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ bookId: 'marcu', chapter: 1 })
    );

    await user.click(screen.getByRole('button', { name: /Mt\. 28$/ }));
    expect(await screen.findByText('Versetul 1 din capitolul 28.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sfânta Evanghelie după Matei' })).toBeInTheDocument();
  });

  it('Matei 1 goes back to the last book of the Old Testament (Rugăciunea regelui Manase)', async () => {
    await openChapter(
      bookWithChapters('matei', 'Sfânta Evanghelie după Matei', 'NT', [1, 2]),
      /Sfânta Evanghelie după Matei/,
      1
    );
    expect(chapterButtonLabels()).toEqual([
      'Cartea anterioară: Rugăciunea regelui Manase, Man. 1',
      'Cap. 2',
    ]);
  });

  it('the last chapter of the last book (Apocalipsa 22) has nothing after it', async () => {
    await openChapter(
      bookWithChapters('apocalipsa', 'Apocalipsa Sfântului Ioan Teologul', 'NT', [21, 22]),
      /^Apocalipsa/,
      22
    );
    expect(chapterButtonLabels()).toEqual(['Cap. 21']);
    expect(screen.queryByText('Cap. 23')).not.toBeInTheDocument();
  });

  it('a one-chapter book (Avdie) goes back to Ioil 3 and on to Iona 1', async () => {
    loaderFor({
      avdie: bookWithChapters('avdie', 'Avdie', 'VT', [1]),
      ioil: bookWithChapters('ioil', 'Ioil', 'VT', [1, 2, 3]),
      iona: bookWithChapters('iona', 'Iona', 'VT', [1, 2, 3, 4]),
    });
    const user = await openChapter(bookWithChapters('avdie', 'Avdie', 'VT', [1]), /^Avdie/, 1, 'Vechiul Testament');
    expect(chapterButtonLabels()).toEqual([
      'Cartea anterioară: Ioil, Ioil 3',
      'Cartea următoare: Iona, Ion. 1',
    ]);
    expect(screen.queryByText(/^Cap\. \d+$/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ioil 3$/ }));
    expect(await screen.findByText('Versetul 1 din capitolul 3.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ioil' })).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 2', 'Cartea următoare: Avdie, Avd. 1']);
  });

  it('Psaltire: Ps. 1 opened from Catisma 1 stays in the psalms (no "Cap. 0", no Iov)', async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue(bookWithChapters('psalmi', 'Psalmii', 'VT', [1, 2]));
    renderBible();
    await user.click(screen.getByRole('tab', { name: 'Psaltire (20 Catisme)' }));
    // Catisma 1 is open at first
    await user.click(screen.getByRole('button', { name: 'Ps. 1' }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);
    expect(screen.queryByText('Cap. 0')).not.toBeInTheDocument();

    // Still in the Psaltire after moving on one psalm
    await user.click(screen.getByRole('button', { name: 'Cap. 2' }));
    expect(await screen.findByText('Versetul 1 din capitolul 2.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cap. 1' }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);
  });

  it('Psaltire: Psalm 151 has nothing after it there', async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue(bookWithChapters('psalmi', 'Psalmii', 'VT', [150, 151]));
    renderBible();
    await user.click(screen.getByRole('tab', { name: 'Psaltire (20 Catisme)' }));
    await user.click(screen.getByRole('button', { name: /^Catisma 20/ }));
    await user.click(screen.getByRole('button', { name: 'Ps. 150' }));
    expect(await screen.findByText('Versetul 1 din capitolul 150.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cap. 151' }));
    expect(await screen.findByText('Versetul 1 din capitolul 151.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 150']);
    expect(screen.queryByText('Cap. 152')).not.toBeInTheDocument();
  });

  it('the Psalms opened from the book list are a book like any other: Ps. 151 goes on to Pilde 1', async () => {
    await openChapter(
      bookWithChapters('psalmi', 'Psalmii', 'VT', [150, 151]),
      /^Psalmii/,
      151,
      'Vechiul Testament'
    );
    expect(chapterButtonLabels()).toEqual([
      'Cap. 150',
      'Cartea următoare: Pildele lui Solomon, Pilde 1',
    ]);
    expect(screen.queryByText('Cap. 152')).not.toBeInTheDocument();
  });

  it('after the Psaltire, the chapter list of the Psalms is the whole book again', async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue(bookWithChapters('psalmi', 'Psalmii', 'VT', [1, 2]));
    renderBible();
    await user.click(screen.getByRole('tab', { name: 'Psaltire (20 Catisme)' }));
    await user.click(screen.getByRole('button', { name: 'Ps. 1' }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cap. 2']);

    // Înapoi goes to the chapter list of the Psalms; Ps. 1 from there is the book's first chapter
    await user.click(screen.getByRole('button', { name: /^Înapoi/ }));
    await user.click(await screen.findByRole('button', { name: '1' }));
    expect(await screen.findByText('Versetul 1 din capitolul 1.')).toBeInTheDocument();
    expect(chapterButtonLabels()).toEqual(['Cartea anterioară: Cartea lui Iov, Iov 42', 'Cap. 2']);
  });
});

describe('BibleView bookmarks saved on the 1988 text (before 2.6.24)', () => {
  const FACEREA = 'Facerea (Geneza)';
  const before = '2026-12-20T09:00:00.000Z';
  const after = '2026-12-30T09:00:00.000Z';
  const mark = (chapter: number, verse: number, createdAt = before): VerseBookmark => ({
    id: `facerea:${chapter}:${verse}`,
    bookId: 'facerea',
    bookName: FACEREA,
    chapter,
    verse,
    text: `Textul salvat la ${chapter}:${verse}.`,
    createdAt,
  });

  function renderWith(bookmarks: VerseBookmark[]) {
    return render(
      <BibleView
        preferences={DEFAULT_PREFERENCES}
        bookmarks={bookmarks}
        readingProgress={null}
        onChangeFontSize={vi.fn()}
        onToggleReadingFont={vi.fn()}
        onSaveProgress={vi.fn()}
        onUpsertBookmark={vi.fn()}
        onRemoveBookmark={vi.fn()}
      />
    );
  }

  const notice = () => screen.queryByRole('region', { name: 'Semne de carte din ediția anterioară' });

  beforeEach(() => {
    mockedLoad.mockReset();
    localStorage.clear();
  });

  it('shows a notice with the number of bookmarks that may point at another verse', () => {
    // 8:22 and 13:7 moved in the 1914 text, 1:1 did not
    renderWith([mark(8, 22), mark(13, 7), mark(1, 1)]);
    expect(notice()).toBeInTheDocument();
    expect(notice()).toHaveTextContent(
      '2 semne de carte salvate înainte pot arăta acum alt verset'
    );
    expect(notice()).toHaveTextContent('ediția Sfântului Sinod din 1914');
  });

  it('says it in the singular for one bookmark', () => {
    renderWith([mark(8, 22)]);
    expect(notice()).toHaveTextContent('1 semn de carte salvat înainte poate arăta acum alt verset');
  });

  it('shows nothing for bookmarks saved on the 1914 text or whose verse did not move', () => {
    renderWith([mark(8, 22, after), mark(1, 1)]);
    expect(notice()).not.toBeInTheDocument();
  });

  it('"Vezi semnele de carte" opens the list, where each moved bookmark says where its verse is now', async () => {
    const user = userEvent.setup();
    renderWith([mark(8, 22), mark(1, 1)]);
    await user.click(screen.getByRole('button', { name: 'Vezi semnele de carte' }));

    expect(screen.getByRole('heading', { name: 'Semne de carte și Notițe' })).toBeInTheDocument();
    expect(
      screen.getByText(`Salvat din ediția 1988. În ediția 1914, versetul este probabil ${FACEREA} 8:21.`)
    ).toBeInTheDocument();
    // Only the moved one gets the line; the saved text stays as it was
    expect(screen.getAllByText(/Salvat din ediția 1988/)).toHaveLength(1);
    expect(screen.getByText('„Textul salvat la 8:22.”')).toBeInTheDocument();
    expect(localStorage.getItem('candela_bible_1914_notice_v1')).toBe('closed');

    await user.click(screen.getByRole('button', { name: 'Înapoi la Biblie' }));
    expect(notice()).not.toBeInTheDocument();
  });

  it('"Deschide" opens the chapter where the verse is now', async () => {
    const user = userEvent.setup();
    // Ioil 3:1 of 1988 is Ioil 2:28 in the 1914 text
    mockedLoad.mockResolvedValue(bookWithChapters('ioil', 'Ioil', 'VT', [1, 2, 3]));
    renderWith([
      {
        id: 'ioil:3:1',
        bookId: 'ioil',
        bookName: 'Ioil',
        chapter: 3,
        verse: 1,
        text: 'Textul salvat.',
        createdAt: before,
      },
    ]);
    await user.click(screen.getByRole('button', { name: 'Vezi semnele de carte' }));
    await user.click(screen.getByRole('button', { name: 'Deschide Ioil 2:28' }));
    expect(await screen.findByText('Versetul 1 din capitolul 2.')).toBeInTheDocument();
    expect(mockedLoad).toHaveBeenCalledWith('ioil');
  });

  it('closing the notice keeps it closed on this device', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWith([mark(8, 22)]);
    await user.click(screen.getByRole('button', { name: 'Închide anunțul despre semnele de carte' }));
    expect(notice()).not.toBeInTheDocument();
    expect(localStorage.getItem('candela_bible_1914_notice_v1')).toBe('closed');

    unmount();
    renderWith([mark(8, 22)]);
    expect(notice()).not.toBeInTheDocument();
    // The line under the bookmark stays
    await user.click(screen.getByRole('button', { name: /^Semne de carte \(1\)$/ }));
    expect(screen.getByText(/Salvat din ediția 1988/)).toBeInTheDocument();
  });
});
