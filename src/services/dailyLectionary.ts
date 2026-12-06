import type { CalendarDay } from '../types/orthodox';

export interface LectionaryPassage {
  reference: string;
  bookId: string;
  chapter: number;
  title?: string;
}

export interface DailyLectionary {
  occasion: string;
  apostle: LectionaryPassage;
  gospel: LectionaryPassage;
}

const FIXED_FEAST_LECTIONARY: Record<string, DailyLectionary> = {
  '01-01': {
    occasion: 'Tăierea-împrejur a Domnului · Sf. Vasile cel Mare',
    apostle: { reference: 'Coloseni 2, 8-12', bookId: 'coloseni', chapter: 2 },
    gospel: { reference: 'Luca 2, 20-21; 40-52', bookId: 'luca', chapter: 2 },
  },
  '01-06': {
    occasion: 'Botezul Domnului (Boboteaza)',
    apostle: { reference: 'Tit 2, 11-14; 3, 4-7', bookId: 'tit', chapter: 2 },
    gospel: { reference: 'Matei 3, 13-17', bookId: 'matei', chapter: 3 },
  },
  '01-07': {
    occasion: 'Soborul Sfântului Ioan Botezătorul',
    apostle: { reference: 'Fapte 19, 1-8', bookId: 'faptele-apostolilor', chapter: 19 },
    gospel: { reference: 'Ioan 1, 29-34', bookId: 'ioan', chapter: 1 },
  },
  '02-02': {
    occasion: 'Întâmpinarea Domnului',
    apostle: { reference: 'Evrei 7, 7-17', bookId: 'evrei', chapter: 7 },
    gospel: { reference: 'Luca 2, 22-40', bookId: 'luca', chapter: 2 },
  },
  '03-25': {
    occasion: 'Buna Vestire',
    apostle: { reference: 'Evrei 2, 11-18', bookId: 'evrei', chapter: 2 },
    gospel: { reference: 'Luca 1, 24-38', bookId: 'luca', chapter: 1 },
  },
  '04-23': {
    occasion: 'Sfântul Mare Mucenic Gheorghe',
    apostle: { reference: 'Fapte 12, 1-11', bookId: 'faptele-apostolilor', chapter: 12 },
    gospel: { reference: 'Ioan 15, 17-27; 16, 1-2', bookId: 'ioan', chapter: 15 },
  },
  '05-21': {
    occasion: 'Sfinții Împărați Constantin și Elena',
    apostle: { reference: 'Fapte 26, 1; 12-20', bookId: 'faptele-apostolilor', chapter: 26 },
    gospel: { reference: 'Ioan 10, 1-9', bookId: 'ioan', chapter: 10 },
  },
  '06-24': {
    occasion: 'Nașterea Sfântului Ioan Botezătorul',
    apostle: { reference: 'Romani 13, 11-14; 14, 1-4', bookId: 'romani', chapter: 13 },
    gospel: { reference: 'Luca 1, 1-25; 57-80', bookId: 'luca', chapter: 1 },
  },
  '06-29': {
    occasion: 'Sfinții Apostoli Petru și Pavel',
    apostle: { reference: '2 Corinteni 11, 21-33; 12, 1-9', bookId: '2-corinteni', chapter: 11 },
    gospel: { reference: 'Matei 16, 13-19', bookId: 'matei', chapter: 16 },
  },
  '07-20': {
    occasion: 'Sfântul Proroc Ilie Tesviteanul',
    apostle: { reference: 'Iacov 5, 10-20', bookId: 'iacov', chapter: 5 },
    gospel: { reference: 'Luca 4, 22-30', bookId: 'luca', chapter: 4 },
  },
  '08-06': {
    occasion: 'Schimbarea la Față a Domnului',
    apostle: { reference: '2 Petru 1, 10-19', bookId: '2-petru', chapter: 1 },
    gospel: { reference: 'Matei 17, 1-9', bookId: 'matei', chapter: 17 },
  },
  '08-15': {
    occasion: 'Adormirea Maicii Domnului',
    apostle: { reference: 'Filipeni 2, 5-11', bookId: 'filipeni', chapter: 2 },
    gospel: { reference: 'Luca 10, 38-42; 11, 27-28', bookId: 'luca', chapter: 10 },
  },
  '09-08': {
    occasion: 'Nașterea Maicii Domnului',
    apostle: { reference: 'Filipeni 2, 5-11', bookId: 'filipeni', chapter: 2 },
    gospel: { reference: 'Luca 10, 38-42; 11, 27-28', bookId: 'luca', chapter: 10 },
  },
  '09-14': {
    occasion: 'Înălțarea Sfintei Cruci',
    apostle: { reference: '1 Corinteni 1, 18-24', bookId: '1-corinteni', chapter: 1 },
    gospel: { reference: 'Ioan 19, 6-11; 13-20; 25-35', bookId: 'ioan', chapter: 19 },
  },
  '10-14': {
    occasion: 'Sfânta Cuvioasă Parascheva',
    apostle: { reference: '1 Corinteni 9, 2-12', bookId: '1-corinteni', chapter: 9 },
    gospel: { reference: 'Luca 7, 36-50', bookId: 'luca', chapter: 7 },
  },
  '10-26': {
    occasion: 'Sfântul Mare Mucenic Dimitrie',
    apostle: { reference: '2 Timotei 2, 1-10', bookId: '2-timotei', chapter: 2 },
    gospel: { reference: 'Ioan 15, 17-27; 16, 1-2', bookId: 'ioan', chapter: 15 },
  },
  '11-08': {
    occasion: 'Sfinții Arhangheli Mihail și Gavriil',
    apostle: { reference: 'Evrei 2, 2-10', bookId: 'evrei', chapter: 2 },
    gospel: { reference: 'Luca 10, 16-21', bookId: 'luca', chapter: 10 },
  },
  '11-21': {
    occasion: 'Intrarea în Biserică a Maicii Domnului',
    apostle: { reference: 'Evrei 9, 1-7', bookId: 'evrei', chapter: 9 },
    gospel: { reference: 'Luca 10, 38-42; 11, 27-28', bookId: 'luca', chapter: 10 },
  },
  '11-30': {
    occasion: 'Sfântul Apostol Andrei',
    apostle: { reference: '1 Corinteni 4, 9-16', bookId: '1-corinteni', chapter: 4 },
    gospel: { reference: 'Ioan 1, 35-51', bookId: 'ioan', chapter: 1 },
  },
  '12-06': {
    occasion: 'Sfântul Ierarh Nicolae',
    apostle: { reference: 'Evrei 13, 17-21', bookId: 'evrei', chapter: 13 },
    gospel: { reference: 'Luca 6, 17-23', bookId: 'luca', chapter: 6 },
  },
  '12-25': {
    occasion: 'Nașterea Domnului (Crăciunul)',
    apostle: { reference: 'Galateni 4, 4-7', bookId: 'galateni', chapter: 4 },
    gospel: { reference: 'Matei 2, 1-12', bookId: 'matei', chapter: 2 },
  },
};

const MOVABLE_LECTIONARY: Record<number, DailyLectionary> = {
  [-7]: {
    occasion: 'Intrarea Domnului în Ierusalim (Floriile)',
    apostle: { reference: 'Filipeni 4, 4-9', bookId: 'filipeni', chapter: 4 },
    gospel: { reference: 'Ioan 12, 1-18', bookId: 'ioan', chapter: 12 },
  },
  [0]: {
    occasion: 'Învierea Domnului (Sfintele Paști)',
    apostle: { reference: 'Fapte 1, 1-8', bookId: 'faptele-apostolilor', chapter: 1 },
    gospel: { reference: 'Ioan 1, 1-17', bookId: 'ioan', chapter: 1 },
  },
  [7]: {
    occasion: 'Duminica Tomii',
    apostle: { reference: 'Fapte 5, 12-20', bookId: 'faptele-apostolilor', chapter: 5 },
    gospel: { reference: 'Ioan 20, 19-31', bookId: 'ioan', chapter: 20 },
  },
  [39]: {
    occasion: 'Înălțarea Domnului',
    apostle: { reference: 'Fapte 1, 1-12', bookId: 'faptele-apostolilor', chapter: 1 },
    gospel: { reference: 'Luca 24, 36-53', bookId: 'luca', chapter: 24 },
  },
  [49]: {
    occasion: 'Pogorârea Sfântului Duh (Rusaliile)',
    apostle: { reference: 'Fapte 2, 1-11', bookId: 'faptele-apostolilor', chapter: 2 },
    gospel: { reference: 'Ioan 7, 37-53; 8, 12', bookId: 'ioan', chapter: 7 },
  },
  [56]: {
    occasion: 'Duminica Tuturor Sfinților',
    apostle: { reference: 'Evrei 11, 33-40; 12, 1-2', bookId: 'evrei', chapter: 11 },
    gospel: { reference: 'Matei 10, 32-38; 19, 27-30', bookId: 'matei', chapter: 10 },
  },
};

const WEEKDAY_CYCLE: { apostle: LectionaryPassage; gospel: LectionaryPassage }[] = [
  {
    apostle: { reference: 'Romani 12, 1-21', bookId: 'romani', chapter: 12 },
    gospel: { reference: 'Matei 5, 1-16', bookId: 'matei', chapter: 5 },
  },
  {
    apostle: { reference: '1 Corinteni 13, 1-13', bookId: '1-corinteni', chapter: 13 },
    gospel: { reference: 'Matei 6, 1-18', bookId: 'matei', chapter: 6 },
  },
  {
    apostle: { reference: 'Efeseni 6, 10-18', bookId: 'efeseni', chapter: 6 },
    gospel: { reference: 'Marcu 10, 17-31', bookId: 'marcu', chapter: 10 },
  },
  {
    apostle: { reference: 'Filipeni 4, 4-13', bookId: 'filipeni', chapter: 4 },
    gospel: { reference: 'Luca 15, 11-32', bookId: 'luca', chapter: 15 },
  },
  {
    apostle: { reference: 'Galateni 5, 22-26; 6, 1-2', bookId: 'galateni', chapter: 5 },
    gospel: { reference: 'Ioan 15, 1-16', bookId: 'ioan', chapter: 15 },
  },
  {
    apostle: { reference: '1 Tesaloniceni 5, 14-23', bookId: '1-tesaloniceni', chapter: 5 },
    gospel: { reference: 'Luca 10, 25-37', bookId: 'luca', chapter: 10 },
  },
  {
    apostle: { reference: 'Evrei 11, 1-16', bookId: 'evrei', chapter: 11 },
    gospel: { reference: 'Matei 7, 1-14', bookId: 'matei', chapter: 7 },
  },
  {
    apostle: { reference: 'Iacov 1, 17-27', bookId: 'iacov', chapter: 1 },
    gospel: { reference: 'Ioan 14, 1-15', bookId: 'ioan', chapter: 14 },
  },
  {
    apostle: { reference: '1 Ioan 4, 7-21', bookId: '1-ioan', chapter: 4 },
    gospel: { reference: 'Luca 18, 9-14', bookId: 'luca', chapter: 18 },
  },
  {
    apostle: { reference: 'Coloseni 3, 12-17', bookId: 'coloseni', chapter: 3 },
    gospel: { reference: 'Matei 11, 25-30', bookId: 'matei', chapter: 11 },
  },
  {
    apostle: { reference: '2 Corinteni 9, 6-15', bookId: '2-corinteni', chapter: 9 },
    gospel: { reference: 'Luca 19, 1-10', bookId: 'luca', chapter: 19 },
  },
  {
    apostle: { reference: '1 Petru 5, 6-11', bookId: '1-petru', chapter: 5 },
    gospel: { reference: 'Ioan 10, 7-16', bookId: 'ioan', chapter: 10 },
  },
];

export function getDailyLectionary(day: CalendarDay): DailyLectionary {
  if (MOVABLE_LECTIONARY[day.easterOffset]) {
    return MOVABLE_LECTIONARY[day.easterOffset];
  }
  if (FIXED_FEAST_LECTIONARY[day.monthDayKey]) {
    return FIXED_FEAST_LECTIONARY[day.monthDayKey];
  }

  const startOfYear = new Date(day.date.getFullYear(), 0, 0);
  const diffMs = day.date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.max(1, Math.floor(diffMs / 86_400_000));
  const item = WEEKDAY_CYCLE[dayOfYear % WEEKDAY_CYCLE.length];

  return {
    occasion: day.movableTitle || (day.dayOfWeek === 0 ? 'Lecturi de Duminică' : 'Lecturile zilei'),
    apostle: item.apostle,
    gospel: item.gospel,
  };
}

export function getAllReferencedLectionaryPassages(): LectionaryPassage[] {
  const passages: LectionaryPassage[] = [];
  for (const entry of Object.values(FIXED_FEAST_LECTIONARY)) {
    passages.push(entry.apostle, entry.gospel);
  }
  for (const entry of Object.values(MOVABLE_LECTIONARY)) {
    passages.push(entry.apostle, entry.gospel);
  }
  for (const entry of WEEKDAY_CYCLE) {
    passages.push(entry.apostle, entry.gospel);
  }
  return passages;
}
