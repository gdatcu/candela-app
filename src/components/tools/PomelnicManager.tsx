import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { PomelnicEntry, PomelnicGroup } from '../../types/orthodox';

interface PomelnicManagerProps {
  entries: PomelnicEntry[];
  onChangeEntries: (next: PomelnicEntry[]) => void;
  onBack: () => void;
}

export function PomelnicManager({
  entries,
  onChangeEntries,
  onBack,
}: PomelnicManagerProps) {
  const [activeGroup, setActiveGroup] = useState<PomelnicGroup>('vii');
  const [nameInput, setNameInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNote, setEditNote] = useState('');

  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const viiList = entries
    .filter((e) => e.group === 'vii')
    .sort((a, b) => a.order - b.order);
  const adormitiList = entries
    .filter((e) => e.group === 'adormiti')
    .sort((a, b) => a.order - b.order);

  const currentList = activeGroup === 'vii' ? viiList : adormitiList;

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    if (!trimmedName) return;

    const maxOrder = currentList.reduce((acc, item) => Math.max(acc, item.order), -1);
    const newEntry: PomelnicEntry = {
      id: `pom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      note: noteInput.trim() || undefined,
      group: activeGroup,
      order: maxOrder + 1,
    };

    onChangeEntries([...entries, newEntry]);
    setNameInput('');
    setNoteInput('');
  };

  const handleDelete = (id: string) => {
    onChangeEntries(entries.filter((e) => e.id !== id));
  };

  const handleStartEdit = (entry: PomelnicEntry) => {
    setEditingId(entry.id);
    setEditName(entry.name);
    setEditNote(entry.note ?? '');
  };

  const handleSaveEdit = () => {
    if (!editingId || !editName.trim()) return;
    onChangeEntries(
      entries.map((item) =>
        item.id === editingId
          ? {
              ...item,
              name: editName.trim(),
              note: editNote.trim() || undefined,
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= currentList.length) return;

    const reordered = [...currentList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updatedGroup = reordered.map((item, idx) => ({ ...item, order: idx }));
    const otherGroup = entries.filter((e) => e.group !== activeGroup);
    onChangeEntries([...otherGroup, ...updatedGroup]);
  };

  const handleCopyPomelnic = async () => {
    const lines: string[] = [];
    if (viiList.length > 0) {
      lines.push('POMELNIC — PENTRU SĂNĂTATE (VII)');
      viiList.forEach((item, idx) => {
        lines.push(
          `${idx + 1}. ${item.name}${item.note ? ` (${item.note})` : ''}`
        );
      });
    }
    if (adormitiList.length > 0) {
      if (lines.length > 0) lines.push('');
      lines.push('POMELNIC — PENTRU ODIHNĂ (ADORMIȚI)');
      adormitiList.forEach((item, idx) => {
        lines.push(
          `${idx + 1}. ${item.name}${item.note ? ` (${item.note})` : ''}`
        );
      });
    }

    if (lines.length === 0) {
      showTempFeedback('Pomelnicul este gol. Adaugă cel puțin un nume.');
      return;
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showTempFeedback('Nu am putut accesa clipboard-ul.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: 'Candela-Pomelnic',
            exportedAt: new Date().toISOString(),
            entries,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `candela-pomelnic-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showTempFeedback('Copia de siguranță a pomelnicului a fost descărcată.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          entries?: PomelnicEntry[];
          pomelnic?: PomelnicEntry[];
        };
        const imported = Array.isArray(parsed.entries)
          ? parsed.entries
          : Array.isArray(parsed.pomelnic)
            ? parsed.pomelnic
            : null;
        if (!imported) {
          showTempFeedback('Fișierul nu conține un pomelnic valid.');
          return;
        }
        const valid = imported.filter(
          (item) =>
            item &&
            typeof item.name === 'string' &&
            (item.group === 'vii' || item.group === 'adormiti')
        );
        onChangeEntries(
          valid.map((item, idx) => ({
            id: item.id || `pom-imp-${Date.now()}-${idx}`,
            name: item.name,
            note: item.note,
            group: item.group,
            order: typeof item.order === 'number' ? item.order : idx,
          }))
        );
        showTempFeedback(`Am importat ${valid.length} nume în pomelnic.`);
      } catch {
        showTempFeedback('Fișierul JSON nu a putut fi citit.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Mai multe</span>
        </button>

        <button
          type="button"
          onClick={handleCopyPomelnic}
          className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pergament-accent px-3.5 text-xs font-semibold text-white transition-colors hover:opacity-95 dark:bg-nocturn-gold dark:text-nocturn-bg"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Copiat!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Copiază pomelnicul</span>
            </>
          )}
        </button>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-pergament-gold/35 bg-pergament-surface/75 px-4 py-3 text-xs text-pergament-muted dark:border-nocturn-gold/25 dark:bg-nocturn-card dark:text-nocturn-muted">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-pergament-gold dark:text-nocturn-gold"
          aria-hidden="true"
        />
        <span>Datele rămân exclusiv pe telefonul tău.</span>
      </div>

      {/* Vii / Adormiți Tabs */}
      <div
        role="tablist"
        aria-label="Categorii pomelnic"
        className="grid grid-cols-2 rounded-2xl border border-pergament-border bg-pergament-surface/80 p-1 dark:border-nocturn-border dark:bg-nocturn-card"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeGroup === 'vii'}
          onClick={() => setActiveGroup('vii')}
          className={`min-h-[46px] rounded-xl text-sm font-semibold transition-colors ${
            activeGroup === 'vii'
              ? 'bg-pergament-card text-pergament-accent shadow-sm dark:bg-nocturn-elevated dark:text-nocturn-gold'
              : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
          }`}
        >
          Vii ({viiList.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeGroup === 'adormiti'}
          onClick={() => setActiveGroup('adormiti')}
          className={`min-h-[46px] rounded-xl text-sm font-semibold transition-colors ${
            activeGroup === 'adormiti'
              ? 'bg-pergament-card text-pergament-text shadow-sm ring-1 ring-pergament-border dark:bg-nocturn-elevated dark:text-nocturn-text dark:ring-nocturn-border'
              : 'text-pergament-muted hover:text-pergament-text dark:text-nocturn-muted dark:hover:text-nocturn-text'
          }`}
        >
          Adormiți ({adormitiList.length})
        </button>
      </div>

      {/* Add Name Form */}
      <form
        onSubmit={handleAdd}
        className={`rounded-2xl border p-4 shadow-sm ${
          activeGroup === 'vii'
            ? 'border-pergament-gold/40 bg-pergament-card dark:border-nocturn-gold/30 dark:bg-nocturn-card'
            : 'border-pergament-border bg-pergament-surface/60 dark:border-nocturn-border dark:bg-nocturn-card/85'
        }`}
      >
        <p className="mb-3 font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
          {activeGroup === 'vii'
            ? 'Adaugă nume pentru sănătate (Vii)'
            : 'Adaugă nume pentru veșnică pomenire (Adormiți)'}
        </p>

        <div className="space-y-2.5">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Nume de botez (ex: Ioan, Maria, Elena)"
            aria-label="Nume de botez"
            className="min-h-[46px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-base text-pergament-text placeholder:text-pergament-muted/75 focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text dark:placeholder:text-nocturn-muted/75"
          />
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder={
              activeGroup === 'vii'
                ? 'Mențiune opțională (ex: cu familia, bolnav)'
                : 'Mențiune opțională (ex: bunicul, cu tot neamul)'
            }
            aria-label="Mențiune opțională"
            className="min-h-[46px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3.5 text-sm text-pergament-text placeholder:text-pergament-muted/75 focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text dark:placeholder:text-nocturn-muted/75"
          />
          {/* Own row: the note box keeps the full width on a phone, also with larger text */}
          <button
            type="submit"
            disabled={!nameInput.trim()}
            aria-label="Adaugă în pomelnic"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-40 dark:bg-nocturn-gold dark:text-nocturn-bg"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Adaugă</span>
          </button>
        </div>
      </form>

      {feedback && (
        <p className="rounded-xl border border-pergament-gold/40 bg-pergament-surface px-4 py-2.5 text-xs font-medium text-pergament-text dark:border-nocturn-gold/30 dark:bg-nocturn-elevated dark:text-nocturn-text">
          {feedback}
        </p>
      )}

      {/* Names List */}
      <div className="space-y-2">
        {currentList.length === 0 ? (
          <div className="rounded-2xl border border-pergament-border bg-pergament-card p-6 text-center text-sm text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
            {activeGroup === 'vii'
              ? 'Lista pentru vii este goală. Adaugă mai sus numele celor dragi.'
              : 'Lista pentru cei adormiți este goală. Adaugă mai sus numele celor pomeniți.'}
          </div>
        ) : (
          currentList.map((entry, idx) => {
            const isEditing = editingId === entry.id;

            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-pergament-border bg-pergament-card p-3 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Editează numele"
                      className="min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3 text-base text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
                    />
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Mențiune opțională"
                      aria-label="Editează mențiunea"
                      className="min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg px-3 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-medium text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
                      >
                        <X className="h-4 w-4" />
                        <span>Anulează</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-pergament-accent px-3.5 text-xs font-semibold text-white dark:bg-nocturn-gold dark:text-nocturn-bg"
                      >
                        <Check className="h-4 w-4" />
                        <span>Salvează</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {/* The name gets the full width and the 4 actions sit on a second row, so long names and larger app text don't squeeze into a narrow column */}
                    <div className="min-w-0 px-1 pt-0.5">
                      <p className="break-words font-serif text-base font-medium text-pergament-text dark:text-nocturn-text">
                        <span className="mr-2 font-sans text-xs font-semibold text-pergament-muted dark:text-nocturn-muted">
                          {idx + 1}.
                        </span>
                        {entry.name}
                      </p>
                      {entry.note && (
                        <p className="mt-0.5 break-words pl-5 text-xs italic text-pergament-muted dark:text-nocturn-muted">
                          {entry.note}
                        </p>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label={`Acțiuni pentru ${entry.name}`}
                      className="flex items-center justify-end gap-1 border-t border-pergament-border/70 pt-1 dark:border-nocturn-border/70"
                    >
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        aria-label={`Mută ${entry.name} mai sus`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-pergament-muted hover:bg-pergament-surface disabled:opacity-25 dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === currentList.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        aria-label={`Mută ${entry.name} mai jos`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-pergament-muted hover:bg-pergament-surface disabled:opacity-25 dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(entry)}
                        aria-label={`Editează ${entry.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-pergament-muted hover:bg-pergament-surface hover:text-pergament-text dark:text-nocturn-muted dark:hover:bg-nocturn-elevated dark:hover:text-nocturn-text"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        aria-label={`Șterge ${entry.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-pergament-muted hover:bg-pergament-accent/10 hover:text-pergament-accent dark:text-nocturn-muted dark:hover:bg-nocturn-accent/15 dark:hover:text-nocturn-accent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Backup / Restore Pomelnic */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pergament-border bg-pergament-surface/50 p-3 dark:border-nocturn-border dark:bg-nocturn-card">
        <span className="text-xs font-medium text-pergament-muted dark:text-nocturn-muted">
          Transfer pe alt telefon (JSON):
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-card px-3 text-xs font-semibold text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportă</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-card px-3 text-xs font-semibold text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importă</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
