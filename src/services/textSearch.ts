/**
 * Normalizes Romanian diacritics (both comma-below and cedilla variants)
 * and lowercases the string for diacritic-insensitive matching.
 */
export function normalizeRomanianText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ăâàáä]/g, 'a')
    .replace(/[îìíï]/g, 'i')
    .replace(/[șş]/g, 's')
    .replace(/[țţ]/g, 't')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Checks whether all space-separated tokens in `query` appear in `target`
 * using Romanian diacritic-insensitive matching.
 */
export function matchesRomanianQuery(target: string, query: string): boolean {
  const normalizedQuery = normalizeRomanianText(query);
  if (!normalizedQuery) return true;

  const normalizedTarget = normalizeRomanianText(target);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  return tokens.every((token) => normalizedTarget.includes(token));
}
