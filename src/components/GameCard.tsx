import { ArrowRight } from 'lucide-react';
import { Link } from '../context/RouterContext';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';
import { type GameItem } from '../data/catalog';

export function GameCard({ game, badge }: { game: GameItem; badge?: string }) {
  const { t, l, lang } = useI18n();
  const { resolveImageSrc, handleImageError } = useStore();
  const currencyLabel = l(game.currency);

  return (
    <Link
      href={`/game/${game.slug}`}
      data-testid={`card-game-${game.slug}`}
      className="game-card-surface soft-card group flex flex-col overflow-hidden rounded-[1.6rem] p-2"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-secondary">
        <img
          src={resolveImageSrc(game.image)}
          alt={game.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => handleImageError(game.image)}
          className="game-card-image h-full w-full object-cover transition-transform duration-500"
        />
        {badge && (
          <span className="absolute start-2 top-2 rounded-md bg-card/92 px-2.5 py-1 text-[11px] font-bold text-[hsl(var(--wine))] shadow-sm">
            {badge}
          </span>
        )}
        {currencyLabel && (
          <span className="sr-only">{currencyLabel}</span>
        )}
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 start-2.5 h-2.5 w-6 rounded-full bg-card/90 shadow-xs"
        />
      </div>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-3">
        <h3
          className={`text-base leading-snug md:text-lg ${
            lang === 'ar' ? 'font-sans font-bold' : 'font-semibold'
          }`}
          dir="ltr"
          style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}
        >
          {lang === 'ar' ? game.nameAr : game.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground md:text-sm">
          {l(game.tagline)}
        </p>

        <div className="mt-auto pt-3">
          <span className="game-card-browse flex w-full items-center justify-between gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-[hsl(var(--wine))] transition">
            <span>{t.card.browse}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
          </span>
        </div>
      </div>
    </Link>
  );
}
