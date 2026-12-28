import type { Prayer, PrayerCategory, PrayerSection } from '../types/orthodox';

export interface BouquetStepRef {
  prayerId: string;
  category: PrayerCategory;
  shortLabel: string;
}

export interface PrayerBouquetDef {
  id: string;
  title: string;
  // No step count here: the card shows steps.length, so the number can't drift.
  subtitle: string;
  category: PrayerCategory;
  durationLabel: string;
  steps: BouquetStepRef[];
  closingSection: PrayerSection;
}

const CLOSING_MORNING: PrayerSection = {
  heading: 'Încheierea rânduielii de dimineață',
  rubric: 'Cu închinăciune, încheiem rugăciunea dimineții:',
  paragraphs: [
    'Cuvine-se cu adevărat să te fericim pe tine, Născătoare de Dumnezeu, cea pururea fericită și prea nevinovată și Maica Dumnezeului nostru. Ceea ce ești mai cinstită decât heruvimii și mai slăvită fără de asemănare decât serafimii, care fără stricăciune pe Dumnezeu Cuvântul ai născut, pe tine, cea cu adevărat Născătoare de Dumnezeu, te mărim.',
    'Slavă Tatălui și Fiului și Sfântului Duh. Și acum și pururea și în vecii vecilor. Amin. Doamne miluiește (de 3 ori).',
    'Pentru rugăciunile Sfinților Părinților noștri, Doamne Iisuse Hristoase, Fiul lui Dumnezeu, miluiește-ne și ne mântuiește pe noi. Amin.',
  ],
};

const CLOSING_EVENING: PrayerSection = {
  heading: 'Încheierea rânduielii de seară',
  rubric: 'Însemnându-te cu semnul Sfintei Cruci, încheie rugăciunea de seară:',
  paragraphs: [
    'Nădejdea mea este Tatăl, scăparea mea este Fiul, acoperământul meu este Duhul Sfânt, Treime Sfântă, slavă Ție!',
    'Cuvine-se cu adevărat să te fericim pe tine, Născătoare de Dumnezeu, cea pururea fericită și prea nevinovată și Maica Dumnezeului nostru.',
    'Pentru rugăciunile Sfinților Părinților noștri, Doamne Iisuse Hristoase, Fiul lui Dumnezeu, miluiește-ne și ne mântuiește pe noi. Amin.',
  ],
};

const CLOSING_COMMUNION: PrayerSection = {
  heading: 'Încheierea rânduielii',
  rubric: 'Cu smerenie și mulțumire:',
  paragraphs: [
    'Slavă Tatălui și Fiului și Sfântului Duh. Și acum și pururea și în vecii vecilor. Amin. Doamne miluiește (de 3 ori).',
    'Pentru rugăciunile Sfinților Părinților noștri, Doamne Iisuse Hristoase, Fiul lui Dumnezeu, miluiește-ne și ne mântuiește pe noi. Amin.',
  ],
};

export const PRAYER_BOUQUETS: PrayerBouquetDef[] = [
  {
    id: 'randuiala-diminetii',
    title: 'Rânduiala Rugăciunilor Dimineții',
    subtitle: 'Toate rugăciunile dimineții, în ordinea tradițională',
    category: 'dimineata',
    durationLabel: '~10 min',
    steps: [
      { prayerId: 'rugaciunile-incepatoare', category: 'dimineata', shortLabel: 'Începătoare' },
      { prayerId: 'psalmul-50', category: 'seara', shortLabel: 'Psalmul 50' },
      { prayerId: 'crezul', category: 'dimineata', shortLabel: 'Crezul' },
      { prayerId: 'rugaciunea-sf-macarie-dimineata', category: 'dimineata', shortLabel: 'Sf. Macarie' },
      { prayerId: 'rugaciunea-sf-vasile-dimineata', category: 'dimineata', shortLabel: 'Sf. Vasile' },
      { prayerId: 'rugaciunea-catre-maica-domnului-dimineata', category: 'dimineata', shortLabel: 'Maica Domnului' },
      { prayerId: 'rugaciunea-catre-ingerul-pazitor', category: 'dimineata', shortLabel: 'Îngerul Păzitor' },
      { prayerId: 'rugaciune-dimineata-scurta', category: 'dimineata', shortLabel: 'Binecuvântarea zilei' },
    ],
    closingSection: CLOSING_MORNING,
  },
  {
    id: 'randuiala-serii',
    title: 'Rânduiala Rugăciunilor de Seară',
    subtitle: 'Toate rugăciunile de seară, înainte de somn, în ordinea tradițională',
    category: 'seara',
    durationLabel: '~10 min',
    steps: [
      { prayerId: 'rugaciunile-incepatoare', category: 'dimineata', shortLabel: 'Începătoare' },
      { prayerId: 'psalmul-50', category: 'seara', shortLabel: 'Psalmul 50' },
      { prayerId: 'crezul', category: 'dimineata', shortLabel: 'Crezul' },
      { prayerId: 'rugaciunea-sf-macarie-seara', category: 'seara', shortLabel: 'Sf. Macarie' },
      { prayerId: 'rugaciunea-sf-ioan-gura-de-aur-seara', category: 'seara', shortLabel: 'Sf. Ioan Gură de Aur' },
      { prayerId: 'lumina-lina', category: 'seara', shortLabel: 'Lumină lină' },
      { prayerId: 'rugaciune-seara-somn', category: 'seara', shortLabel: 'Înainte de somn' },
      { prayerId: 'rugaciunea-sfintei-cruci-seara', category: 'seara', shortLabel: 'Sfânta Cruce' },
    ],
    closingSection: CLOSING_EVENING,
  },
  {
    id: 'randuiala-impartasaniei',
    title: 'Rânduiala Sfintei Împărtășanii',
    subtitle: 'Pregătirea, mărturisirea și mulțumirea după Sfintele Taine',
    category: 'impartasanie',
    durationLabel: '~12 min',
    steps: [
      { prayerId: 'rugaciunile-incepatoare', category: 'dimineata', shortLabel: 'Începătoare' },
      { prayerId: 'randuiala-sfintei-impartasanii', category: 'impartasanie', shortLabel: 'Pregătirea' },
      { prayerId: 'inainte-de-impartasanie', category: 'impartasanie', shortLabel: 'Cred, Doamne' },
      { prayerId: 'multumire-dupa-impartasanie', category: 'impartasanie', shortLabel: 'Mulțumire' },
      { prayerId: 'rugaciunea-sf-vasile-dupa-impartasanie', category: 'impartasanie', shortLabel: 'Sf. Vasile' },
    ],
    closingSection: CLOSING_COMMUNION,
  },
];

export async function composePrayerBouquet(
  bouquet: PrayerBouquetDef,
  loaders: Record<PrayerCategory, () => Promise<{ default: Prayer[] }>>
): Promise<Prayer> {
  const neededCategories = Array.from(new Set(bouquet.steps.map((s) => s.category)));
  const loadedEntries = await Promise.all(
    neededCategories.map(async (cat) => {
      const mod = await loaders[cat]();
      return [cat, mod.default] as const;
    })
  );
  const byCategory = new Map<PrayerCategory, Prayer[]>(loadedEntries);

  const sections: PrayerSection[] = [];

  bouquet.steps.forEach((step, idx) => {
    const list = byCategory.get(step.category) ?? [];
    const prayer = list.find((p) => p.id === step.prayerId);
    if (!prayer) return;

    prayer.sections.forEach((sec, secIdx) => {
      const stepPrefix = `${idx + 1}. ${prayer.title}`;
      const heading =
        secIdx === 0
          ? sec.heading
            ? `${stepPrefix} — ${sec.heading}`
            : stepPrefix
          : sec.heading;

      const audioPrayerId =
        secIdx === 0
          ? step.prayerId
          : sec.heading === 'Tatăl Nostru'
            ? 'tatal-nostru'
            : sec.audioPrayerId;

      sections.push({
        heading,
        rubric: sec.rubric,
        paragraphs: sec.paragraphs,
        ...(audioPrayerId ? { audioPrayerId } : {}),
      });
    });
  });

  sections.push(bouquet.closingSection);

  return {
    id: bouquet.id,
    title: bouquet.title,
    category: bouquet.category,
    subtitle: bouquet.subtitle,
    sections,
  };
}
