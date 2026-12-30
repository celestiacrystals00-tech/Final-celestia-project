import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';
import { loadCloudApprovedReviews } from '../lib/firestoreStore';
import { SparkleStar } from './Logo';
import { ReviewPhotoLightbox, type LightboxPhoto } from './ReviewPhotoLightbox';

export interface PublicReview {
  id: string;
  rating: number;
  comment: string;
  name: string | null;
  createdAt: string;
  photos?: Array<{ id: string; url: string }>;
}

export interface ReviewsResponse {
  averageRating: number;
  totalApproved: number;
  reviews: PublicReview[];
}

export function StarRow({ rating, label }: { rating: number; label: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-[hsl(var(--primary))]"
      role="img"
      aria-label={label}
    >
      {Array.from({ length: 5 }, (_, idx) => (
        <Star
          key={idx}
          className={`h-4 w-4 ${idx < rating ? 'fill-current' : 'opacity-30'}`}
        />
      ))}
    </span>
  );
}

function ReviewCard({
  review,
  floatDelay = 0,
  onOpenPhoto,
  fullWidth = false,
}: {
  review: PublicReview;
  floatDelay?: number;
  onOpenPhoto: (photos: LightboxPhoto[], idx: number) => void;
  fullWidth?: boolean;
}) {
  const { t, lang } = useI18n();
  const { resolveImageSrc, handleImageError } = useStore();
  const formattedDate = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-DZ', {
    dateStyle: 'medium',
  }).format(new Date(review.createdAt));
  const photos = Array.isArray(review.photos) ? review.photos : [];

  return (
    <article
      data-card
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      style={{ animationDelay: `${floatDelay}s` }}
      className={`review-card-float soft-card flex shrink-0 snap-start flex-col rounded-[1.6rem] p-5 ${
        fullWidth ? 'w-full' : 'w-[min(82vw,320px)] max-w-[320px] sm:w-[280px]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <StarRow rating={review.rating} label={t.reviews.starsLabel(review.rating)} />
        <time dateTime={review.createdAt} className="text-xs text-muted-foreground">
          {formattedDate}
        </time>
      </div>
      <p className="mt-3 min-h-14 text-sm leading-relaxed text-foreground/85">
        “{review.comment}”
      </p>

      {photos.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${
            photos.length === 1
              ? 'grid-cols-1'
              : photos.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-3'
          }`}
          data-testid={`review-photos-${review.id}`}
        >
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onOpenPhoto(photos, idx)}
              aria-label={lang === 'ar' ? 'عرض الصورة بحجم أكبر' : 'View photo larger'}
              className={`group relative overflow-hidden rounded-xl border border-[hsl(var(--rose))]/25 bg-secondary transition hover:border-[hsl(var(--rose))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--rose))] ${
                photos.length === 1 ? 'aspect-[16/10]' : 'aspect-square'
              }`}
            >
              <img
                src={resolveImageSrc(photo.url)}
                alt={lang === 'ar' ? 'إثبات إتمام الشحن' : 'Top-up proof photo'}
                loading="lazy"
                onError={() => handleImageError(photo.url)}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      )}

      <p className="mt-auto truncate pt-3 text-sm font-bold text-[hsl(var(--wine))]">
        {review.name || t.reviews.anonymous}
      </p>
    </article>
  );
}

export function ReviewSummary({ averageRating, totalApproved }: { averageRating: number; totalApproved: number }) {
  const { t } = useI18n();
  return (
    <div
      className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm text-[hsl(var(--wine))]"
      data-testid="text-review-summary"
    >
      <Star className="h-4 w-4 fill-current text-[hsl(var(--primary))]" aria-hidden="true" />
      <strong className="tabular-nums">{averageRating.toFixed(1)}</strong>
      <span>{t.reviews.outOfFive}</span>
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">{t.reviews.approvedCount(totalApproved)}</span>
    </div>
  );
}

export function usePublicReviews(refreshKey = 0) {
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch('/api/reviews', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      loadCloudApprovedReviews().catch(() => null),
    ])
      .then(([serverJson, cloudJson]) => {
        if (!active) return;
        const serverMs = Number(serverJson?.updatedAtMs) || 0;
        const cloudMs = Number(cloudJson?.updatedAtMs) || 0;
        if (cloudJson && cloudMs >= serverMs && (cloudMs > 0 || !serverJson)) {
          const list = cloudJson.reviews;
          const avg =
            list.length > 0
              ? list.reduce((sum, r) => sum + r.rating, 0) / list.length
              : 0;
          setData({
            averageRating: avg,
            totalApproved: list.length,
            reviews: list,
          });
          setError(false);
        } else if (serverJson) {
          setData(serverJson as ReviewsResponse);
          setError(false);
        } else {
          setError(true);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return { data, loading, error };
}

export function ReviewsCarousel() {
  const { t, dir } = useI18n();
  const { data, loading, error } = usePublicReviews();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const idxRef = useRef(0);
  const [lightbox, setLightbox] = useState<{ photos: LightboxPhoto[]; index: number } | null>(null);

  if (loading) {
    return (
      <p className="flex items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <SparkleStar className="h-4 w-4 text-[hsl(var(--rose))]" />
        {t.reviews.loading}
      </p>
    );
  }

  if (error || !data) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground" role="status">
        {t.reviews.loadError}
      </p>
    );
  }

  const list = data.reviews.slice(0, 12);

  const step = (delta: number) => {
    const el = trackRef.current;
    if (!el || list.length === 0) return;
    const next = Math.max(0, Math.min(list.length - 1, idxRef.current + delta));
    const card = el.querySelectorAll<HTMLElement>('[data-card]')[next];
    if (!card) return;
    idxRef.current = next;
    el.scrollTo({
      left: el.scrollLeft + card.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - card.offsetWidth) / 2,
      behavior: 'smooth',
    });
  };

  if (list.length === 0) {
    return (
      <>
        <div className="mb-4 text-center">
          <ReviewSummary averageRating={data.averageRating} totalApproved={data.totalApproved} />
        </div>
        <div className="soft-card rounded-[1.6rem] p-7 text-center text-sm text-muted-foreground">
          {t.reviews.empty}
          <p className="mt-2 text-xs">{t.reviews.moderationNote}</p>
        </div>
      </>
    );
  }

  return (
    <div className="relative">
      <div className="mb-4 text-center">
        <ReviewSummary averageRating={data.averageRating} totalApproved={data.totalApproved} />
      </div>
      <div
        ref={trackRef}
        role="region"
        aria-label={t.home.reviewsRegion}
        dir={dir}
        className={`no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-3 pt-1 ${
          list.length === 1 ? 'justify-center' : ''
        }`}
        data-testid="carousel-reviews"
      >
        {list.map((rev, i) => (
          <ReviewCard
            key={rev.id}
            review={rev}
            floatDelay={i * -0.9}
            onOpenPhoto={(photos, index) => setLightbox({ photos, index })}
          />
        ))}
      </div>
      {list.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t.home.prev}
            className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary"
          >
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t.home.next}
            className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary"
          >
            <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
          </button>
        </div>
      )}

      <ReviewPhotoLightbox
        photos={lightbox?.photos ?? []}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
        onChangeIndex={(nextIdx) =>
          setLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </div>
  );
}

export function ReviewsGrid({ refreshKey = 0 }: { refreshKey?: number }) {
  const { t } = useI18n();
  const { data, loading, error } = usePublicReviews(refreshKey);
  const [lightbox, setLightbox] = useState<{ photos: LightboxPhoto[]; index: number } | null>(null);

  if (loading) {
    return (
      <p className="flex items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <SparkleStar className="h-4 w-4 text-[hsl(var(--rose))]" />
        {t.reviews.loading}
      </p>
    );
  }

  if (error || !data) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground" role="status">
        {t.reviews.loadError}
      </p>
    );
  }

  return (
    <>
      <div className="mb-5 text-center">
        <ReviewSummary averageRating={data.averageRating} totalApproved={data.totalApproved} />
      </div>
      {data.reviews.length === 0 ? (
        <p className="soft-card rounded-3xl p-8 text-center text-sm text-muted-foreground">
          {t.reviews.empty}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="list-approved-reviews">
          {data.reviews.map((rev, i) => (
            <ReviewCard
              key={rev.id}
              review={rev}
              floatDelay={i * -0.9}
              fullWidth
              onOpenPhoto={(photos, index) => setLightbox({ photos, index })}
            />
          ))}
        </div>
      )}

      <ReviewPhotoLightbox
        photos={lightbox?.photos ?? []}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
        onChangeIndex={(nextIdx) =>
          setLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </>
  );
}
