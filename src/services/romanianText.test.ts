import { describe, expect, it } from 'vitest';
import { countWithNoun } from './romanianText';

describe('countWithNoun', () => {
  it('adds "de" only after numbers ending in 00 or 20-99', () => {
    expect(countWithNoun(8, 'pași')).toBe('8 pași');
    expect(countWithNoun(13, 'secțiuni')).toBe('13 secțiuni');
    expect(countWithNoun(19, 'secțiuni')).toBe('19 secțiuni');
    expect(countWithNoun(20, 'secțiuni')).toBe('20 de secțiuni');
    expect(countWithNoun(45, 'secțiuni')).toBe('45 de secțiuni');
    expect(countWithNoun(100, 'secțiuni')).toBe('100 de secțiuni');
    expect(countWithNoun(101, 'secțiuni')).toBe('101 secțiuni');
    expect(countWithNoun(120, 'secțiuni')).toBe('120 de secțiuni');
    expect(countWithNoun(0, 'pași')).toBe('0 pași');
  });
});
