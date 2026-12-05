import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Heart, Loader2 } from 'lucide-react';
import prayersIndexRaw from '../../data/prayers-index.json';
import { matchesRomanianQuery } from '../../services/textSearch';
import type {
  Prayer,
  PrayerCategory,
  PrayerCategoryMeta,
  PrayerIndexItem,
  UserPreferences,
} from '../../types/orthodox';
import { SearchBar } from './SearchBar';
import { TextReader } from './TextReader';

interface PrayersIndexData {
  categories: PrayerCategoryMeta[];
  prayers: PrayerIndexItem[];
}

const prayersIndex = prayersIndexRaw as PrayersIndexData;

// Dynamic import map so Vite splits each prayer category into its own lazy chunk
const categoryLoaders: Record<PrayerCategory, () => Promise<{ default: Prayer[] }>> = {
  dimineata: () =>
    import('../../data/prayers/dimineata.json') as Promise<{ default: Prayer[] }>,
  seara: () =>
    import('../../data/prayers/seara.json') as Promise<{ default: Prayer[] }>,
  impartasanie: () =>
    import('../../data/prayers/impartasanie.json') as Promise<{ default: Prayer[] }>,
  acatiste: () =>
    import('../../data/prayers/acatiste.json') as Promise<{ default: Prayer[] }>,
  paraclise: () =>
    import('../../data/prayers/paraclise.json') as Promise<{ default: Prayer[] }>,
  diverse: () =>
    import('../../data/prayers/dimineata.json') as Promise<{ default: Prayer[] }>,
};

interface PrayersViewProps {
  preferences: UserPreferences;
  onChangeFontSize: (delta: number) => void;
  onToggleReadingFont: () => void;
  onToggleTheme: () => void;
  onToggleFavoritePrayer: (prayerId: string) => void;
}

export function PrayersView({
  preferences,
  onChangeFontSize,
  onToggleReadingFont,
  onToggleTheme,
  onToggleFavoritePrayer,
}: PrayersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PrayerCategory | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [activePrayer, setActivePrayer] = useState<Prayer | null>(null);
  const [loadingPrayerId, setLoadingPrayerId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const categoryLabels = useMemo(
    () =>
      new Map<PrayerCategory, string>(
        prayersIndex.categories.map((c) => [c.id, c.label])
      ),
    []
  );

  const filteredPrayers = useMemo(() => {
    return prayersIndex.prayers.filter((item) => {
      if (onlyFavorites && !preferences.favoritePrayerIds.includes(item.id)) {
        return false;
      }
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const searchable = [
          item.title,
          item.subtitle ?? '',
          categoryLabels.get(item.category) ?? '',
          ...(item.keywords ?? []),
        ].join(' ');
        return matchesRomanianQuery(searchable, searchQuery);
      }
      return true;
    });
  }, [
    onlyFavorites,
    preferences.favoritePrayerIds,
    selectedCategory,
    searchQuery,
    categoryLabels,
  ]);

  const handleOpenPrayer = async (item: PrayerIndexItem) => {
    setLoadingPrayerId(item.id);
    setLoadError(null);
    try {
      const mod = await categoryLoaders[item.category]();
      const found = mod.default.find((p) => p.id === item.id);
      if (found) {
        setActivePrayer(found);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setLoadError('Rugăciunea nu a putut fi încărcată.');
      }
    } catch {
      setLoadError('A apărut o eroare la încărcarea rugăciunii.');
    } finally {
      setLoadingPrayerId(null);
    }
  };

  if (activePrayer) {
    const isFav = preferences.favoritePrayerIds.includes(activePrayer.id);
    return (
      <TextReader
        title={activePrayer.title}
        subtitle={activePrayer.subtitle}
        sections={activePrayer.sections}
        preferences={preferences}
        onBack={() => setActivePrayer(null)}
        onChangeFontSize={onChangeFontSize}
        onToggleReadingFont={onToggleReadingFont}
        onToggleTheme={onToggleTheme}
        isFavorite={isFav}
        onToggleFavorite={() => onToggleFavoritePrayer(activePrayer.id)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <SearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Caută rugăciuni (ex: Tatal Nostru, Efrem, Psalmul 50)..."
        ariaLabel="Caută în cartea de rugăciuni"
      />

      {/* Filter Pills: Favorites + Categories */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          aria-pressed={onlyFavorites}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
            onlyFavorites
              ? 'border-pergament-accent bg-pergament-accent text-white dark:border-nocturn-accent dark:bg-nocturn-accent dark:text-white'
              : 'border-pergament-border bg-pergament-card text-pergament-text hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text dark:hover:bg-nocturn-elevated'
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`}
            aria-hidden="true"
          />
          <span>Favorite ({preferences.favoritePrayerIds.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          aria-pressed={selectedCategory === 'all'}
          className={`inline-flex min-h-[40px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'all'
              ? 'border-pergament-gold bg-pergament-gold/20 text-pergament-text dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
              : 'border-pergament-border bg-pergament-card text-pergament-muted hover:text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted dark:hover:text-nocturn-text'
          }`}
        >
          Toate
        </button>

        {prayersIndex.categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={active}
              className={`inline-flex min-h-[40px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-pergament-gold bg-pergament-gold/20 text-pergament-text dark:border-nocturn-gold dark:bg-nocturn-gold/20 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-card text-pergament-muted hover:text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted dark:hover:text-nocturn-text'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Category Overview Cards (when viewing all without search/favorites filter) */}
      {selectedCategory === 'all' && !searchQuery.trim() && !onlyFavorites && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {prayersIndex.categories.map((cat) => {
            const count = prayersIndex.prayers.filter(
              (p) => p.category === cat.id
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="flex min-h-[76px] flex-col justify-between rounded-2xl border border-pergament-border bg-pergament-surface/60 p-4 text-left transition-colors hover:border-pergament-gold/60 hover:bg-pergament-surface dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/50 dark:hover:bg-nocturn-elevated"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                    {cat.label}
                  </span>
                  <span className="rounded-full bg-pergament-card px-2 py-0.5 text-xs font-medium text-pergament-muted dark:bg-nocturn-elevated dark:text-nocturn-muted">
                    {count}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {loadError && (
        <p className="rounded-xl border border-pergament-accent/30 bg-pergament-accent/10 px-4 py-3 text-sm text-pergament-accent dark:border-nocturn-accent/40 dark:bg-nocturn-accent/15 dark:text-nocturn-accent">
          {loadError}
        </p>
      )}

      {/* Prayer List */}
      <div className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
          {onlyFavorites
            ? 'Rugăciuni favorite'
            : selectedCategory === 'all'
              ? 'Toate rugăciunile'
              : categoryLabels.get(selectedCategory)}
        </h2>

        {filteredPrayers.length === 0 ? (
          <div className="rounded-2xl border border-pergament-border bg-pergament-card p-6 text-center text-sm text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-muted">
            {onlyFavorites
              ? 'Nu ai adăugat încă nicio rugăciune la favorite. Apasă pe inimă în timpul lecturii pentru a o salva.'
              : 'Nu am găsit rugăciuni care să corespundă căutării tale.'}
          </div>
        ) : (
          filteredPrayers.map((item) => {
            const isFav = preferences.favoritePrayerIds.includes(item.id);
            const isLoading = loadingPrayerId === item.id;

            return (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm transition-colors hover:border-pergament-gold/60 dark:border-nocturn-border dark:bg-nocturn-card dark:hover:border-nocturn-gold/40"
              >
                <button
                  type="button"
                  onClick={() => handleOpenPrayer(item)}
                  disabled={isLoading}
                  className="flex min-h-[56px] flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pergament-surface text-pergament-accent dark:bg-nocturn-elevated dark:text-nocturn-gold">
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <BookOpen className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-pergament-muted dark:text-nocturn-muted">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    className="h-5 w-5 shrink-0 text-pergament-muted dark:text-nocturn-muted"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavoritePrayer(item.id)}
                  aria-label={
                    isFav
                      ? `Elimină ${item.title} de la favorite`
                      : `Adaugă ${item.title} la favorite`
                  }
                  aria-pressed={isFav}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-pergament-surface dark:hover:bg-nocturn-elevated"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isFav
                        ? 'fill-pergament-accent text-pergament-accent dark:fill-nocturn-accent dark:text-nocturn-accent'
                        : 'text-pergament-muted dark:text-nocturn-muted'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
