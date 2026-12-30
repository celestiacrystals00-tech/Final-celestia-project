import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';

export interface LightboxPhoto {
  id: string;
  url: string;
}

export function ReviewPhotoLightbox({
  photos,
  index,
  onClose,
  onChangeIndex,
}: {
  photos: LightboxPhoto[];
  index: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}) {
  const { lang } = useI18n();
  const { resolveImageSrc, handleImageError } = useStore();
  const isOpen = index !== null && photos.length > 0 && Boolean(photos[index]);

  useEffect(() => {
    if (!isOpen || index === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((index + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((index - 1 + photos.length) % photos.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, index, photos.length, onClose, onChangeIndex]);

  if (!isOpen || index === null) return null;
  const active = photos[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'معاينة صورة التقييم' : 'Review photo preview'}
      data-testid="review-photo-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[hsl(343_45%_12%/.86)] p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
        className="absolute end-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-card/95 text-[hsl(var(--wine))] shadow-lg transition hover:bg-card"
      >
        <X className="h-5 w-5" />
      </button>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((index - 1 + photos.length) % photos.length);
            }}
            aria-label={lang === 'ar' ? 'الصورة السابقة' : 'Previous photo'}
            className="absolute start-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-[hsl(var(--wine))] shadow-lg transition hover:bg-card sm:start-6"
          >
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((index + 1) % photos.length);
            }}
            aria-label={lang === 'ar' ? 'الصورة التالية' : 'Next photo'}
            className="absolute end-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-[hsl(var(--wine))] shadow-lg transition hover:bg-card sm:end-6"
          >
            <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
          </button>
        </>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88vh] max-w-4xl flex-col items-center gap-3"
      >
        <img
          src={resolveImageSrc(active.url)}
          alt={lang === 'ar' ? 'إثبات إتمام الشحن' : 'Top-up proof photo'}
          onError={() => handleImageError(active.url)}
          className="max-h-[80vh] w-auto max-w-full rounded-[1.5rem] border-4 border-card/90 object-contain shadow-2xl"
        />
        {photos.length > 1 && (
          <p
            dir="ltr"
            className="rounded-full bg-card/90 px-3.5 py-1 text-xs font-bold tabular-nums text-[hsl(var(--wine))]"
          >
            {index + 1} / {photos.length}
          </p>
        )}
      </div>
    </div>
  );
}
