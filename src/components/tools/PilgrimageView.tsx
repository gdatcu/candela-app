import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import {
  getGeoNavigationUrl,
  getOpenStreetMapUrl,
  loadPilgrimageState,
  MONASTERIES,
  projectRomaniaPoint,
  savePilgrimageState,
  type Monastery,
  type PilgrimageMap,
} from '../../services/pilgrimageStore';
import { matchesRomanianQuery } from '../../services/textSearch';

interface PilgrimageViewProps {
  onBack: () => void;
}

const REGIONS = [
  'Toate',
  'Salvate',
  'Moldova',
  'Transilvania',
  'Muntenia',
  'Oltenia',
  'Maramureș',
  'Dobrogea',
];

export function PilgrimageView({ onBack }: PilgrimageViewProps) {
  const [pilgrimage, setPilgrimage] = useState<PilgrimageMap>(loadPilgrimageState);
  const [region, setRegion] = useState<string>('Toate');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return MONASTERIES.filter((m) => {
      if (region === 'Salvate') {
        const entry = pilgrimage[m.id];
        if (!entry?.bookmarked && !entry?.visited) return false;
      } else if (region !== 'Toate' && m.region !== region) {
        return false;
      }
      if (query.trim()) {
        const haystack = `${m.name} ${m.county} ${m.region} ${m.patronSaint} ${m.feastDate}`;
        return matchesRomanianQuery(haystack, query);
      }
      return true;
    });
  }, [region, query, pilgrimage]);

  const selectedMonastery: Monastery | null = useMemo(() => {
    if (!selectedId) return null;
    return MONASTERIES.find((m) => m.id === selectedId) ?? null;
  }, [selectedId]);

  const bookmarkedCount = Object.values(pilgrimage).filter((e) => e.bookmarked).length;
  const visitedCount = Object.values(pilgrimage).filter((e) => e.visited).length;

  const updateEntry = (
    id: string,
    updater: (prev: { bookmarked: boolean; visited: boolean; note?: string }) => {
      bookmarked: boolean;
      visited: boolean;
      note?: string;
    }
  ) => {
    setPilgrimage((prev) => {
      const current = prev[id] ?? { bookmarked: false, visited: false };
      const next = { ...prev, [id]: updater(current) };
      savePilgrimageState(next);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-pergament-border bg-pergament-card px-3.5 text-sm font-medium text-pergament-text transition-colors hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Înapoi</span>
      </button>

      {/* Header & Summary */}
      <section className="rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-[9rem] flex-1">
            <h2 className="font-display text-2xl font-semibold text-pergament-text dark:text-nocturn-text">
              Harta Mănăstirilor & Pelerinaje
            </h2>
            <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
              {MONASTERIES.length} mănăstiri și catedrale · {bookmarkedCount} de vizitat · {visitedCount} vizitate
            </p>
          </div>
        </div>

        {/* 100% Offline Interactive SVG Map of Romania */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-pergament-border bg-pergament-surface/70 p-2 dark:border-nocturn-border dark:bg-nocturn-elevated/70">
          <svg
            viewBox="0 0 360 240"
            role="img"
            aria-label="Harta offline a mănăstirilor ortodoxe din România"
            className="h-48 w-full"
          >
            {/* Stylized Romania outline */}
            <path
              d="M72 48 L128 32 L195 26 L248 48 L272 95 L302 152 L286 196 L232 210 L165 212 L106 198 L58 168 L36 122 L48 76 Z"
              className="fill-pergament-card stroke-pergament-gold/60 dark:fill-nocturn-card dark:stroke-nocturn-gold/50"
              strokeWidth="1.8"
            />
            {filtered.map((m) => {
              const { x, y } = projectRomaniaPoint(m.lat, m.lng);
              const status = pilgrimage[m.id];
              const isSelected = selectedId === m.id;
              const fillClass = status?.visited
                ? 'fill-emerald-600 dark:fill-emerald-400'
                : status?.bookmarked
                  ? 'fill-pergament-gold dark:fill-nocturn-gold'
                  : 'fill-pergament-accent dark:fill-nocturn-accent';

              return (
                <g
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className="cursor-pointer"
                >
                  <title>{`${m.name} (${m.county})`}</title>
                  {isSelected && (
                    <circle
                      cx={x}
                      cy={y}
                      r={10}
                      className="fill-pergament-gold/30 dark:fill-nocturn-gold/30"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 4.5}
                    className={`${fillClass} stroke-white dark:stroke-nocturn-bg`}
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs text-pergament-muted dark:text-nocturn-muted">
            <span>Atinge un punct pe hartă sau alege din listă · OpenStreetMap la 1 atingere</span>
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-pergament-accent dark:bg-nocturn-accent" />
                Lăcaș
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-pergament-gold dark:bg-nocturn-gold" />
                Salvat
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                Vizitat
              </span>
            </span>
          </div>
        </div>

        {/* Selected pin quick banner */}
        {selectedMonastery && (
          <div className="mt-3 rounded-xl border border-pergament-gold/50 bg-pergament-surface/80 p-3 dark:border-nocturn-gold/40 dark:bg-nocturn-elevated">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-[9rem] flex-1">
                <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                  {selectedMonastery.name}
                </p>
                <p className="text-xs text-pergament-accent dark:text-nocturn-gold">
                  Hram: {selectedMonastery.patronSaint} ({selectedMonastery.feastDate})
                </p>
              </div>
              <a
                href={getOpenStreetMapUrl(selectedMonastery)}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg bg-pergament-accent px-2.5 text-xs font-semibold text-white dark:bg-nocturn-accent"
              >
                <span>OSM</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* Search input */}
        <div className="relative mt-4">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pergament-muted dark:text-nocturn-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută o mănăstire"
            aria-label="Caută mănăstiri"
            aria-describedby="pilgrimage-search-hint"
            className="min-h-[44px] w-full rounded-xl border border-pergament-border bg-pergament-bg pl-10 pr-3 text-sm text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text"
          />
        </div>
        <p id="pilgrimage-search-hint" className="mt-1.5 px-1 text-xs text-pergament-muted dark:text-nocturn-muted">
          După nume, județ sau hram. De exemplu: Putna, Parascheva.
        </p>

        {/* Region filters */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {REGIONS.map((reg) => {
            const active = region === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => setRegion(reg)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-gold dark:bg-nocturn-gold dark:text-nocturn-bg'
                    : 'border-pergament-border bg-pergament-surface/60 text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
                }`}
              >
                {reg}
              </button>
            );
          })}
        </div>
      </section>

      {/* Monasteries List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-pergament-border bg-pergament-card p-5 text-center text-xs text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
            Nu s-au găsit mănăstiri pentru filtrul ales.
          </p>
        ) : (
          filtered.map((m) => {
            const entry = pilgrimage[m.id] ?? { bookmarked: false, visited: false };
            const isSelected = selectedId === m.id;

            return (
              <article
                key={m.id}
                className={`rounded-2xl border p-4 shadow-sm transition-colors ${
                  isSelected
                    ? 'border-pergament-gold bg-pergament-surface/40 dark:border-nocturn-gold dark:bg-nocturn-elevated/40'
                    : 'border-pergament-border bg-pergament-card dark:border-nocturn-border dark:bg-nocturn-card'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h3 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
                      {m.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-pergament-muted dark:text-nocturn-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {m.county} · {m.region} · Ctitorită: {m.founded}
                      </span>
                    </p>
                  </button>
                </div>

                <p className="mt-2 text-xs font-semibold text-pergament-accent dark:text-nocturn-gold">
                  Hram: {m.patronSaint} ({m.feastDate})
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
                  {m.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateEntry(m.id, (prev) => ({
                        ...prev,
                        bookmarked: !prev.bookmarked,
                      }))
                    }
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      entry.bookmarked
                        ? 'border-pergament-gold bg-pergament-gold/15 text-pergament-text dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                        : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
                    }`}
                  >
                    {entry.bookmarked ? (
                      <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{entry.bookmarked ? 'Salvat pelerinaj' : 'De vizitat'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateEntry(m.id, (prev) => ({
                        ...prev,
                        visited: !prev.visited,
                      }))
                    }
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      entry.visited
                        ? 'border-emerald-600/50 bg-emerald-600/10 text-emerald-700 dark:border-emerald-400/50 dark:text-emerald-300'
                        : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{entry.visited ? 'Vizitat' : 'Am fost aici'}</span>
                  </button>

                  <a
                    href={getOpenStreetMapUrl(m)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-surface/60 px-3 text-xs font-semibold text-pergament-text hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>OpenStreetMap</span>
                  </a>

                  <a
                    href={getGeoNavigationUrl(m)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-pergament-border bg-pergament-surface/60 px-3 text-xs font-semibold text-pergament-text hover:border-pergament-gold dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
                  >
                    <Navigation className="h-4 w-4" aria-hidden="true" />
                    <span>Traseu</span>
                  </a>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
