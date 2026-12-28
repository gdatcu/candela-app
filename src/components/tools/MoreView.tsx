import { useEffect, useState } from 'react';
import {
  BookA,
  BookOpenCheck,
  CalendarClock,
  CalendarHeart,
  ChevronRight,
  Church,
  ClipboardCheck,
  Compass,
  Gift,
  Headphones,
  NotebookPen,
  Radio,
  ScrollText,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type {
  ConfessionState,
  OnomasticaEntry,
  PomelnicEntry,
  ReadingProgress,
  UserPreferences,
  VerseBookmark,
} from '../../types/orthodox';
import { AudioPrayersView } from './AudioPrayersView';
import { ConfessionGuide } from './ConfessionGuide';
import { JournalView } from './JournalView';
import { OnomasticiManager } from './OnomasticiManager';
import { OrthodoxDictionaryView } from './OrthodoxDictionaryView';
import { ParastasCalculator } from './ParastasCalculator';
import { PilgrimageView } from './PilgrimageView';
import { PomelnicManager } from './PomelnicManager';
import { PravilaView } from './PravilaView';
import { RadioView } from './RadioView';
import { SettingsView } from './SettingsView';
import { WeddingCalendarView } from './WeddingCalendarView';

export type MoreSection =
  | 'menu'
  | 'radio'
  | 'audio'
  | 'pelerinaje'
  | 'jurnal'
  | 'pomelnic'
  | 'spovedanie'
  | 'pravila'
  | 'onomastici'
  | 'parastas'
  | 'nunti'
  | 'dictionar'
  | 'setari';

/** Opens a screen of Mai multe from outside (the header Settings button, a search result). */
export interface MoreDeepLink {
  section: MoreSection;
  nonce: number;
}

interface MoreMenuItem {
  id: MoreSection;
  title: string;
  subtitle: string;
  icon: typeof ScrollText;
}

interface MoreViewProps {
  openTarget?: MoreDeepLink | null;
  preferences: UserPreferences;
  pomelnic: PomelnicEntry[];
  confession: ConfessionState;
  onomastici: OnomasticaEntry[];
  churchMode: boolean;
  onToggleChurchMode: () => void;
  onUpdatePreferences: (updater: (prev: UserPreferences) => UserPreferences) => void;
  onChangePomelnic: (next: PomelnicEntry[]) => void;
  onChangeConfession: (next: ConfessionState) => void;
  onChangeOnomastici: (next: OnomasticaEntry[]) => void;
  onRestoreBackup: (restored: {
    preferences?: UserPreferences;
    bookmarks?: VerseBookmark[];
    readingProgress?: ReadingProgress | null;
    pomelnic?: PomelnicEntry[];
  }) => void;
}

export function MoreView({
  openTarget,
  preferences,
  pomelnic,
  confession,
  onomastici,
  churchMode,
  onToggleChurchMode,
  onUpdatePreferences,
  onChangePomelnic,
  onChangeConfession,
  onChangeOnomastici,
  onRestoreBackup,
}: MoreViewProps) {
  const [section, setSection] = useState<MoreSection>(openTarget?.section ?? 'menu');

  useEffect(() => {
    if (openTarget) setSection(openTarget.section);
  }, [openTarget]);

  if (section === 'radio') {
    return <RadioView onBack={() => setSection('menu')} />;
  }

  if (section === 'audio') {
    return <AudioPrayersView onBack={() => setSection('menu')} />;
  }

  if (section === 'pelerinaje') {
    return <PilgrimageView onBack={() => setSection('menu')} />;
  }

  if (section === 'jurnal') {
    return <JournalView onBack={() => setSection('menu')} />;
  }

  if (section === 'pomelnic') {
    return (
      <PomelnicManager
        entries={pomelnic}
        onChangeEntries={onChangePomelnic}
        onBack={() => setSection('menu')}
      />
    );
  }

  if (section === 'spovedanie') {
    return (
      <ConfessionGuide
        state={confession}
        onChangeState={onChangeConfession}
        onBack={() => setSection('menu')}
      />
    );
  }

  if (section === 'pravila') {
    return <PravilaView onBack={() => setSection('menu')} />;
  }

  if (section === 'onomastici') {
    return (
      <OnomasticiManager
        entries={onomastici}
        onChangeEntries={onChangeOnomastici}
        onBack={() => setSection('menu')}
      />
    );
  }

  if (section === 'parastas') {
    return <ParastasCalculator onBack={() => setSection('menu')} />;
  }

  if (section === 'nunti') {
    return <WeddingCalendarView onBack={() => setSection('menu')} />;
  }

  if (section === 'dictionar') {
    return <OrthodoxDictionaryView onBack={() => setSection('menu')} />;
  }

  if (section === 'setari') {
    return (
      <SettingsView
        preferences={preferences}
        onUpdatePreferences={onUpdatePreferences}
        onRestoreBackup={onRestoreBackup}
        onBack={() => setSection('menu')}
      />
    );
  }

  const viiCount = pomelnic.filter((p) => p.group === 'vii').length;
  const adormitiCount = pomelnic.filter((p) => p.group === 'adormiti').length;

  const menuItems: MoreMenuItem[] = [
    {
      id: 'radio',
      title: 'Radio Ortodox în direct',
      subtitle: 'Radio Trinitas, Doxologia, Renașterea, Reîntregirea, cu oprire automată',
      icon: Radio,
    },
    {
      id: 'audio',
      title: 'Rugăciuni & Psaltire Audio',
      subtitle: 'Ascultare fără internet, derulare înapoi și înainte, viteză și fișierele tale audio',
      icon: Headphones,
    },
    {
      id: 'pelerinaje',
      title: 'Harta Mănăstirilor & Pelerinaje',
      subtitle: '25 de mănăstiri și catedrale cu hramuri, marcaje și OpenStreetMap',
      icon: Compass,
    },
    {
      id: 'jurnal',
      title: 'Jurnal Duhovnicesc',
      subtitle: 'Gânduri de recunoștință și rugăciune, 100% private pe dispozitiv',
      icon: NotebookPen,
    },
    {
      id: 'pomelnic',
      title: 'Pomelnic',
      subtitle:
        pomelnic.length > 0
          ? `${viiCount} vii • ${adormitiCount} adormiți`
          : 'Liste personale pentru Vii și Adormiți, gata de copiat',
      icon: ScrollText,
    },
    {
      id: 'spovedanie',
      title: 'Ghid de Spovedanie',
      subtitle: 'Cercetare de conștiință privată, cu protecție PIN opțională',
      icon: ClipboardCheck,
    },
    {
      id: 'pravila',
      title: 'Pravila Zilnică & Planuri de Lectură',
      subtitle: 'Rânduiala ta zilnică, Psaltirea în 20 de zile și NT în 90 de zile',
      icon: BookOpenCheck,
    },
    {
      id: 'onomastici',
      title: 'Onomastici (Zile de Nume)',
      subtitle:
        onomastici.length > 0
          ? `${onomastici.length} persoane salvate`
          : 'Ține evidența zilelor de nume ale familiei și prietenilor',
      icon: Gift,
    },
    {
      id: 'parastas',
      title: 'Calculator Parastas & Pomeniri',
      subtitle: 'Soroacele de 3, 9, 40 zile, 3/6/9 luni, 1 an și 7 ani',
      icon: CalendarClock,
    },
    {
      id: 'nunti',
      title: 'Zile în care nu se fac nunți',
      subtitle: 'Verifică orice dată și perioadele canonice din fiecare an',
      icon: CalendarHeart,
    },
    {
      id: 'dictionar',
      title: 'Dicționar Ortodox',
      subtitle: '40 de termeni liturgici explicați clar, 100% offline',
      icon: BookA,
    },
    {
      id: 'setari',
      title: 'Setări, Biblie și copie de siguranță',
      subtitle: 'Temă, text mare, Biblia fără internet, copie de siguranță și aplicația Android',
      icon: Settings,
    },
  ];

  const byId = new Map(menuItems.map((item) => [item.id, item]));
  const pick = (ids: MoreSection[]) =>
    ids.map((id) => byId.get(id)).filter((item): item is MoreMenuItem => Boolean(item));

  // Sections instead of one long list of 12 cards (UI/UX review, finding 6)
  const menuGroups: { id: string; title: string; items: MoreMenuItem[] }[] = [
    {
      id: 'rugaciune',
      title: 'Rugăciune personală',
      items: pick(['pravila', 'pomelnic', 'spovedanie', 'jurnal']),
    },
    { id: 'asculta', title: 'Ascultă', items: pick(['radio', 'audio']) },
    {
      id: 'calendar',
      title: 'Calendar și tradiție',
      items: pick(['onomastici', 'parastas', 'nunti', 'pelerinaje', 'dictionar']),
    },
    { id: 'setari', title: 'Setări', items: pick(['setari']) },
  ];

  return (
    <div className="space-y-5">
      {/* 1-Tap Church Mode Card */}
      <button
        type="button"
        onClick={onToggleChurchMode}
        aria-pressed={churchMode}
        className={`flex min-h-[72px] w-full items-center gap-3.5 rounded-2xl border p-4 text-left shadow-sm transition-colors ${
          churchMode
            ? 'border-pergament-accent bg-pergament-accent/10 dark:border-nocturn-gold dark:bg-nocturn-gold/15'
            : 'border-pergament-border bg-pergament-card hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40'
        }`}
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
          <Church className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Modul „În Biserică”
          </h2>
          <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
            {churchMode
              ? 'Activ — temă Nocturn, ecran aprins și acces rapid la slujbă'
              : 'Activează temă întunecată discretă și menține ecranul aprins'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-pergament-surface px-3 py-1 text-xs font-semibold text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
          {churchMode ? 'Activ' : 'Pornește'}
        </span>
      </button>

      {menuGroups.map((group) => {
        const headingId = `more-group-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={headingId} className="space-y-2">
            <h2
              id={headingId}
              className="px-1 font-display text-base font-semibold text-pergament-text dark:text-nocturn-text"
            >
              {group.title}
            </h2>
            <ul className="divide-y divide-pergament-border overflow-hidden rounded-2xl border border-pergament-border bg-pergament-card shadow-sm dark:divide-nocturn-border dark:border-nocturn-border dark:bg-nocturn-card">
              {group.items.map(({ id, title, subtitle, icon: Icon }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setSection(id)}
                    className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-pergament-surface/60 dark:hover:bg-nocturn-elevated/60"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-pergament-text dark:text-nocturn-text">
                        {title}
                      </span>
                      <span className="mt-0.5 block text-xs text-pergament-muted dark:text-nocturn-muted">
                        {subtitle}
                      </span>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <div className="flex items-center gap-2.5 rounded-2xl border border-pergament-gold/30 bg-pergament-surface/65 px-4 py-3 text-xs text-pergament-muted dark:border-nocturn-gold/25 dark:bg-nocturn-card dark:text-nocturn-muted">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-pergament-gold dark:text-nocturn-gold"
          aria-hidden="true"
        />
        <span>
          Fără conturi, fără reclame, fără urmărire. Totul funcționează 100%
          offline pe dispozitivul tău.
        </span>
      </div>
    </div>
  );
}
