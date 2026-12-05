import fixedDataRaw from '../data/calendar-fixed.json';
import movableDataRaw from '../data/calendar-movable.json';
import quotesDataRaw from '../data/patristic-quotes.json';
import type {
  CalendarDay,
  CrossLevel,
  FastingRule,
  FastingType,
  FixedCalendarEntry,
  MovableCalendarEntry,
  PatristicQuote,
} from '../types/orthodox';

const fixedData = fixedDataRaw as Record<string, FixedCalendarEntry>;
const movableData = movableDataRaw as MovableCalendarEntry[];
const quotesData = quotesDataRaw as PatristicQuote[];

const movableByOffset = new Map<number, MovableCalendarEntry>(
  movableData.map((entry) => [entry.easterOffset, entry])
);

const MS_PER_DAY = 86_400_000;

export const ROMANIAN_WEEKDAYS = [
  'Duminică',
  'Luni',
  'Marți',
  'Miercuri',
  'Joi',
  'Vineri',
  'Sâmbătă',
] as const;

export const ROMANIAN_WEEKDAYS_SHORT = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'] as const;

export const ROMANIAN_MONTHS = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
] as const;

export const ROMANIAN_MONTHS_CAPITALIZED = [
  'Ianuarie',
  'Februarie',
  'Martie',
  'Aprilie',
  'Mai',
  'Iunie',
  'Iulie',
  'August',
  'Septembrie',
  'Octombrie',
  'Noiembrie',
  'Decembrie',
] as const;

const CROSS_PRIORITY: Record<CrossLevel, number> = {
  none: 0,
  blue: 1,
  black: 2,
  red: 3,
};

function toUtcDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY
  );
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthDayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

export function formatRomanianDate(date: Date): string {
  const weekday = ROMANIAN_WEEKDAYS[date.getDay()];
  const day = date.getDate();
  const month = ROMANIAN_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

/**
 * Calculates Orthodox Easter (Paștele Ortodox) for a given Gregorian year
 * using the Julian Meeus algorithm + Julian-to-Gregorian calendar offset
 * (+13 days for 1900–2099).
 */
export function getOrthodoxEaster(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const julianMonth = Math.floor((d + e + 114) / 31); // 3 = March, 4 = April
  const julianDay = ((d + e + 114) % 31) + 1;

  // Julian-to-Gregorian offset: 13 days for 1900–2099
  const gregorianOffset =
    year >= 1900 && year <= 2099
      ? 13
      : Math.floor(year / 100) - Math.floor(year / 400) - 2;

  return new Date(year, julianMonth - 1, julianDay + gregorianOffset);
}

function makeFastingRule(
  type: FastingType,
  periodName?: string,
  customDescription?: string
): FastingRule {
  switch (type) {
    case 'fast':
      return {
        type,
        label: 'Zi de post',
        description:
          customDescription ??
          (periodName ? `${periodName} — zi de post` : 'Zi de post (fără carne, lactate, ouă)'),
        periodName,
      };
    case 'oil_wine':
      return {
        type,
        label: 'Dezlegare la ulei și vin',
        description:
          customDescription ??
          (periodName
            ? `${periodName} — dezlegare la ulei și vin`
            : 'Zi de post cu dezlegare la ulei și vin'),
        periodName,
      };
    case 'fish':
      return {
        type,
        label: 'Dezlegare la pește',
        description:
          customDescription ??
          (periodName ? `${periodName} — dezlegare la pește` : 'Dezlegare la pește, ulei și vin'),
        periodName,
      };
    case 'dairy_eggs':
      return {
        type,
        label: 'Dezlegare la ouă, lapte și brânză',
        description:
          customDescription ??
          'Săptămâna Albă — dezlegare la ouă, lapte, brânză și pește (fără carne)',
        periodName: periodName ?? 'Săptămâna Albă',
      };
    case 'harti':
      return {
        type,
        label: 'Harți',
        description:
          customDescription ??
          (periodName ? `${periodName} — zi fără post (Harți)` : 'Zi fără post (Harți)'),
        periodName,
      };
    case 'normal':
    default:
      return {
        type: 'normal',
        label: 'Zi normală',
        description: customDescription ?? 'Zi obișnuită, fără post',
        periodName,
      };
  }
}

function calculateFastingRule(
  date: Date,
  easterOffset: number,
  fixedEntry?: FixedCalendarEntry,
  movableEntry?: MovableCalendarEntry
): FastingRule {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
  const monthDayKey = getMonthDayKey(date);

  // 1. Harți periods (fast-free weeks, even on Wednesday & Friday)
  if ((month === 12 && day >= 25) || (month === 1 && day <= 4)) {
    return makeFastingRule(
      'harti',
      'Perioada Crăciun – Bobotează',
      'Perioadă de Harți (fără post) între Crăciun și Ajunul Bobotezei'
    );
  }
  if (easterOffset >= 0 && easterOffset <= 6) {
    return makeFastingRule(
      'harti',
      'Săptămâna Luminată',
      'Săptămâna Luminată — Harți (fără post toată săptămâna)'
    );
  }
  if (easterOffset >= 49 && easterOffset <= 55) {
    return makeFastingRule(
      'harti',
      'Săptămâna după Rusalii',
      'Săptămâna după Rusalii — Harți (fără post toată săptămâna)'
    );
  }
  if (easterOffset >= -70 && easterOffset <= -64) {
    return makeFastingRule(
      'harti',
      'Săptămâna Vameșului și a Fariseului',
      'Săptămâna Vameșului și a Fariseului — Harți'
    );
  }

  // 2. Săptămâna Albă (Cheesefare week: Monday -55 to Sunday -49)
  if (easterOffset >= -55 && easterOffset <= -49) {
    return makeFastingRule('dairy_eggs', 'Săptămâna Albă');
  }

  // 3. Postul Mare (Great Lent: -48 to -1)
  if (easterOffset >= -48 && easterOffset <= -1) {
    const period =
      easterOffset >= -6 ? 'Săptămâna Patimilor' : 'Postul Sfintelor Paști';

    // Palm Sunday (Florii) -> Fish release
    if (easterOffset === -7) {
      return makeFastingRule('fish', period, 'Duminica Floriilor — dezlegare la pește');
    }

    // Buna Vestire (March 25) during Great Lent -> Fish release (except Passion Week)
    if (monthDayKey === '03-25') {
      if (easterOffset >= -6) {
        return makeFastingRule(
          easterOffset === -2 ? 'fast' : 'oil_wine',
          period,
          'Buna Vestire în Săptămâna Patimilor'
        );
      }
      return makeFastingRule('fish', period, 'Buna Vestire — dezlegare la pește');
    }

    // Passion Week (-6 to -1)
    if (easterOffset >= -6) {
      return makeFastingRule(
        'fast',
        period,
        movableEntry?.fastingNote ?? 'Săptămâna Patimilor — post aspru'
      );
    }

    // Feast override (e.g., 40 Martyrs on March 9 -> oil & wine)
    if (fixedEntry?.fastingOverride === 'oil_wine') {
      return makeFastingRule('oil_wine', period, fixedEntry.fastingNote);
    }

    // Saturdays & Sundays in Great Lent -> oil & wine
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return makeFastingRule('oil_wine', period);
    }

    return makeFastingRule('fast', period, movableEntry?.fastingNote);
  }

  // 4. Postul Sfinților Apostoli Petru și Pavel (Monday after All Saints [easterOffset >= 57] through June 28)
  const isBeforeOrOnJune28 = month < 6 || (month === 6 && day <= 28);
  if (easterOffset >= 57 && isBeforeOrOnJune28) {
    const period = 'Postul Sfinților Apostoli Petru și Pavel';
    if (fixedEntry?.fastingOverride === 'fish' || dayOfWeek === 0 || dayOfWeek === 6) {
      return makeFastingRule('fish', period, fixedEntry?.fastingNote);
    }
    if (dayOfWeek === 2 || dayOfWeek === 4 || fixedEntry?.fastingOverride === 'oil_wine') {
      return makeFastingRule('oil_wine', period, fixedEntry?.fastingNote);
    }
    return makeFastingRule('fast', period);
  }

  // 5. Postul Adormirii Maicii Domnului (Aug 1 – Aug 14)
  if (month === 8 && day >= 1 && day <= 14) {
    const period = 'Postul Adormirii Maicii Domnului';
    if (monthDayKey === '08-06' || fixedEntry?.fastingOverride === 'fish') {
      return makeFastingRule('fish', period, 'Schimbarea la Față — dezlegare la pește');
    }
    if (dayOfWeek === 0 || dayOfWeek === 6 || fixedEntry?.fastingOverride === 'oil_wine') {
      return makeFastingRule('oil_wine', period, fixedEntry?.fastingNote);
    }
    return makeFastingRule('fast', period);
  }

  // 6. Postul Nașterii Domnului (Nov 15 – Dec 24)
  if ((month === 11 && day >= 15) || (month === 12 && day <= 24)) {
    const period = 'Postul Nașterii Domnului';
    if (monthDayKey === '12-24') {
      return makeFastingRule('fast', period, 'Ajunul Crăciunului — zi de post');
    }

    if (fixedEntry?.fastingOverride === 'fish') {
      return makeFastingRule('fish', period, fixedEntry.fastingNote);
    }

    // Saturdays & Sundays between Nov 21 and Dec 20 have fish release in Romanian Orthodox Typikon
    const inFishWeekendWindow =
      (month === 11 && day >= 21) || (month === 12 && day <= 20);
    if (inFishWeekendWindow && (dayOfWeek === 0 || dayOfWeek === 6)) {
      return makeFastingRule(
        'fish',
        period,
        'Postul Nașterii Domnului — dezlegare la pește'
      );
    }

    // Dec 20–24 weekdays are stricter (unless weekend or feast)
    const isFinalWeek = month === 12 && day >= 20;
    if (
      !isFinalWeek &&
      (dayOfWeek === 2 || dayOfWeek === 4 || fixedEntry?.fastingOverride === 'oil_wine')
    ) {
      return makeFastingRule('oil_wine', period, fixedEntry?.fastingNote);
    }

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return makeFastingRule('oil_wine', period);
    }

    return makeFastingRule('fast', period);
  }

  // 7. Single-day strict fasts (Jan 5, Aug 29, Sep 14)
  if (monthDayKey === '01-05' || monthDayKey === '08-29' || monthDayKey === '09-14') {
    return makeFastingRule('fast', undefined, fixedEntry?.fastingNote);
  }

  // 8. Regular Wednesdays & Fridays (outside major fasts and Harți)
  if (dayOfWeek === 3 || dayOfWeek === 5) {
    if (movableEntry?.fastingOverride === 'fish' || fixedEntry?.fastingOverride === 'fish') {
      return makeFastingRule(
        'fish',
        undefined,
        movableEntry?.fastingNote ?? fixedEntry?.fastingNote ?? 'Dezlegare la pește'
      );
    }
    if (
      movableEntry?.fastingOverride === 'oil_wine' ||
      fixedEntry?.fastingOverride === 'oil_wine'
    ) {
      return makeFastingRule(
        'oil_wine',
        undefined,
        movableEntry?.fastingNote ?? fixedEntry?.fastingNote
      );
    }
    return makeFastingRule(
      'fast',
      undefined,
      dayOfWeek === 3 ? 'Zi de post (Miercuri)' : 'Zi de post (Vineri)'
    );
  }

  return makeFastingRule('normal');
}

function getDailyQuote(date: Date): PatristicQuote {
  const dayIndex = Math.abs(toUtcDayNumber(date)) % quotesData.length;
  return quotesData[dayIndex];
}

function pickHigherCross(a: CrossLevel, b: CrossLevel): CrossLevel {
  return CROSS_PRIORITY[a] >= CROSS_PRIORITY[b] ? a : b;
}

export function getCalendarDay(inputDate: Date, referenceToday?: Date): CalendarDay {
  const date = new Date(
    inputDate.getFullYear(),
    inputDate.getMonth(),
    inputDate.getDate()
  );
  const today = referenceToday ?? new Date();
  const isToday =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();

  const year = date.getFullYear();
  const easter = getOrthodoxEaster(year);
  const easterOffset = toUtcDayNumber(date) - toUtcDayNumber(easter);
  const monthDayKey = getMonthDayKey(date);

  const fixedEntry = fixedData[monthDayKey];
  const movableEntry = movableByOffset.get(easterOffset);

  const saintsSet = new Set<string>();
  if (movableEntry?.saints) {
    for (const s of movableEntry.saints) saintsSet.add(s);
  }
  if (fixedEntry?.saints) {
    for (const s of fixedEntry.saints) saintsSet.add(s);
  }
  if (saintsSet.size === 0) {
    saintsSet.add('Pomenirea Sfinților zilei');
  }

  const fixedCross: CrossLevel = fixedEntry?.cross ?? 'none';
  const movableCross: CrossLevel = movableEntry?.cross ?? 'none';
  const cross = pickHigherCross(fixedCross, movableCross);

  const fasting = calculateFastingRule(date, easterOffset, fixedEntry, movableEntry);
  const synaxarion = movableEntry?.synaxarion ?? fixedEntry?.synaxarion;

  return {
    date,
    isoDate: formatIsoDate(date),
    monthDayKey,
    formattedDate: formatRomanianDate(date),
    dayOfWeek: date.getDay(),
    saints: Array.from(saintsSet),
    movableTitle: movableEntry?.title,
    cross,
    fasting,
    synaxarion,
    patristicQuote: getDailyQuote(date),
    easterOffset,
    isToday,
  };
}

export function getMonthCalendarDays(
  year: number,
  monthIndex: number,
  referenceToday?: Date
): CalendarDay[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const result: CalendarDay[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    result.push(getCalendarDay(new Date(year, monthIndex, d), referenceToday));
  }
  return result;
}
