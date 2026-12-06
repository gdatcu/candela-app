import { describe, expect, it } from 'vitest';
import {
  calculateParastasDates,
  getDaysUntilMonthDay,
  getUpcomingRedCrossFeast,
  getWeddingProhibitionPeriods,
  isWeddingAllowed,
} from './liturgicalTools';

describe('liturgicalTools service', () => {
  it('calculates all 8 Romanian Orthodox Parastas milestones accurately', () => {
    const milestones = calculateParastasDates('2026-01-10', new Date(2026, 0, 10));
    expect(milestones).toHaveLength(8);
    expect(milestones[0].label).toBe('3 zile');
    expect(milestones[0].isoDate).toBe('2026-01-12'); // day 1 = Jan 10 -> day 3 = Jan 12
    expect(milestones[1].isoDate).toBe('2026-01-18'); // 9 days
    expect(milestones[2].isoDate).toBe('2026-02-18'); // 40 days
    expect(milestones[6].isoDate).toBe('2027-01-10'); // 1 year
    expect(milestones[7].isoDate).toBe('2033-01-10'); // 7 years
  });

  it('enforces canonical Romanian Orthodox wedding prohibition dates', () => {
    const periods2026 = getWeddingProhibitionPeriods(2026);
    expect(periods2026.length).toBeGreaterThanOrEqual(6);

    // Christmas fast (Dec 10) -> forbidden
    expect(isWeddingAllowed('2026-12-10').allowed).toBe(false);
    // Lent (March 20, 2026 — Easter 2026 is April 12) -> forbidden
    expect(isWeddingAllowed('2026-03-20').allowed).toBe(false);
    // Normal Sunday outside fasts (May 10, 2026) -> allowed
    expect(isWeddingAllowed('2026-05-10').allowed).toBe(true);
    // Wednesday outside fasts (May 13, 2026) -> forbidden
    expect(isWeddingAllowed('2026-05-13').allowed).toBe(false);
  });

  it('computes days until a Name Day across year boundaries', () => {
    expect(getDaysUntilMonthDay('12-06', new Date(2026, 11, 6))).toBe(0);
    expect(getDaysUntilMonthDay('12-07', new Date(2026, 11, 6))).toBe(1);
    expect(getDaysUntilMonthDay('01-01', new Date(2026, 11, 31))).toBe(1);
  });

  it('finds the next upcoming Red Cross feast', () => {
    const nextFeast = getUpcomingRedCrossFeast(new Date(2026, 11, 1));
    expect(nextFeast).not.toBeNull();
    expect(nextFeast?.isoDate).toBe('2026-12-06'); // Sf. Nicolae
    expect(nextFeast?.daysUntil).toBe(5);
  });
});
