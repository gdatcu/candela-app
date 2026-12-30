import type { BibleBookMeta } from '../types/orthodox';

/** Where a previous/next chapter button under a Bible chapter leads. */
export interface ChapterTarget {
  book: BibleBookMeta;
  chapter: number;
  /** True when the button opens another book (its last chapter going back, its first going on). */
  otherBook: boolean;
}

export interface AdjacentChapterOptions {
  /** Stay inside the book (the Psaltire keeps its own ends: no jump to Iov or Pildele lui Solomon). */
  withinBook?: boolean;
}

/**
 * The chapter before (`step` -1) or after (`step` 1) `chapter` of `bookId`, in the canon order of
 * `books` (`src/data/bible/index.json`). On a book's first or last chapter it continues into the
 * previous book's last chapter or the next book's first one, so one-chapter books are passed
 * through like any other. There is nothing before the first chapter of the first book (Facerea 1)
 * or after the last chapter of the last book, and nothing for an unknown book.
 */
export function adjacentChapter(
  books: readonly BibleBookMeta[],
  bookId: string,
  chapter: number,
  step: -1 | 1,
  options: AdjacentChapterOptions = {}
): ChapterTarget | null {
  const index = books.findIndex((b) => b.id === bookId);
  if (index < 0) return null;
  const book = books[index];
  const target = chapter + step;
  if (target >= 1 && target <= book.chaptersCount) {
    return { book, chapter: target, otherBook: false };
  }
  if (options.withinBook) return null;
  const neighbour = books[index + step];
  if (!neighbour || neighbour.chaptersCount < 1) return null;
  return {
    book: neighbour,
    chapter: step < 0 ? neighbour.chaptersCount : 1,
    otherBook: true,
  };
}
