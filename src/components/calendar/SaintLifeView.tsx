import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Flag } from 'lucide-react';
import { lifeContents, lifeKind, lifeReportUrl, loadSaintLife, uncoveredSaints } from '../../services/livesLoader';
import type { PrayerSection, SaintLife, UserPreferences } from '../../types/orthodox';
import { TextReader } from '../reader/TextReader';

const MONTHS = [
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
];

export function formatLifeDay(monthDayKey: string): string {
  const [mm, dd] = monthDayKey.split('-').map(Number);
  return `${dd} ${MONTHS[mm - 1] ?? ''}`.trim();
}

interface SaintLifeViewProps {
  monthDayKey: string;
  preferences: UserPreferences;
  onBack: () => void;
  onChangeFontSize: (delta: number) => void;
  onToggleReadingFont: () => void;
}

/** The full life of the day's saint (or feast), in the same reader as the prayers. */
export function SaintLifeView({
  monthDayKey,
  preferences,
  onBack,
  onChangeFontSize,
  onToggleReadingFont,
}: SaintLifeViewProps) {
  const [life, setLife] = useState<SaintLife | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setLife(null);
    loadSaintLife(monthDayKey)
      .then((found) => {
        if (!active) return;
        setLife(found);
        setStatus(found ? 'ready' : 'error');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [monthDayKey]);

  if (status !== 'ready' || !life) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-pergament-text transition-colors hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Înapoi la Azi</span>
        </button>
        <p
          role="status"
          className="rounded-2xl border border-pergament-border bg-pergament-card p-5 text-base text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
        >
          {status === 'loading'
            ? 'Se încarcă viața sfântului...'
            : 'Viața nu a putut fi încărcată. Deschide-o o dată cu internetul pornit; după aceea o poți citi și fără internet.'}
        </p>
      </div>
    );
  }

  const sections: PrayerSection[] = life.sections.map((section) => ({
    heading: section.heading,
    paragraphs: section.paragraphs,
  }));
  const others = uncoveredSaints(life);
  const contents = lifeContents(life);
  const isFeast = lifeKind(life.saints[0] ?? '') === 'feast';

  return (
    <TextReader
      title={life.title}
      subtitle={`${isFeast ? 'Praznic' : 'Pomenire'} în calendar: ${formatLifeDay(life.day)}`}
      headerExtra={
        contents.length > 1 || others.length > 0 ? (
          <>
            {contents.length > 1 && (
              // A page that tells several calendar lines says so under the title, with a link to each one's part
              <nav aria-label="Sfinții din această pagină" className="mt-3">
                <p className="text-sm font-semibold text-pergament-text dark:text-nocturn-text">În această pagină:</p>
                <ul className="mt-1">
                  {contents.map(({ saint, section }) => (
                    <li key={saint}>
                      {section === null ? (
                        <span className="inline-flex min-h-[44px] items-center py-1 text-sm text-pergament-text dark:text-nocturn-text">
                          {saint}
                        </span>
                      ) : (
                        <a
                          href={`#reader-sec-${section}`}
                          className="inline-flex min-h-[44px] items-center py-1 text-sm text-pergament-text underline decoration-pergament-muted/60 underline-offset-2 hover:text-pergament-accent dark:text-nocturn-text dark:decoration-nocturn-muted/60 dark:hover:text-nocturn-gold"
                        >
                          {saint}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {others.length > 0 && (
              <p className="mt-2 text-sm text-pergament-muted dark:text-nocturn-muted">
                Tot în această zi, calendarul mai pomenește: {others.join('; ')}. Candela va adăuga și aceste
                pomeniri.
              </p>
            )}
          </>
        ) : undefined
      }
      sections={sections}
      preferences={preferences}
      onBack={onBack}
      onChangeFontSize={onChangeFontSize}
      onToggleReadingFont={onToggleReadingFont}
      footer={
        <div className="space-y-4 text-sm text-pergament-muted dark:text-nocturn-muted">
          <p>
            Text scris pentru Candela, cu cuvinte proprii, din fapte pe care le confirmă cel puțin două
            surse. Ce ține de tradiția Bisericii, nu de istorie, este spus „după tradiție”.
          </p>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-pergament-accent dark:text-nocturn-gold">
              Surse
            </h3>
            <ul className="space-y-0.5">
              {life.sources.map((source) => (
                <li key={source.id}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 py-1 text-pergament-text underline decoration-pergament-border underline-offset-2 hover:text-pergament-accent dark:text-nocturn-text dark:decoration-nocturn-border dark:hover:text-nocturn-gold"
                  >
                    <span className="min-w-0 break-words">{source.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <a
            href={lifeReportUrl(life)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border px-3.5 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-surface dark:border-nocturn-border dark:text-nocturn-gold dark:hover:bg-nocturn-elevated"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span>Semnalează o greșeală</span>
          </a>
        </div>
      }
    />
  );
}
