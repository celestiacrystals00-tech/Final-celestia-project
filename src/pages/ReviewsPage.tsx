import React, { useRef, useState } from 'react';
import { ImagePlus, Star, X } from 'lucide-react';
import { ReviewsGrid } from '../components/ReviewsSection';
import { useI18n } from '../context/I18nContext';
import { prepareImageForUpload, type PreparedImagePayload } from '../lib/imageUpload';

const MAX_REVIEW_PHOTOS = 5;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function ReviewsPage() {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [photos, setPhotos] = useState<Array<PreparedImagePayload & { key: string }>>([]);
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [err, setErr] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setErr('');
    const remaining = MAX_REVIEW_PHOTOS - photos.length;
    if (remaining <= 0) {
      setErr(
        isAr
          ? `يمكنك إرفاق ما يصل إلى ${MAX_REVIEW_PHOTOS} صور كحد أقصى مع التقييم.`
          : `You can upload up to ${MAX_REVIEW_PHOTOS} photos per review.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const picked = Array.from(fileList).slice(0, remaining);
    setPreparingPhotos(true);
    try {
      const nextItems: Array<PreparedImagePayload & { key: string }> = [];
      for (const file of picked) {
        if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
          throw new Error(
            isAr
              ? 'يرجى اختيار صور بصيغة JPG أو PNG أو WebP أو GIF فقط.'
              : 'Please select JPG, PNG, WebP, or GIF image files only.'
          );
        }
        const prepared = await prepareImageForUpload(file);
        nextItems.push({
          ...prepared,
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        });
      }
      setPhotos((prev) => [...prev, ...nextItems].slice(0, MAX_REVIEW_PHOTOS));
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : isAr
            ? 'تعذر تجهيز الصورة المختارة.'
            : 'Could not prepare the selected photo.'
      );
    } finally {
      setPreparingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removePhoto = (key: string) => {
    setPhotos((prev) => prev.filter((p) => p.key !== key));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (comment.trim().length < 2) {
      setErr(t.reviews.validationError);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
          name: name.trim() || null,
          orderReference: null,
          images: photos.map(({ mimeType, dataUrl, fileName }) => ({
            mimeType,
            dataUrl,
            fileName,
          })),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(typeof errData?.error === 'string' ? errData.error : 'submit_failed');
      }
      setSubmitted(true);
      setComment('');
      setName('');
      setPhotos([]);
      setRefreshKey((k) => k + 1);
    } catch (error) {
      setErr(
        error instanceof Error && error.message !== 'submit_failed'
          ? error.message
          : t.reviews.submitError
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <header className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">{t.reviews.nav}</p>
        <h1 className="mt-2 text-4xl text-[hsl(var(--wine))] sm:text-5xl">{t.reviews.pageTitle}</h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">{t.reviews.pageSubtitle}</p>
      </header>

      <section className="mt-8" aria-label={t.reviews.pageTitle}>
        <ReviewsGrid refreshKey={refreshKey} />
      </section>

      <section className="mx-auto mt-12 max-w-2xl">
        <form onSubmit={handleSubmit} className="soft-card rounded-[1.8rem] p-6 sm:p-8">
          <h2 className="text-2xl">{t.reviews.formTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.reviews.formSubtitle}</p>

          <div className="mt-5">
            <label className="block text-sm font-bold">{t.reviews.ratingLabel}</label>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={t.reviews.starsLabel(star)}
                  className="rounded-full p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= rating
                        ? 'fill-current text-[hsl(var(--primary))]'
                        : 'text-muted-foreground/30'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="rev-comment" className="block text-sm font-bold">
              {t.reviews.commentLabel}
            </label>
            <textarea
              id="rev-comment"
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.reviews.commentPlaceholder}
              className="mt-1.5 w-full rounded-2xl border border-input bg-card p-3.5 text-sm outline-none focus:border-[hsl(var(--rose))]"
            />
          </div>

          <div className="mt-4">
            <label htmlFor="rev-name" className="block text-sm font-bold">
              {t.reviews.nameLabel}{' '}
              <span className="font-normal text-muted-foreground">{t.reviews.optional}</span>
            </label>
            <input
              id="rev-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              placeholder={t.reviews.namePlaceholder}
              data-testid="input-review-name"
              className="mt-1.5 h-12 w-full rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-[hsl(var(--rose))]"
            />
          </div>

          {/* Optional Proof Photo Upload */}
          <div className="mt-5">
            <label htmlFor="rev-photos" className="block text-sm font-bold">
              {isAr ? 'صور إثبات الشحن' : 'Top-up proof photos'}{' '}
              <span className="font-normal text-muted-foreground">{t.reviews.optional}</span>
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              {isAr
                ? `اختياري: شارك صورة أو أكثر (حتى ${MAX_REVIEW_PHOTOS} صور) تُثبت إتمام الشحن بنجاح.`
                : `Optional: attach one or multiple photos (up to ${MAX_REVIEW_PHOTOS}) showing your completed top-up.`}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <label
                htmlFor="rev-photos"
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-[hsl(var(--rose))]/55 bg-secondary/50 px-4 py-2.5 text-xs font-bold text-[hsl(var(--wine))] transition hover:bg-secondary ${
                  photos.length >= MAX_REVIEW_PHOTOS || preparingPhotos ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                <ImagePlus className="h-4 w-4 text-[hsl(var(--rose))]" />
                <span>
                  {preparingPhotos
                    ? isAr
                      ? 'جارٍ تجهيز الصور...'
                      : 'Preparing photos...'
                    : isAr
                      ? `إضافة صور (${photos.length}/${MAX_REVIEW_PHOTOS})`
                      : `Add photos (${photos.length}/${MAX_REVIEW_PHOTOS})`}
                </span>
                <input
                  ref={fileInputRef}
                  id="rev-photos"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  disabled={photos.length >= MAX_REVIEW_PHOTOS || preparingPhotos}
                  onChange={(e) => void handlePhotoSelect(e)}
                  data-testid="input-review-photos"
                  className="sr-only"
                />
              </label>
            </div>

            {photos.length > 0 && (
              <div
                className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5"
                data-testid="review-photo-previews"
              >
                {photos.map((photo) => (
                  <div
                    key={photo.key}
                    className="group relative aspect-square overflow-hidden rounded-2xl border border-[hsl(var(--rose))]/30 bg-secondary"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.fileName}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.key)}
                      aria-label={isAr ? 'إزالة الصورة' : 'Remove photo'}
                      className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-card/95 text-[hsl(var(--wine))] shadow transition hover:bg-destructive hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {err && (
            <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">
              {err}
            </p>
          )}

          {submitted && (
            <div role="status" className="mt-4 rounded-2xl bg-secondary p-4 text-sm text-[hsl(var(--wine))]">
              <p className="font-bold">{t.reviews.submittedTitle}</p>
              <p className="mt-1 text-xs">{t.reviews.submittedBody}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || preparingPhotos}
            data-testid="button-submit-review"
            className="btn-rose mt-6 w-full rounded-full px-6 py-3.5 text-sm font-bold disabled:opacity-60"
          >
            {submitting ? t.reviews.submitting : t.reviews.submit}
          </button>

          <p className="mt-3 text-center text-xs text-muted-foreground">
            {t.reviews.moderationNote}
          </p>
        </form>
      </section>
    </div>
  );
}
