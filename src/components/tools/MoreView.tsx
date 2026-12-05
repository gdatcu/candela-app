import { useState } from 'react';
import {
  ChevronRight,
  ClipboardCheck,
  ScrollText,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type {
  ConfessionState,
  PomelnicEntry,
  ReadingProgress,
  UserPreferences,
  VerseBookmark,
} from '../../types/orthodox';
import { ConfessionGuide } from './ConfessionGuide';
import { PomelnicManager } from './PomelnicManager';
import { SettingsView } from './SettingsView';

type MoreSection = 'menu' | 'pomelnic' | 'spovedanie' | 'setari';

interface MoreViewProps {
  preferences: UserPreferences;
  pomelnic: PomelnicEntry[];
  confession: ConfessionState;
  onUpdatePreferences: (updater: (prev: UserPreferences) => UserPreferences) => void;
  onChangePomelnic: (next: PomelnicEntry[]) => void;
  onChangeConfession: (next: ConfessionState) => void;
  onRestoreBackup: (restored: {
    preferences?: UserPreferences;
    bookmarks?: VerseBookmark[];
    readingProgress?: ReadingProgress | null;
    pomelnic?: PomelnicEntry[];
  }) => void;
}

export function MoreView({
  preferences,
  pomelnic,
  confession,
  onUpdatePreferences,
  onChangePomelnic,
  onChangeConfession,
  onRestoreBackup,
}: MoreViewProps) {
  const [section, setSection] = useState<MoreSection>('menu');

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

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => setSection('pomelnic')}
          className="flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border border-pergament-border bg-pergament-card p-4 text-left shadow-sm transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <ScrollText className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
              Pomelnic
            </h2>
            <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
              {pomelnic.length > 0
                ? `${viiCount} vii • ${adormitiCount} adormiți`
                : 'Liste personale pentru Vii și Adormiți, gata de copiat'}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
        </button>

        <button
          type="button"
          onClick={() => setSection('spovedanie')}
          className="flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border border-pergament-border bg-pergament-card p-4 text-left shadow-sm transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
              Ghid de Spovedanie
            </h2>
            <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
              Cercetare de conștiință privată, cu protecție PIN opțională
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
        </button>

        <button
          type="button"
          onClick={() => setSection('setari')}
          className="flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border border-pergament-border bg-pergament-card p-4 text-left shadow-sm transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <Settings className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
              Setări și Copie de siguranță
            </h2>
            <p className="mt-0.5 text-xs text-pergament-muted dark:text-nocturn-muted">
              Temă, dimensiune text, notificări offline și export JSON
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted" />
        </button>
      </div>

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
