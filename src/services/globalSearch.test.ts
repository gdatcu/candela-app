import { describe, expect, it } from 'vitest';
import {
  GLOBAL_SEARCH_CATEGORIES,
  scoreRomanianMatch,
  searchEverything,
} from './globalSearch';

describe('scoreRomanianMatch', () => {
  it('ranks an exact name above a name that only mentions the query', () => {
    const own = scoreRomanianMatch('Sfântul Ierarh Nicolae, Arhiepiscopul Mirelor Lichiei', 'nicolae');
    const relics = scoreRomanianMatch('Aducerea moaștelor Sfântului Ierarh Nicolae la Bari', 'nicolae');
    expect(own).toBe(1);
    expect(relics).toBe(2);
  });

  it('treats the text in parentheses as a name and ignores diacritics', () => {
    expect(scoreRomanianMatch('Rugăciunea Domnească (Tatăl Nostru)', 'tatal nostru')).toBe(0);
    expect(scoreRomanianMatch('Mănăstirea Putna', 'putna')).toBe(1);
  });

  it('returns null when a word is missing and a weaker score for word starts', () => {
    expect(scoreRomanianMatch('Sfântul Cuvios Paisie cel Mare', 'nicolae')).toBeNull();
    expect(scoreRomanianMatch('Psalmii', 'psalm')).toBe(3);
    expect(scoreRomanianMatch('Psalmii', '  ')).toBeNull();
  });
});

describe('searchEverything', () => {
  it('needs at least 2 letters', () => {
    expect(searchEverything('')).toEqual([]);
    expect(searchEverything(' n ')).toEqual([]);
  });

  it('puts Sfântul Ierarh Nicolae (6 dec.) first for "nicolae", not Sfântul Proroc Isaia (9 mai)', () => {
    const groups = searchEverything('nicolae');
    expect(groups[0].category).toBe('Sfinți');
    const [first, second] = groups[0].hits;
    expect(first.title).toBe('Sfântul Ierarh Nicolae, Arhiepiscopul Mirelor Lichiei');
    expect(first.subtitle).toBe('6 dec.');
    expect(first.action).toEqual({ type: 'date', month: 11, day: 6 });
    // 9 May now shows the saint that matched, not the first saint of the day
    expect(second.title).toBe('Aducerea moaștelor Sfântului Ierarh Nicolae la Bari');
    expect(second.subtitle).toBe('9 mai');
    const titles = groups.flatMap((g) => g.hits.map((h) => h.title));
    expect(titles).not.toContain('Sfântul Proroc Isaia');
    expect(titles).toContain('Acatistul Sfântului Ierarh Nicolae');
  });

  it('groups results by type, each type once and every hit in its own group', () => {
    const groups = searchEverything('ioan');
    const categories = groups.map((g) => g.category);
    expect(new Set(categories).size).toBe(categories.length);
    for (const g of groups) {
      expect(GLOBAL_SEARCH_CATEGORIES).toContain(g.category);
      expect(g.hits.length).toBeGreaterThan(0);
      expect(g.hits.every((h) => h.category === g.category)).toBe(true);
      const scores = g.hits.map((h) => h.score);
      expect(scores).toEqual([...scores].sort((a, b) => a - b));
    }
    const bible = groups.find((g) => g.category === 'Biblie');
    expect(bible?.hits[0].title).toBe('Sfânta Evanghelie după Ioan');
  });

  it('puts the group with the exact match first', () => {
    expect(searchEverything('tatal nostru')[0].category).toBe('Rugăciuni');
    expect(searchEverything('Putna')[0].hits[0].title).toBe('Mănăstirea Putna');
    expect(searchEverything('tropar')[0]).toMatchObject({ category: 'Dicționar' });
    expect(searchEverything('tropar')[0].hits[0].title).toBe('Tropar');
  });

  it('puts the great feast first when two saints match equally well', () => {
    const saints = searchEverything('gheorghe').find((g) => g.category === 'Sfinți');
    expect(saints?.hits[0].title).toBe('Sfântul Mare Mucenic Gheorghe, Purtătorul de biruință');
  });

  it('opens monasteries and dictionary terms in their own screen in Mai multe', () => {
    const mon = searchEverything('putna').find((g) => g.category === 'Mănăstiri');
    expect(mon?.hits[0].action).toEqual({ type: 'more', section: 'pelerinaje' });
    const dict = searchEverything('tropar').find((g) => g.category === 'Dicționar');
    expect(dict?.hits[0].action).toEqual({ type: 'more', section: 'dictionar' });
  });
});
