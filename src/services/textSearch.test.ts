import { describe, expect, it } from 'vitest';
import { matchesRomanianQuery, normalizeRomanianText } from './textSearch';

describe('textSearch — Romanian diacritic normalization', () => {
  it('normalizes comma-below and cedilla Romanian diacritics', () => {
    expect(normalizeRomanianText('Sfântul Împărat Constantin și Elena')).toBe(
      'sfantul imparat constantin si elena'
    );
    expect(normalizeRomanianText('Rugăciuni de dimineaţă şi seară')).toBe(
      'rugaciuni de dimineata si seara'
    );
    expect(normalizeRomanianText('Tatăl Nostru — Împărăția Ta')).toBe(
      'tatal nostru — imparatia ta'
    );
  });

  it('matches queries without diacritics against Romanian text with diacritics', () => {
    expect(matchesRomanianQuery('Rugăciunea Sfântului Efrem Sirul', 'sfantului efrem')).toBe(true);
    expect(matchesRomanianQuery('Rugăciunile începătoare', 'incepatoare')).toBe(true);
    expect(matchesRomanianQuery('Sfânta Împărtășanie', 'impartasanie')).toBe(true);
    expect(matchesRomanianQuery('Psalmul 50 (al pocăinței)', 'psalmul pocaintei')).toBe(true);
    expect(matchesRomanianQuery('Tatăl Nostru', 'crezul')).toBe(false);
  });
});
