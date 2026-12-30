import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { hashLocalPin } from '../../services/localStore';
import type { ConfessionState } from '../../types/orthodox';

interface ConfessionQuestion {
  id: string;
  text: string;
}

interface ConfessionCategoryGroup {
  id: string;
  title: string;
  items: ConfessionQuestion[];
}

const CONFESSION_CATEGORIES: ConfessionCategoryGroup[] = [
  {
    id: 'dumnezeu',
    title: 'Față de Dumnezeu',
    items: [
      { id: 'd1', text: 'Am neglijat rugăciunea de dimineață, de seară sau mulțumirea zilnică.' },
      { id: 'd2', text: 'Am lipsit fără motiv întemeiat de la Sfânta Liturghie în duminici și sărbători.' },
      { id: 'd3', text: 'Am rostit numele lui Dumnezeu în deșert, cu mânie sau în glumă.' },
      { id: 'd4', text: 'M-am deznădăjduit, am cârtit în necazuri sau m-am îndoit de purtarea de grijă a lui Dumnezeu.' },
      { id: 'd5', text: 'Am încălcat zilele de post fără binecuvântare sau motiv medical.' },
      { id: 'd6', text: 'Am crezut în superstiții, horoscop, vrăji sau ghicitori.' },
    ],
  },
  {
    id: 'aproapele',
    title: 'Față de aproapele',
    items: [
      { id: 'a1', text: 'Am judecat, am bârfit sau am vorbit de rău pe alții.' },
      { id: 'a2', text: 'Am ținut mânie, ranchiună sau am refuzat să iert pe cineva.' },
      { id: 'a3', text: 'Am mințit, am înșelat sau am ascuns adevărul din interes ori teamă.' },
      { id: 'a4', text: 'Mi-am pierdut răbdarea și am rănit prin cuvinte aspre pe cei din familie.' },
      { id: 'a5', text: 'Am fost nepăsător față de nevoile părinților, ale copiilor sau ale celor aflați în lipsuri.' },
      { id: 'a6', text: 'Am invidiat binele, reușita sau bunurile altora.' },
    ],
  },
  {
    id: 'sine',
    title: 'Față de sine',
    items: [
      { id: 's1', text: 'M-am mândrit, am căutat lauda oamenilor sau m-am socotit mai bun decât alții.' },
      { id: 's2', text: 'Am căzut în lenevie, amânare și risipire a timpului în lucruri nefolositoare.' },
      { id: 's3', text: 'Am mâncat sau am băut peste măsură, fără înfrânare.' },
      { id: 's4', text: 'Mi-am îngăduit gânduri, priviri sau cuvinte necurate.' },
      { id: 's5', text: 'M-am lăsat stăpânit de lăcomie, zgârcenie sau grija excesivă de cele materiale.' },
    ],
  },
];

interface ConfessionGuideProps {
  state: ConfessionState;
  onChangeState: (next: ConfessionState) => void;
  onBack: () => void;
}

export function ConfessionGuide({
  state,
  onChangeState,
  onBack,
}: ConfessionGuideProps) {
  const hasPin = Boolean(state.pinHash);
  const [unlocked, setUnlocked] = useState<boolean>(!hasPin);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.pinHash) {
      setUnlocked(true);
      return;
    }
    const candidate = await hashLocalPin(pinEntry.trim());
    if (candidate === state.pinHash) {
      setUnlocked(true);
      setPinEntry('');
      setPinError(null);
    } else {
      setPinError('Cod PIN incorect. Încearcă din nou.');
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (!/^\d{4}$/.test(clean)) {
      setPinError('Introdu exact 4 cifre pentru codul PIN.');
      return;
    }
    const pinHash = await hashLocalPin(clean);
    onChangeState({ ...state, pinHash });
    setNewPin('');
    setPinError(null);
    setShowPinSetup(false);
  };

  const handleRemovePin = () => {
    onChangeState({ ...state, pinHash: undefined });
    setUnlocked(true);
    setShowPinSetup(false);
  };

  const handleToggleItem = (id: string) => {
    const exists = state.checkedIds.includes(id);
    const checkedIds = exists
      ? state.checkedIds.filter((item) => item !== id)
      : [...state.checkedIds, id];
    onChangeState({ ...state, checkedIds });
  };

  const handleWipeAfterConfession = () => {
    onChangeState({
      ...state,
      checkedIds: [],
      customNotes: '',
    });
    setConfirmWipeOpen(false);
  };

  // --- LOCKED SCREEN ---
  if (hasPin && !unlocked) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Mai multe</span>
          </button>
        </div>

        <form
          onSubmit={handleUnlock}
          className="rounded-2xl border border-pergament-border bg-pergament-card p-6 text-center shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-pergament-text dark:text-nocturn-text">
            Ghid de Spovedanie protejat
          </h2>
          <p className="mt-1.5 text-sm text-pergament-muted dark:text-nocturn-muted">
            Introdu codul tău PIN de 4 cifre pentru a vedea lista privată.
          </p>

          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinEntry}
            onChange={(e) => {
              setPinEntry(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPinError(null);
            }}
            placeholder="••••"
            aria-label="Cod PIN din 4 cifre"
            className="mx-auto mt-4 block min-h-[52px] w-40 rounded-xl border border-pergament-border bg-pergament-bg text-center text-2xl tracking-[0.5em] text-pergament-text focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
          />

          {pinError && (
            <p className="mt-2 text-xs font-medium text-pergament-accent dark:text-nocturn-accent">
              {pinError}
            </p>
          )}

          <button
            type="submit"
            disabled={pinEntry.length !== 4}
            className="mt-4 min-h-[46px] rounded-xl bg-pergament-accent px-6 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-40 dark:bg-nocturn-gold dark:text-nocturn-bg"
          >
            Deblochează
          </button>
        </form>
      </div>
    );
  }

  const totalMarked =
    state.checkedIds.length + (state.customNotes.trim() ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Top Bar */}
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
          onClick={() => {
            setShowPinSetup((prev) => !prev);
            setPinError(null);
          }}
          className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-surface/70 px-3 text-xs font-semibold text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
        >
          {hasPin ? (
            <>
              <Lock className="h-3.5 w-3.5 text-pergament-gold dark:text-nocturn-gold" />
              <span>PIN activ</span>
            </>
          ) : (
            <>
              <KeyRound className="h-3.5 w-3.5" />
              <span>Protejează cu PIN</span>
            </>
          )}
        </button>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-pergament-gold/35 bg-pergament-surface/75 px-4 py-3 text-xs leading-relaxed text-pergament-muted dark:border-nocturn-gold/25 dark:bg-nocturn-card dark:text-nocturn-muted">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-pergament-gold dark:text-nocturn-gold"
          aria-hidden="true"
        />
        <span>
          Această listă este strict privată, salvată doar pe telefonul tău și nu
          este inclusă în exporturi. După Taina Spovedaniei o poți șterge printr-o
          singură atingere.
        </span>
      </div>

      {/* PIN Setup Panel */}
      {showPinSetup && (
        <div className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
          <h3 className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
            {hasPin ? 'Gestionează codul PIN local' : 'Setează un cod PIN (4 cifre)'}
          </h3>
          <form onSubmit={handleSaveNewPin} className="mt-3 flex flex-wrap items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError(null);
              }}
              placeholder="4 cifre"
              aria-label="Cod PIN nou din 4 cifre"
              className="min-h-[44px] w-32 rounded-xl border border-pergament-border bg-pergament-bg px-3 text-center text-base tracking-widest text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-pergament-accent px-4 text-xs font-semibold text-white dark:bg-nocturn-gold dark:text-nocturn-bg"
            >
              {hasPin ? 'Schimbă PIN' : 'Activează PIN'}
            </button>
            {hasPin && (
              <>
                <button
                  type="button"
                  onClick={() => setUnlocked(false)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-pergament-border px-3 text-xs font-semibold text-pergament-text dark:border-nocturn-border dark:text-nocturn-text"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Blochează acum</span>
                </button>
                <button
                  type="button"
                  onClick={handleRemovePin}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-medium text-pergament-accent hover:bg-pergament-accent/10 dark:text-nocturn-accent dark:hover:bg-nocturn-accent/15"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Scoate PIN</span>
                </button>
              </>
            )}
          </form>
          {pinError && (
            <p className="mt-2 text-xs font-medium text-pergament-accent dark:text-nocturn-accent">
              {pinError}
            </p>
          )}
        </div>
      )}

      {/* Categorized Examination of Conscience */}
      {CONFESSION_CATEGORIES.map((category) => (
        <section
          key={category.id}
          className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card"
        >
          <h2 className="mb-3 font-display text-lg font-semibold text-pergament-accent dark:text-nocturn-gold">
            {category.title}
          </h2>
          <div className="space-y-2">
            {category.items.map((item) => {
              const checked = state.checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleToggleItem(item.id)}
                  className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    checked
                      ? 'border-pergament-gold bg-pergament-gold/10 dark:border-nocturn-gold/50 dark:bg-nocturn-gold/10'
                      : 'border-transparent bg-pergament-surface/55 hover:bg-pergament-surface dark:bg-nocturn-elevated/50 dark:hover:bg-nocturn-elevated'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                        : 'border-pergament-muted/50 bg-pergament-card dark:border-nocturn-muted/50 dark:bg-nocturn-card'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <span className="font-serif text-sm leading-relaxed text-pergament-text dark:text-nocturn-text">
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {/* Custom Private Notes */}
      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-4 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <label
          htmlFor="confession-notes"
          className="block font-display text-base font-semibold text-pergament-text dark:text-nocturn-text"
        >
          Alte gânduri sau mărturisiri personale
        </label>
        <textarea
          id="confession-notes"
          rows={4}
          value={state.customNotes}
          onChange={(e) =>
            onChangeState({ ...state, customNotes: e.target.value })
          }
          placeholder="Scrie aici ce dorești să nu uiți la spovedanie..."
          className="mt-2 w-full rounded-xl border border-pergament-border bg-pergament-bg p-3 font-serif text-base text-pergament-text placeholder:text-pergament-muted/70 focus:border-pergament-gold focus:outline-none dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text dark:placeholder:text-nocturn-muted/70"
        />
      </section>

      {/* Prominent Wipe Button */}
      <div className="pt-1">
        <button
          type="button"
          disabled={totalMarked === 0}
          onClick={() => setConfirmWipeOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-pergament-accent/40 bg-pergament-accent/10 px-4 text-sm font-semibold text-pergament-accent transition-colors hover:bg-pergament-accent hover:text-white disabled:opacity-40 dark:border-nocturn-accent/40 dark:bg-nocturn-accent/15 dark:text-nocturn-accent dark:hover:bg-nocturn-accent dark:hover:text-white"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Șterge lista după spovedanie</span>
        </button>
      </div>

      {/* Calm Confirmation Dialog */}
      {confirmWipeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wipe-confession-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-[2px] sm:items-center"
          onClick={() => setConfirmWipeOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-pergament-border bg-pergament-card p-6 shadow-xl dark:border-nocturn-border dark:bg-nocturn-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="wipe-confession-title"
              className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text"
            >
              Ștergi lista de spovedanie?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-pergament-muted dark:text-nocturn-muted">
              Toate punctele bifate și notițele personale vor fi șterse definitiv
              de pe acest dispozitiv, lăsând pagina curată după spovedanie.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmWipeOpen(false)}
                className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-pergament-muted hover:bg-pergament-surface dark:text-nocturn-muted dark:hover:bg-nocturn-elevated"
              >
                Înapoi
              </button>
              <button
                type="button"
                onClick={handleWipeAfterConfession}
                className="min-h-[44px] rounded-xl bg-pergament-accent px-5 text-sm font-semibold text-white dark:bg-nocturn-accent"
              >
                Da, șterge lista
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
