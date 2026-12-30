import { Link } from '../context/RouterContext';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';

export function SparkleStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 0c.7 5.6 2.4 8.9 12 12-9.6 3.1-11.3 6.4-12 12-.7-5.6-2.4-8.9-12-12C9.6 8.9 11.3 5.6 12 0z" />
    </svg>
  );
}

export function CelestiaMark({
  className = 'text-[1.7rem]',
  showLogoImage = true,
}: {
  className?: string;
  showLogoImage?: boolean;
}) {
  const { settings, catalogReady, resolveImageSrc, handleImageError } = useStore();
  const rawLogo = settings.siteImages?.logo || '/media/games/celestia-logo.png';
  const logoSrc = resolveImageSrc(rawLogo, '/media/games/celestia-logo.png');

  return (
    <span dir="ltr" className={`inline-flex items-center gap-2 leading-none whitespace-nowrap shrink-0 ${className}`}>
      {showLogoImage ? (
        catalogReady ? (
          <img
            src={logoSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => handleImageError(rawLogo)}
            className="h-[1.3em] w-[1.3em] shrink-0 rounded-xl object-contain"
          />
        ) : (
          <span
            aria-hidden="true"
            className="h-[1.3em] w-[1.3em] shrink-0 rounded-xl bg-secondary/70"
          />
        )
      ) : (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="h-[1.3em] w-[1.3em] shrink-0">
          <defs>
            <linearGradient id="cel-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fbe1e7" />
              <stop offset="1" stopColor="#efb4c3" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="20" fill="url(#cel-g)" />
          <path d="M38 14a19 19 0 1 0 12 32A16 16 0 1 1 38 14z" fill="#7a2343" />
          <path d="M44 18l1.6 4.4L50 24l-4.4 1.6L44 30l-1.6-4.4L38 24l4.4-1.6z" fill="#fdf6f0" />
        </svg>
      )}
      <span className="font-[Fraunces,serif] italic tracking-[-0.02em] text-[hsl(var(--wine))]">
        Celest
        <span className="relative">
          i
          <SparkleStar className="absolute -top-[0.28em] left-1/2 h-[0.32em] w-[0.32em] -translate-x-1/2 text-[hsl(var(--primary))]" />
        </span>
        a
      </span>
    </span>
  );
}

export function LogoLink() {
  const { t } = useI18n();
  return (
    <Link
      href="/"
      className="group flex items-center whitespace-nowrap shrink-0"
      aria-label={t.header.home}
      data-testid="link-logo"
    >
      <span className="transition-transform duration-300 group-hover:-translate-y-0.5">
        <CelestiaMark
          showLogoImage
          className="text-[1.3rem] min-[360px]:text-[1.45rem] min-[400px]:text-[1.55rem] sm:text-[1.7rem]"
        />
      </span>
    </Link>
  );
}
