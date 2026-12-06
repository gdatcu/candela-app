import { getCalendarDay, getOrthodoxEaster } from './orthodoxCalendar';

export interface ParastasMilestone {
  id: string;
  label: string;
  date: Date;
  isoDate: string;
  formattedDate: string;
  daysFromToday: number;
  note: string;
}

export interface WeddingPeriod {
  label: string;
  startIso: string;
  endIso: string;
  formattedRange: string;
}

export interface WeddingCheckResult {
  allowed: boolean;
  reason: string;
}

export interface UpcomingFeastInfo {
  title: string;
  isoDate: string;
  formattedDate: string;
  daysUntil: number;
}

export interface OnomasticaPreset {
  id: string;
  saintName: string;
  monthDay: string; // MM-DD
  commonNames: string;
}

export const POPULAR_ONOMASTICI: OnomasticaPreset[] = [
  { id: 'vasile', saintName: 'Sf. Vasile cel Mare', monthDay: '01-01', commonNames: 'Vasile, Vasilica, Sica' },
  { id: 'ioan', saintName: 'Sf. Ioan Botezătorul', monthDay: '01-07', commonNames: 'Ioan, Ion, Ionuț, Ioana, Oana, Nelu' },
  { id: 'gheorghe', saintName: 'Sf. Mare Mucenic Gheorghe', monthDay: '04-23', commonNames: 'Gheorghe, George, Georgiana, Gina, Gelu' },
  { id: 'constantin-elena', saintName: 'Sf. Împărați Constantin și Elena', monthDay: '05-21', commonNames: 'Constantin, Costel, Elena, Ileana, Lenuța' },
  { id: 'petru-pavel', saintName: 'Sf. Apostoli Petru și Pavel', monthDay: '06-29', commonNames: 'Petru, Petre, Pavel, Paul, Paula, Petronela' },
  { id: 'ilie', saintName: 'Sf. Proroc Ilie Tesviteanul', monthDay: '07-20', commonNames: 'Ilie, Ilinca, Liana, Eli' },
  { id: 'maria-aug', saintName: 'Adormirea Maicii Domnului', monthDay: '08-15', commonNames: 'Maria, Marian, Mariana, Mărioara, Mia' },
  { id: 'alexandru', saintName: 'Sf. Ierarh Alexandru', monthDay: '08-30', commonNames: 'Alexandru, Alexandra, Alex, Sandu, Sanda' },
  { id: 'maria-sep', saintName: 'Nașterea Maicii Domnului', monthDay: '09-08', commonNames: 'Maria, Marian, Mariana, Mărioara' },
  { id: 'parascheva', saintName: 'Sf. Cuvioasă Parascheva', monthDay: '10-14', commonNames: 'Parascheva, Chiva, Vuța' },
  { id: 'dumitru', saintName: 'Sf. Mare Mucenic Dimitrie', monthDay: '10-26', commonNames: 'Dumitru, Dimitrie, Mitică, Dumitra' },
  { id: 'mihail-gavriil', saintName: 'Sf. Arhangheli Mihail și Gavriil', monthDay: '11-08', commonNames: 'Mihai, Mihaela, Gabriel, Gabriela, Gabi' },
  { id: 'andrei', saintName: 'Sf. Apostol Andrei', monthDay: '11-30', commonNames: 'Andrei, Andreea, Andra, Andi' },
  { id: 'nicolae', saintName: 'Sf. Ierarh Nicolae', monthDay: '12-06', commonNames: 'Nicolae, Nicu, Nicoleta, Nicușor, Niculina' },
  { id: 'stefan', saintName: 'Sf. Arhidiacon Ștefan', monthDay: '12-27', commonNames: 'Ștefan, Ștefania, Fane, Fănica' },
];

const RO_DATE_FMT = new Intl.DateTimeFormat('ro-RO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const RO_SHORT_FMT = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

function addMonths(base: Date, months: number): Date {
  return new Date(base.getFullYear(), base.getMonth() + months, base.getDate());
}

function diffDays(target: Date, reference: Date): number {
  const t0 = Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const t1 = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((t1 - t0) / 86_400_000);
}

function capitalizeRo(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Calculates traditional Romanian Orthodox Parastas (Pomeniri) dates from a passing date (YYYY-MM-DD).
 * Note: In Orthodox tradition, day 1 is the day of passing, so 3 days = +2, 9 days = +8, 40 days = +39.
 */
export function calculateParastasDates(
  passingIsoDate: string,
  referenceDate: Date = new Date()
): ParastasMilestone[] {
  const base = parseIsoLocal(passingIsoDate);
  if (Number.isNaN(base.getTime())) return [];

  const defs: { id: string; label: string; date: Date; note: string }[] = [
    {
      id: '3-zile',
      label: '3 zile',
      date: addDays(base, 2),
      note: 'În cinstea Sfintei Treimi și a Învierii Domnului a treia zi.',
    },
    {
      id: '9-zile',
      label: '9 zile',
      date: addDays(base, 8),
      note: 'Pentru ca sufletul să se învrednicească de ceata celor 9 cete îngerești.',
    },
    {
      id: '40-zile',
      label: '40 de zile (6 săptămâni)',
      date: addDays(base, 39),
      note: 'În amintirea Înălțării Domnului la cer după 40 de zile.',
    },
    {
      id: '3-luni',
      label: '3 luni',
      date: addMonths(base, 3),
      note: 'Pomenirea de 3 luni (de obicei în sâmbăta cea mai apropiată).',
    },
    {
      id: '6-luni',
      label: '6 luni',
      date: addMonths(base, 6),
      note: 'Pomenirea de 6 luni în cinstea Sfintei Treimi.',
    },
    {
      id: '9-luni',
      label: '9 luni',
      date: addMonths(base, 9),
      note: 'Pomenirea de 9 luni înaintea împlinirii primului an.',
    },
    {
      id: '1-an',
      label: '1 an',
      date: addMonths(base, 12),
      note: 'Sorocul de un an de la trecerea la Domnul.',
    },
    {
      id: '7-ani',
      label: '7 ani',
      date: addMonths(base, 84),
      note: 'Ultima pomenire rânduită după 7 ani (numărul desăvârșirii).',
    },
  ];

  return defs.map((item) => ({
    ...item,
    isoDate: toIsoDate(item.date),
    formattedDate: capitalizeRo(RO_DATE_FMT.format(item.date)),
    daysFromToday: diffDays(item.date, referenceDate),
  }));
}

/**
 * Returns the canonical Romanian Orthodox periods when weddings are NOT permitted for a given year.
 */
export function getWeddingProhibitionPeriods(year: number): WeddingPeriod[] {
  const easter = getOrthodoxEaster(year);
  const lentStart = addDays(easter, -55); // Săptămâna Albă (după Lăsata Secului de carne)
  const brightWeekEnd = addDays(easter, 7); // Duminica Tomii
  const apostlesStart = addDays(easter, 57); // Luni după Duminica Tuturor Sfinților
  const apostlesEnd = new Date(year, 5, 28); // 28 iunie

  const rawPeriods: { label: string; start: Date; end: Date }[] = [
    {
      label: 'De la Crăciun până la Bobotează',
      start: new Date(year, 0, 1),
      end: new Date(year, 0, 6),
    },
    {
      label: 'Săptămâna Albă, Postul Mare și Săptămâna Luminată',
      start: lentStart,
      end: brightWeekEnd,
    },
  ];

  if (apostlesStart <= apostlesEnd) {
    rawPeriods.push({
      label: 'Postul Sfinților Apostoli Petru și Pavel',
      start: apostlesStart,
      end: apostlesEnd,
    });
  }

  rawPeriods.push(
    {
      label: 'Postul Adormirii Maicii Domnului',
      start: new Date(year, 7, 1),
      end: new Date(year, 7, 14),
    },
    {
      label: 'Tăierea Capului Sfântului Ioan Botezătorul',
      start: new Date(year, 7, 29),
      end: new Date(year, 7, 29),
    },
    {
      label: 'Înălțarea Sfintei Cruci',
      start: new Date(year, 8, 14),
      end: new Date(year, 8, 14),
    },
    {
      label: 'Postul Nașterii Domnului și perioada Crăciunului',
      start: new Date(year, 10, 15),
      end: new Date(year, 11, 31),
    }
  );

  return rawPeriods.map((p) => {
    const startIso = toIsoDate(p.start);
    const endIso = toIsoDate(p.end);
    const formattedRange =
      startIso === endIso
        ? RO_SHORT_FMT.format(p.start)
        : `${RO_SHORT_FMT.format(p.start)} – ${RO_SHORT_FMT.format(p.end)}`;
    return {
      label: p.label,
      startIso,
      endIso,
      formattedRange,
    };
  });
}

export function isWeddingAllowed(isoDate: string): WeddingCheckResult {
  const date = parseIsoLocal(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { allowed: false, reason: 'Dată invalidă.' };
  }

  const periods = getWeddingProhibitionPeriods(date.getFullYear());
  const normalized = toIsoDate(date);
  for (const period of periods) {
    if (normalized >= period.startIso && normalized <= period.endIso) {
      return {
        allowed: false,
        reason: `Nu se fac nunți: ${period.label} (${period.formattedRange}).`,
      };
    }
  }

  const dow = date.getDay();
  if (dow === 3 || dow === 5) {
    return {
      allowed: false,
      reason: 'Nu se fac nunți în zilele de post (miercuri și vineri).',
    };
  }

  const calDay = getCalendarDay(date);
  if (calDay.cross === 'red' && dow !== 0) {
    return {
      allowed: false,
      reason: `Nu se fac nunți în zi de Praznic Împărătesc / Cruce Roșie (${calDay.saints[0]}).`,
    };
  }

  return {
    allowed: true,
    reason: 'Se pot oficia cununii religioase în această zi (verifică totuși și cu preotul paroh).',
  };
}

export function getDaysUntilMonthDay(monthDay: string, referenceDate: Date = new Date()): number {
  const [mm, dd] = monthDay.split('-').map((n) => Number.parseInt(n, 10));
  const year = referenceDate.getFullYear();
  let next = new Date(year, (mm || 1) - 1, dd || 1);
  const diff = diffDays(next, referenceDate);
  if (diff < 0) {
    next = new Date(year + 1, (mm || 1) - 1, dd || 1);
    return diffDays(next, referenceDate);
  }
  return diff;
}

export function getUpcomingRedCrossFeast(
  referenceDate: Date = new Date(),
  maxLookaheadDays = 60
): UpcomingFeastInfo | null {
  for (let offset = 1; offset <= maxLookaheadDays; offset++) {
    const candidate = addDays(referenceDate, offset);
    const day = getCalendarDay(candidate);
    if (day.cross === 'red') {
      return {
        title: day.movableTitle ?? day.saints[0],
        isoDate: day.isoDate,
        formattedDate: day.formattedDate,
        daysUntil: offset,
      };
    }
  }
  return null;
}
