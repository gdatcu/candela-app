export type JournalTag =
  | 'Recunoștință'
  | 'Rugăciune'
  | 'Spovedanie'
  | 'Pelerinaj'
  | 'Cuvânt de folos';

export interface JournalEntry {
  id: string;
  createdAt: string;
  dateLabel: string;
  tag: JournalTag;
  title: string;
  content: string;
}

const JOURNAL_KEY = 'candela_journal_v1';

export const JOURNAL_TAGS: JournalTag[] = [
  'Recunoștință',
  'Rugăciune',
  'Spovedanie',
  'Pelerinaj',
  'Cuvânt de folos',
];

export function loadJournalEntries(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is JournalEntry =>
        typeof e === 'object' &&
        e !== null &&
        typeof e.id === 'string' &&
        typeof e.content === 'string'
    );
  } catch {
    return [];
  }
}

export function saveJournalEntries(entries: JournalEntry[]): void {
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}

export function exportJournalAsMarkdown(entries: JournalEntry[]): string {
  const lines = ['# Jurnal Duhovnicesc — Rânduiala', ''];
  for (const entry of entries) {
    lines.push(`## ${entry.title || 'Însemnare'} (${entry.dateLabel})`);
    lines.push(`*Categorie: ${entry.tag}*`);
    lines.push('');
    lines.push(entry.content);
    lines.push('');
    lines.push('---');
    lines.push('');
  }
  return lines.join('\n');
}
