import { describe, expect, it } from 'vitest';
import {
  formatIsoDate,
  getCalendarDay,
  getMonthCalendarDays,
  getOrthodoxEaster,
} from './orthodoxCalendar';

describe('getOrthodoxEaster (Julian Meeus + Gregorian offset)', () => {
  const verifiedEasterDates: Array<[number, string]> = [
    [2024, '2024-05-05'],
    [2025, '2025-04-20'],
    [2026, '2026-04-12'],
    [2027, '2027-05-02'],
    [2028, '2028-04-16'],
    [2029, '2029-04-08'],
    [2030, '2030-04-28'],
  ];

  it.each(verifiedEasterDates)(
    'calculates Orthodox Easter for %i as %s',
    (year, expectedIso) => {
      const easter = getOrthodoxEaster(year);
      expect(formatIsoDate(easter)).toBe(expectedIso);
      expect(easter.getDay()).toBe(0); // Always Sunday
    }
  );
});

describe('getCalendarDay — feasts, fasting rules, and Harți', () => {
  it('marks Săptămâna Luminată (Bright Week) as Harți, including Wednesday and Friday', () => {
    // 2026 Easter is April 12 -> Bright Wednesday is April 15, Bright Friday is April 17
    const easterSunday = getCalendarDay(new Date(2026, 3, 12));
    const brightWednesday = getCalendarDay(new Date(2026, 3, 15));
    const brightFriday = getCalendarDay(new Date(2026, 3, 17));

    expect(easterSunday.cross).toBe('red');
    expect(easterSunday.fasting.type).toBe('harti');
    expect(brightWednesday.fasting.type).toBe('harti');
    expect(brightFriday.fasting.type).toBe('harti');
    expect(brightFriday.cross).toBe('red'); // Izvorul Tămăduirii
  });

  it('marks Florii (Palm Sunday) with red cross and fish release', () => {
    // 2026 Easter is April 12 -> Florii is April 5
    const florii = getCalendarDay(new Date(2026, 3, 5));
    expect(florii.easterOffset).toBe(-7);
    expect(florii.cross).toBe('red');
    expect(florii.fasting.type).toBe('fish');
    expect(florii.movableTitle).toContain('Floriile');
  });

  it('applies Wednesday and Friday fasting in regular weeks', () => {
    // 2026-07-08 is a Wednesday outside major fasts & Harți
    const regularWed = getCalendarDay(new Date(2026, 6, 8));
    // 2026-07-10 is a Friday outside major fasts & Harți
    const regularFri = getCalendarDay(new Date(2026, 6, 10));
    // 2026-07-09 is a Thursday outside major fasts
    const regularThu = getCalendarDay(new Date(2026, 6, 9));

    expect(regularWed.fasting.type).toBe('fast');
    expect(regularFri.fasting.type).toBe('fast');
    expect(regularThu.fasting.type).toBe('normal');
  });

  it('applies fish release for Buna Vestire (March 25) during Postul Mare', () => {
    // In 2026, Easter is April 12 -> March 25 is in Great Lent (easterOffset = -18)
    const bunaVestire = getCalendarDay(new Date(2026, 2, 25));
    expect(bunaVestire.cross).toBe('red');
    expect(bunaVestire.fasting.type).toBe('fish');
  });

  it('applies fish release for Schimbarea la Față (Aug 6) during Postul Adormirii', () => {
    const schimbar = getCalendarDay(new Date(2026, 7, 6));
    expect(schimbar.cross).toBe('red');
    expect(schimbar.fasting.type).toBe('fish');

    // Aug 4, 2026 (Tuesday) during Postul Adormirii -> fast
    const aug4 = getCalendarDay(new Date(2026, 7, 4));
    expect(aug4.fasting.type).toBe('fast');
  });

  it('handles Sf. Nicolae (Dec 6) and Christmas Harți (Dec 25–Jan 4)', () => {
    const sfNicolae = getCalendarDay(new Date(2026, 11, 6));
    expect(sfNicolae.cross).toBe('red');
    expect(sfNicolae.fasting.type).toBe('fish');
    expect(sfNicolae.saints[0]).toContain('Nicolae');

    // Dec 25, 2026 is a Friday -> Harți overrides Friday fast
    const craciun = getCalendarDay(new Date(2026, 11, 25));
    expect(craciun.cross).toBe('red');
    expect(craciun.fasting.type).toBe('harti');

    // Jan 5, 2027 (Ajunul Bobotezei) -> strict fast
    const ajunBoboteaza = getCalendarDay(new Date(2027, 0, 5));
    expect(ajunBoboteaza.fasting.type).toBe('fast');
  });

  it('returns all days for a given month', () => {
    const feb2024 = getMonthCalendarDays(2024, 1); // Leap year
    const feb2026 = getMonthCalendarDays(2026, 1);
    expect(feb2024).toHaveLength(29);
    expect(feb2026).toHaveLength(28);
  });
});
