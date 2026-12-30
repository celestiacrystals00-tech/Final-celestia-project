import { useState } from 'react';
import { ArrowLeft, Info, KeyRound, ShoppingBag } from 'lucide-react';
import { AccountAuthNotice } from '../components/AccountAuthNotice';
import { SparkleStar } from '../components/Logo';
import { PriceDisplay } from '../components/PriceDisplay';
import { QtyStepper } from '../components/QtyStepper';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import {
  hasFixedPrice,
  type GameItem,
  type GamePackage,
} from '../data/catalog';
import { formatNumberSpace, formatPkgLabel } from '../data/i18n';
import {
  HEARTOPIA_FIELDS,
  ROBLOX_FIELDS,
  isAccountAuthGame,
} from '../lib/orderValidation';
import { useToast } from '../context/ToastContext';

function PackageCard({ game, pkg }: { game: GameItem; pkg: GamePackage }) {
  const { t, lang } = useI18n();
  const { settings, resolveImageSrc, handleImageError } = useStore();
  const { add } = useCart();
  const { toast } = useToast();
  const [qty, setQty] = useState(1);

  const label = formatPkgLabel(game, pkg, lang);
  const priced = hasFixedPrice(pkg);
  const rawImg = pkg.image || game.image;

  return (
    <div
      className="soft-card flex flex-col rounded-[1.5rem] p-2"
      data-testid={`card-package-${pkg.id}`}
    >
      <div className="relative aspect-[5/3] overflow-hidden rounded-[1.1rem] bg-secondary">
        <img
          src={resolveImageSrc(rawImg)}
          alt={label}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => handleImageError(rawImg)}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,hsl(343_50%_20%/.65))]" />
        <SparkleStar className="absolute end-2 top-2 h-4 w-4 text-[hsl(30_60%_98%)]" />
        {pkg.amount !== null && (
          <p className="absolute bottom-2 start-3 text-xl font-extrabold tabular-nums text-[hsl(30_60%_98%)] md:text-2xl">
            <bdi dir="ltr">{formatNumberSpace(pkg.amount)}</bdi>
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-1.5 pb-1.5 pt-2.5">
        <p className="text-sm font-bold text-[hsl(var(--wine))]">{label}</p>

        <p
          className={`flex flex-wrap items-baseline gap-1.5 text-sm font-bold ${
            priced ? 'text-foreground' : 'text-[hsl(var(--rose))]'
          }`}
          data-testid={`text-price-${pkg.id}`}
        >
          <PriceDisplay amountDzd={pkg.priceDzd} />
          {pkg.regularPriceDzd !== null && pkg.regularPriceDzd > 0 && (
            <s
              className="text-xs font-normal text-muted-foreground"
              data-testid={`text-regular-price-${pkg.id}`}
            >
              <PriceDisplay amountDzd={pkg.regularPriceDzd} />
            </s>
          )}
        </p>

        <div className="mt-auto flex flex-col gap-2 pt-1">
          <QtyStepper
            size="sm"
            value={qty}
            onChange={(next) => setQty(Math.min(settings.maxQty, Math.max(1, next)))}
            label={t.game.qtyFor(label)}
            id={pkg.id}
          />
          <button
            type="button"
            data-testid={`button-add-${pkg.id}`}
            onClick={() => {
              add(game.slug, pkg.id, qty);
              toast({
                title: t.game.added,
                description: t.game.addedDesc(`${lang === 'ar' ? game.nameAr : game.name} · ${label}`, qty),
                actionHref: '/cart',
                actionLabel: t.game.viewCart,
              });
              setQty(1);
            }}
            className="btn-rose inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-bold active:scale-[0.98] sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            {t.game.add}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameDetailPage({ slug }: { slug: string }) {
  const { t, l, lang } = useI18n();
  const { getGameBySlug, resolveImageSrc, handleImageError } = useStore();
  const game = getGameBySlug(slug);

  if (!game) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="text-3xl">{t.game.notFound}</h1>
        <p className="mt-2 text-muted-foreground">{t.game.notFoundBody}</p>
        <Link href="/games" className="btn-rose mt-6 inline-block rounded-full px-6 py-3 font-bold">
          {t.game.back}
        </Link>
      </div>
    );
  }

  const currencyText = l(game.currency);

  return (
    <>
      <section className="hero-wash">
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-6">
          <Link
            href="/games"
            data-testid="link-back-games"
            className="inline-flex items-center gap-1.5 rounded-full bg-card/85 px-3.5 py-1.5 text-sm font-semibold text-[hsl(var(--wine))] hover:bg-card"
          >
            <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
            {t.game.back}
          </Link>

          <div className="mt-6 grid items-center gap-6 md:grid-cols-[280px_1fr] md:gap-10">
            <img
              src={resolveImageSrc(game.image)}
              alt={lang === 'ar' ? game.nameAr : game.name}
              referrerPolicy="no-referrer"
              onError={() => handleImageError(game.image)}
              className="mx-auto aspect-[4/5] w-48 -rotate-2 rounded-[1.6rem] border-[6px] border-[hsl(30_60%_99%)] object-cover shadow-[0_24px_50px_-24px_hsl(343_50%_30%/.55)] md:w-full"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--rose))] rtl:normal-case rtl:tracking-normal">
                {t.categories[game.category]}
                {currencyText ? ` · ${currencyText}` : ''}
              </p>
              <h1 className="mt-2 text-4xl leading-tight md:text-6xl" data-testid="text-game-name">
                <bdi>{lang === 'ar' ? game.nameAr : game.name}</bdi>
              </h1>
              <p className="mt-3 max-w-xl text-foreground/75">{l(game.description)}</p>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[hsl(var(--wine))]">
                {game.slug === 'heartopia' ? (
                  <span>
                    {t.game.need(
                      `${HEARTOPIA_FIELDS.uidLabel[lang]} · ${HEARTOPIA_FIELDS.serverLabel[lang]} · ${HEARTOPIA_FIELDS.emailLabel[lang]}`
                    )}
                  </span>
                ) : game.slug === 'roblox' ? (
                  <span>{t.game.need(ROBLOX_FIELDS.usernameLabel[lang])}</span>
                ) : (
                  <span>{t.game.need(l(game.accountLabel))}</span>
                )}
                {game.server && (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground">·</span>
                    <span>{t.game.needServer(l(game.server.label))}</span>
                  </>
                )}
                {game.platform && (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground">·</span>
                    <span>{t.game.needServer(l(game.platform.label))}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span className="inline-flex items-center gap-1">
                  <KeyRound className="h-3.5 w-3.5 text-[hsl(var(--rose))]" />
                  {t.game.never}
                </span>
              </div>

              {game.slug === 'roblox' && (
                <div className="mt-4">
                  <AccountAuthNotice slug="roblox" />
                </div>
              )}

              {game.note && !isAccountAuthGame(game.slug) && (
                <p className="mt-4 max-w-xl rounded-2xl bg-card/85 p-3.5 text-xs text-[hsl(var(--wine))]">
                  {l(game.note)}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-10">
        <h2 className="text-3xl">{t.game.packages}</h2>
        <p
          className="mt-2 flex max-w-2xl items-start gap-2 rounded-2xl bg-secondary/70 p-3 text-xs text-[hsl(var(--wine))]"
          data-testid="text-illustrative-note"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {game.packageNote ? l(game.packageNote) : t.game.illustrative}
        </p>

        {(() => {
          const visiblePkgs = game.packages
            .filter((pkg) => pkg.available !== false)
            .slice()
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          return visiblePkgs.length === 0 ? (
            <div className="soft-card mt-6 rounded-[1.8rem] p-8 text-center">
              <p className="font-bold text-[hsl(var(--wine))]">{t.price.onRequest}</p>
              <p className="mt-1 text-sm text-muted-foreground">{l(game.description)}</p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {visiblePkgs.map((pkg) => (
                <PackageCard key={pkg.id} game={game} pkg={pkg} />
              ))}
            </div>
          );
        })()}

        {game.slug === 'heartopia' && (
          <div className="mt-6 max-w-2xl">
            <AccountAuthNotice slug="heartopia" />
          </div>
        )}
      </section>
    </>
  );
}
