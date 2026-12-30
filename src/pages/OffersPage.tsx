import { Gift, MessageCircle } from 'lucide-react';
import { PageHead } from '../components/PageHead';
import { PriceDisplay } from '../components/PriceDisplay';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { formatPkgLabel } from '../data/i18n';

export function OffersPage() {
  const { t, l, lang } = useI18n();
  const {
    offers,
    resolveImageSrc,
    handleImageError,
    getGameBySlug,
    getPackageById,
    getWhatsAppLink,
  } = useStore();

  return (
    <>
      <PageHead eyebrow={t.offers.eyebrow} title={t.offers.title}>
        {t.offers.sub}
      </PageHead>

      <div className="mx-auto max-w-6xl px-5 pt-8">
        {offers.length === 0 ? (
          <div
            className="soft-card mx-auto flex max-w-xl flex-col items-center rounded-[2rem] px-6 py-14 text-center"
            data-testid="status-no-offers"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-secondary text-[hsl(var(--wine))]">
              <Gift className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-2xl">{t.offers.noneTitle}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t.offers.noneBody}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link
                href="/games"
                className="btn-rose rounded-full px-6 py-3 text-sm font-bold"
                data-testid="link-offers-games"
              >
                {t.offers.browse}
              </Link>
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                data-testid="link-offers-whatsapp"
              >
                <MessageCircle className="h-4 w-4" />
                {t.offers.ask}
              </a>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {offers.map((offer) => {
              const game = getGameBySlug(offer.gameSlug);
              const pkg = game && getPackageById(game, offer.packageId);
              if (!game || !pkg) return null;
              const rawImg = pkg.image || game.image;
              return (
                <Link
                  key={offer.id}
                  href={`/game/${game.slug}`}
                  className="soft-card flex items-center gap-4 rounded-[1.6rem] p-3"
                >
                  <img
                    src={resolveImageSrc(rawImg)}
                    alt={lang === 'ar' ? game.nameAr : game.name}
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError(rawImg)}
                    className="h-24 w-20 rounded-2xl object-cover"
                  />
                  <div>
                    <p className="font-bold text-[hsl(var(--wine))]">{l(offer.title)}</p>
                    <p className="text-sm">
                      <bdi>{lang === 'ar' ? game.nameAr : game.name}</bdi> · {formatPkgLabel(game, pkg, lang)}
                    </p>
                    <p className="text-xs text-muted-foreground">{l(offer.detail)}</p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-2 text-sm font-bold text-[hsl(var(--wine))]">
                      <PriceDisplay amountDzd={offer.salePriceDzd} />
                      {offer.regularPriceDzd !== null && (
                        <s className="text-xs font-normal text-muted-foreground">
                          <PriceDisplay amountDzd={offer.regularPriceDzd} />
                        </s>
                      )}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
