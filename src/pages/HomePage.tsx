import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Heart, KeyRound, MessageCircleHeart } from 'lucide-react';
import { motion } from 'motion/react';
import { FaqList } from '../components/FaqList';
import { GameCard } from '../components/GameCard';
import { SparkleStar } from '../components/Logo';
import { PriceDisplay } from '../components/PriceDisplay';
import { ReviewsCarousel } from '../components/ReviewsSection';
import { SocialCards } from '../components/SocialCards';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/catalog';

const CONSTELLATION_STARS = [
  { x: 54, y: 82, scale: 0.45, opacity: 0.34, twinkle: false, delay: 0, duration: 5.8 },
  { x: 148, y: 74, scale: 0.62, opacity: 0.38, twinkle: true, delay: 0, duration: 5.4 },
  { x: 233, y: 107, scale: 0.36, opacity: 0.3, twinkle: false, delay: 0, duration: 5.8 },
  { x: 355, y: 65, scale: 0.48, opacity: 0.34, twinkle: true, delay: 1.3, duration: 6.4 },
  { x: 486, y: 108, scale: 0.55, opacity: 0.36, twinkle: false, delay: 0, duration: 5.8 },
  { x: 112, y: 180, scale: 0.34, opacity: 0.32, twinkle: true, delay: 2.1, duration: 5.8 },
  { x: 207, y: 200, scale: 0.43, opacity: 0.34, twinkle: false, delay: 0, duration: 5.8 },
  { x: 305, y: 164, scale: 0.35, opacity: 0.3, twinkle: true, delay: 0.6, duration: 7 },
  { x: 415, y: 198, scale: 0.52, opacity: 0.36, twinkle: false, delay: 0, duration: 5.8 },
  { x: 525, y: 235, scale: 0.36, opacity: 0.32, twinkle: true, delay: 3.4, duration: 6.2 },
  { x: 67, y: 303, scale: 0.5, opacity: 0.35, twinkle: false, delay: 0, duration: 5.8 },
  { x: 160, y: 332, scale: 0.37, opacity: 0.31, twinkle: true, delay: 1.8, duration: 5.5 },
  { x: 278, y: 292, scale: 0.44, opacity: 0.34, twinkle: false, delay: 0, duration: 5.8 },
  { x: 365, y: 350, scale: 0.52, opacity: 0.36, twinkle: true, delay: 2.8, duration: 7.2 },
  { x: 466, y: 322, scale: 0.36, opacity: 0.31, twinkle: false, delay: 0, duration: 5.8 },
  { x: 552, y: 401, scale: 0.46, opacity: 0.34, twinkle: true, delay: 0.9, duration: 6.3 },
];

const HERO_CARD_SLOTS = [
  { key: 'heroCard1' as const, fallback: '/media/games/genshin.jpg', alt: 'Genshin Impact', cls: 'start-0 top-6 w-[52%] -rotate-6 z-10' },
  { key: 'heroCard2' as const, fallback: '/media/games/lads.jpg', alt: 'Love and Deepspace', cls: 'start-[30%] top-0 w-[46%] rotate-3 z-20' },
  { key: 'heroCard3' as const, fallback: '/media/games/hsr.jpg', alt: 'Honkai: Star Rail', cls: 'end-0 top-[34%] w-[42%] rotate-[8deg] z-30' },
];

function SectionHeading({
  title,
  sub,
  actionHref,
  actionLabel,
  id,
}: {
  title: string;
  sub?: string;
  actionHref?: string;
  actionLabel?: string;
  id?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id={id ? `h-${id}` : undefined} className="text-3xl leading-tight md:text-4xl">
          {title}
        </h2>
        {sub && <p className="mt-1.5 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          data-testid={id ? `link-viewall-${id}` : undefined}
          className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-[hsl(var(--wine))] hover:bg-secondary"
        >
          {actionLabel}
          <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const { t, l, lang } = useI18n();
  const {
    visibleGames,
    offers,
    banners,
    settings,
    catalogReady,
    resolveImageSrc,
    handleImageError,
    getGameBySlug,
    getPackageById,
    getContentText,
    isSectionVisible,
  } = useStore();
  const featuredGames = visibleGames.filter((g) => g.featured);
  const popularGames = visibleGames.filter((g) => g.popular);
  const [bannerSlideIndex, setBannerSlideIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);

  const safeBannerIndex = banners.length > 0 ? bannerSlideIndex % banners.length : 0;

  useEffect(() => {
    if (banners.length <= 1 || bannerPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setBannerSlideIndex((prev) => (prev + 1) % banners.length);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [banners.length, bannerPaused]);

  return (
    <>
      {/* Hero Section */}
      <section className="hero-wash relative overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -end-40 -top-32 z-0 h-[560px] w-[560px] text-[hsl(346_70%_86%)]"
        >
          {CONSTELLATION_STARS.map((s) => (
            <path
              key={`${s.x}-${s.y}`}
              d="M0-8 1.9-1.9 8 0 1.9 1.9 0 8-1.9 1.9-8 0-1.9-1.9Z"
              transform={`translate(${s.x} ${s.y}) scale(${s.scale})`}
              className={s.twinkle ? 'home-background-star home-background-star--twinkle' : 'home-background-star'}
              style={
                s.twinkle
                  ? { animationDelay: `${s.delay}s`, animationDuration: `${s.duration}s` }
                  : { opacity: s.opacity }
              }
            />
          ))}
        </svg>

        <SparkleStar className="twinkle absolute start-[8%] top-10 h-5 w-5 text-[hsl(var(--primary))]" />
        <SparkleStar className="twinkle absolute bottom-16 start-[44%] h-3 w-3 text-[hsl(var(--rose))]" />
        <SparkleStar className="twinkle absolute end-[6%] top-[60%] h-6 w-6 text-[hsl(346_70%_82%)]" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-16">
          <div>
            <p className="rise inline-flex items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-1.5 text-xs font-bold tracking-wide text-[hsl(var(--wine))] shadow-sm">
              <SparkleStar className="h-3.5 w-3.5 text-[hsl(var(--primary))]" />
              {getContentText('hero.badge', t.hero.badge, lang)}
            </p>

            <h1
              className={`rise relative mt-4 font-serif font-medium tracking-[-0.015em] text-[2.6rem] leading-[1.08] sm:text-5xl md:text-6xl ${
                lang === 'en' ? 'italic' : ''
              }`}
            >
              <SparkleStar className="hero-heading-sparkle hero-heading-sparkle--left absolute -start-6 top-2 hidden h-4 w-4 text-[hsl(var(--primary))] sm:block" />
              {getContentText('hero.title', t.hero.title, lang)}
              <Heart
                aria-hidden="true"
                className="ms-2 inline-block h-7 w-7 -translate-y-0.5 fill-[hsl(var(--primary))] text-[hsl(var(--primary))] md:h-9 md:w-9"
              />
            </h1>

            <p className="rise mt-5 max-w-lg text-base leading-relaxed text-foreground/75">
              {getContentText('hero.body', t.hero.body, lang)}
            </p>

            <div className="rise mt-7 flex flex-wrap gap-3">
              <Link
                href="/games"
                data-testid="button-hero-shop"
                className="btn-rose inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-7 text-sm font-bold"
              >
                {t.hero.shop}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <Link
                href="/games?popular=1"
                data-testid="button-hero-browse"
                className="btn-outline inline-flex h-12 items-center whitespace-nowrap rounded-full px-6 text-sm font-bold"
              >
                {t.hero.browse}
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[hsl(var(--wine))]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3.5 py-1.5 shadow-sm">
                <MessageCircleHeart className="h-3.5 w-3.5 text-[hsl(var(--rose))]" />
                {t.hero.chip1}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3.5 py-1.5 shadow-sm">
                <KeyRound className="h-3.5 w-3.5 text-[hsl(var(--rose))]" />
                {t.hero.chip2}
              </span>
            </div>
          </div>

          <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[460px]" aria-hidden="true">
            {HERO_CARD_SLOTS.map((card, i) => {
              const rawSrc = settings.siteImages?.[card.key] || card.fallback;
              const src = resolveImageSrc(rawSrc, card.fallback);
              return (
                <motion.div
                  key={card.key}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.12, duration: 0.65, ease: [0.2, 0.7, 0.2, 1] }}
                  className={`absolute ${card.cls}`}
                >
                  <div className="drift-soft">
                    {catalogReady ? (
                      <img
                        src={src}
                        alt={card.alt}
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(rawSrc)}
                        className="aspect-[4/5] w-full rounded-[1.6rem] border-[6px] border-[hsl(30_60%_99%)] object-cover shadow-[0_24px_50px_-24px_hsl(343_50%_30%/.55)]"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="aspect-[4/5] w-full rounded-[1.6rem] border-[6px] border-[hsl(30_60%_99%)] bg-secondary/80 shadow-[0_24px_50px_-24px_hsl(343_50%_30%/.55)]"
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Promotional Banners */}
      {isSectionVisible('banners') && banners.length > 0 && (
        <section
          className="mx-auto max-w-6xl px-5 pt-10"
          aria-label={lang === 'ar' ? 'العروض الترويجية' : 'Promotional banners'}
          data-testid="banners-carousel"
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          onTouchStart={() => setBannerPaused(true)}
          onTouchEnd={() => setBannerPaused(false)}
        >
          <div className="soft-card relative overflow-hidden rounded-[1.8rem] border border-border">
            <div dir="ltr" className="overflow-hidden">
              <div
                className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translate3d(-${safeBannerIndex * 100}%, 0, 0)` }}
              >
                {banners.map((banner) => {
                  const title = l(banner.title);
                  const subtitle = banner.subtitle ? l(banner.subtitle) : '';
                  const inner = (
                    <div
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                      className="group relative w-full overflow-hidden"
                    >
                      <img
                        src={resolveImageSrc(banner.image)}
                        alt={title || (lang === 'ar' ? 'بانر ترويجي' : 'Promotional banner')}
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(banner.image)}
                        className="aspect-[16/7] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                      />
                      {(title || subtitle) && (
                        <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,hsl(343_50%_15%/.78))] p-5 text-[hsl(30_60%_99%)]">
                          {title && <p className="font-serif text-xl font-semibold md:text-2xl">{title}</p>}
                          {subtitle && <p className="mt-0.5 text-xs opacity-90 sm:text-sm">{subtitle}</p>}
                        </div>
                      )}
                    </div>
                  );

                  if (banner.destination) {
                    const isExternal = /^https?:\/\//i.test(banner.destination);
                    return isExternal ? (
                      <a
                        key={banner.id}
                        href={banner.destination}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full shrink-0"
                      >
                        {inner}
                      </a>
                    ) : (
                      <Link key={banner.id} href={banner.destination} className="w-full shrink-0">
                        {inner}
                      </Link>
                    );
                  }
                  return (
                    <div key={banner.id} className="w-full shrink-0">
                      {inner}
                    </div>
                  );
                })}
              </div>
            </div>

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={lang === 'ar' ? 'البنر السابق' : 'Previous banner'}
                  onClick={() =>
                    setBannerSlideIndex((prev) => (prev - 1 + banners.length) % banners.length)
                  }
                  className="absolute start-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-card/85 text-[hsl(var(--wine))] shadow-md backdrop-blur-sm transition hover:bg-card"
                >
                  <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
                </button>
                <button
                  type="button"
                  aria-label={lang === 'ar' ? 'البنر التالي' : 'Next banner'}
                  onClick={() => setBannerSlideIndex((prev) => (prev + 1) % banners.length)}
                  className="absolute end-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-card/85 text-[hsl(var(--wine))] shadow-md backdrop-blur-sm transition hover:bg-card"
                >
                  <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
                </button>
              </>
            )}
          </div>

          {banners.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {banners.map((banner, idx) => (
                <button
                  key={banner.id}
                  type="button"
                  aria-label={lang === 'ar' ? `الشريحة ${idx + 1}` : `Banner ${idx + 1}`}
                  onClick={() => setBannerSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === safeBannerIndex
                      ? 'w-6 bg-[hsl(var(--wine))]'
                      : 'w-2 bg-border hover:bg-[hsl(var(--rose))]'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Offers & Promotions */}
      {isSectionVisible('offers') && (
        <section className="mx-auto max-w-6xl px-5 pt-14" aria-labelledby="h-offers">
          <SectionHeading id="offers" title={t.home.offersTitle} sub={t.home.offersSub} />
          {offers.length === 0 ? (
            <div
              className="soft-card flex flex-col items-start gap-4 rounded-[1.8rem] p-6 sm:flex-row sm:items-center"
              data-testid="status-no-offers"
            >
              <span className="shrink-0 text-[hsl(var(--wine))]">
                <Gift className="h-6 w-6" />
              </span>
              <div className="flex-1">
                <p className="font-bold text-[hsl(var(--wine))]">{t.offers.noneTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t.offers.noneBody}</p>
              </div>
              <Link
                href="/offers"
                className="btn-outline rounded-full px-6 py-2.5 text-sm font-bold whitespace-nowrap"
                data-testid="link-home-offers"
              >
                {t.nav.offers}
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {offers.map((offer) => {
                const game = getGameBySlug(offer.gameSlug);
                const pkg = game && getPackageById(game, offer.packageId);
                if (!game || !pkg) return null;
                const rawOfferImg = pkg.image || game.image;
                return (
                  <Link
                    key={offer.id}
                    href={`/game/${game.slug}`}
                    className="soft-card flex items-center gap-4 rounded-[1.6rem] p-3"
                  >
                    <img
                      src={resolveImageSrc(rawOfferImg)}
                      alt={lang === 'ar' ? game.nameAr : game.name}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(rawOfferImg)}
                      className="h-20 w-16 rounded-xl object-cover"
                    />
                    <div>
                      <p className="font-bold text-[hsl(var(--wine))]">{l(offer.title)}</p>
                      <p className="text-sm text-muted-foreground">{l(offer.detail)}</p>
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
        </section>
      )}

      {/* Featured Games */}
      {isSectionVisible('featured') && (
        <section className="mx-auto max-w-6xl px-5 pt-14" aria-labelledby="h-featured">
          <SectionHeading
            id="featured"
            title={t.home.featuredTitle}
            sub={t.home.featuredSub}
            actionHref="/games"
            actionLabel={t.home.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {featuredGames.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Games (controlled by visibility toggle) */}
      {isSectionVisible('popular') && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <SectionHeading
            id="popular"
            title={t.home.popularTitle}
            sub={t.home.popularSub}
            actionHref="/games?popular=1"
            actionLabel={t.home.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {popularGames.map((game) => (
              <GameCard key={game.slug} game={game} badge={t.home.popularBadge} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      {isSectionVisible('reviews') && (
        <section className="pt-16">
          <div className="mx-auto max-w-6xl px-5 text-center">
            <h2 className="text-3xl md:text-4xl">{t.home.reviewsTitle}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{t.home.reviewsSub}</p>
          </div>
          <div className="mx-auto mt-6 max-w-6xl px-5">
            <ReviewsCarousel />
          </div>
        </section>
      )}

      {/* Categories */}
      {isSectionVisible('categories') && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <SectionHeading
            id="categories"
            title={t.home.categoriesTitle}
            sub={t.home.categoriesSub}
            actionHref="/games"
            actionLabel={t.home.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/games?cat=${cat}`}
                className="soft-card flex flex-col items-center justify-center rounded-[1.5rem] px-4 py-5 text-center transition hover:-translate-y-0.5 hover:bg-secondary/60"
              >
                <span className="font-serif text-base font-semibold text-[hsl(var(--wine))]">
                  {t.categories[cat]}
                </span>
                <span className="mt-1 text-xs text-muted-foreground">
                  {t.gameCount(visibleGames.filter((g) => g.category === cat).length)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section */}
      {isSectionVisible('faq') && (
        <section className="mx-auto max-w-3xl px-5 pt-16">
          <SectionHeading
            id="faq"
            title={t.home.faqTitle}
            actionHref="/faq"
            actionLabel={t.home.faqAll}
          />
          <FaqList limit={4} />
        </section>
      )}

      {/* Statement & Social Links */}
      {isSectionVisible('statement') && (
        <section className="mx-auto max-w-6xl px-5 pt-16">
          <div className="soft-card rounded-[2rem] p-6 text-center sm:p-8">
            <h2 className="text-2xl text-[hsl(var(--wine))] sm:text-3xl">{t.home.socialTitle}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {getContentText('home.statement', t.home.statement, lang)}
            </p>
            <div className="mt-6 text-start">
              <SocialCards />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
