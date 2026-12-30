import { useMemo } from 'react';
import { Search, SearchX } from 'lucide-react';
import { GameCard } from '../components/GameCard';
import { PageHead } from '../components/PageHead';
import { useI18n } from '../context/I18nContext';
import { useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, type GameCategory } from '../data/catalog';
import { AR, EN, normalizeSearch } from '../data/i18n';

export function GamesPage() {
  const { t } = useI18n();
  const { visibleGames } = useStore();
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const q = params.get('q') ?? '';
  const popular = params.get('popular') === '1';
  const catParam = params.get('cat');
  const activeCat: GameCategory | null =
    CATEGORIES.find((c) => c === catParam) ?? null;
  const sortParam = params.get('sort');
  const sort =
    sortParam === 'az' || sortParam === 'za' || sortParam === 'packages'
      ? sortParam
      : 'featured';

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    navigate(qs ? `/games?${qs}` : '/games', { replace: true });
  };

  const filtered = useMemo(() => {
    const needle = normalizeSearch(q);
    let list = visibleGames.filter((g) => {
      if (popular && !g.popular) return false;
      if (activeCat && g.category !== activeCat) return false;
      if (!needle) return true;
      const haystack = normalizeSearch(
        [
          g.name,
          g.nameAr,
          ...g.aliases,
          g.currency.en,
          g.currency.ar,
          EN.categories[g.category],
          AR.categories[g.category],
          g.tagline.en,
          g.tagline.ar,
        ].join(' ')
      );
      return needle.split(' ').every((token) => haystack.includes(token));
    });

    if (sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'za') list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'packages') list = [...list].sort((a, b) => b.packages.length - a.packages.length);

    return list;
  }, [visibleGames, q, popular, activeCat, sort]);

  const filterBtnCls = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
      active
        ? 'border-transparent bg-primary text-[hsl(var(--primary-foreground))]'
        : 'border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary'
    }`;

  return (
    <>
      <PageHead
        eyebrow={t.games.eyebrow}
        title={popular ? t.games.popularTitle : t.games.title}
      >
        {popular ? t.games.popularSub : t.games.sub}
      </PageHead>

      <div className="mx-auto max-w-6xl px-5 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor="games-q" className="sr-only">
              {t.search.label}
            </label>
            <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="games-q"
              type="search"
              value={q}
              onChange={(e) => updateParams({ q: e.target.value || null })}
              placeholder={t.search.placeholder}
              data-testid="input-games-search"
              className="h-12 w-full rounded-full border border-input bg-card pe-4 ps-11 text-base outline-none focus:border-[hsl(var(--rose))] md:text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-[hsl(var(--wine))]">
            <span className="shrink-0">{t.games.sort}</span>
            <select
              value={sort}
              onChange={(e) =>
                updateParams({ sort: e.target.value === 'featured' ? null : e.target.value })
              }
              data-testid="select-sort"
              className="h-12 flex-1 rounded-full border border-input bg-card px-4 text-sm outline-none md:flex-none"
            >
              <option value="featured">{t.games.sortFeatured}</option>
              <option value="az">{t.games.sortAz}</option>
              <option value="za">{t.games.sortZa}</option>
              <option value="packages">{t.games.sortPackages}</option>
            </select>
          </label>
        </div>

        <div
          role="group"
          aria-label={t.games.filters}
          className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1"
        >
          <button
            type="button"
            className={filterBtnCls(!activeCat && !popular)}
            onClick={() => updateParams({ cat: null, popular: null })}
            data-testid="filter-all"
            aria-pressed={!activeCat && !popular}
          >
            {t.games.all}
          </button>
          <button
            type="button"
            className={filterBtnCls(popular)}
            onClick={() => updateParams({ popular: popular ? null : '1' })}
            data-testid="filter-popular"
            aria-pressed={popular}
          >
            {t.games.popularOnly}
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={filterBtnCls(activeCat === cat)}
              onClick={() => updateParams({ cat: activeCat === cat ? null : cat })}
              data-testid={`filter-${cat}`}
              aria-pressed={activeCat === cat}
            >
              {t.categories[cat]}
            </button>
          ))}
        </div>

        <p className="mt-5 text-sm text-muted-foreground" aria-live="polite" data-testid="text-results">
          {t.games.results(filtered.length)}
        </p>

        {filtered.length === 0 ? (
          <div
            className="soft-card mt-4 flex flex-col items-center rounded-[2rem] px-6 py-14 text-center"
            data-testid="status-empty-search"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-secondary text-[hsl(var(--wine))]">
              <SearchX className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-2xl">{t.games.emptyTitle}</h2>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">{t.games.emptyBody}</p>
            <button
              type="button"
              onClick={() => navigate('/games', { replace: true })}
              className="btn-rose mt-6 rounded-full px-6 py-3 text-sm font-bold"
              data-testid="button-reset-filters"
            >
              {t.games.reset}
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
