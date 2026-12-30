import { ExternalLink, Instagram, MessageCircle } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useStore } from '../context/StoreContext';

function FacebookCircleIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
    </svg>
  );
}

export function SocialCards() {
  const { t } = useI18n();
  const { settings, getWhatsAppLink } = useStore();

  const channels = [
    {
      name: t.contact.whatsapp,
      detail: settings.whatsappDisplay,
      href: getWhatsAppLink(),
      testId: 'card-contact-whatsapp',
    },
    {
      name: t.contact.instagram,
      detail: '@_celestia_crystals',
      href: settings.instagramUrl,
      testId: 'card-contact-instagram',
    },
    {
      name: t.contact.facebook,
      detail: settings.storeName,
      href: settings.facebookUrl,
      testId: 'card-contact-facebook',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {channels.map((ch) => (
        <a
          key={ch.name}
          href={ch.href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={ch.testId}
          className="soft-card group flex items-center justify-between gap-4 rounded-[1.6rem] p-5 transition hover:-translate-y-0.5"
        >
          <div className="min-w-0">
            <p className="font-bold text-[hsl(var(--wine))]">{ch.name}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground" dir="ltr">
              {ch.detail}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 text-xs font-bold text-[hsl(var(--wine))] transition group-hover:bg-primary">
            {ch.name === t.contact.whatsapp ? (
              <MessageCircle className="h-3.5 w-3.5" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
            {t.contact.open}
          </span>
        </a>
      ))}
    </div>
  );
}

export function SocialIconsRow({
  className = '',
  size = 'md',
}: {
  className?: string;
  size?: 'sm' | 'md';
}) {
  const { t } = useI18n();
  const { settings, getWhatsAppLink } = useStore();
  const btnCls =
    size === 'sm'
      ? 'grid h-8 w-8 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] transition hover:-translate-y-0.5 hover:bg-secondary'
      : 'grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] transition hover:-translate-y-0.5 hover:bg-secondary';
  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <div className={`flex flex-wrap items-center ${size === 'sm' ? 'gap-2' : 'gap-3'} ${className}`}>
      <a
        href={getWhatsAppLink()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.contact.whatsapp}
        data-testid="link-social-whatsapp"
        className={btnCls}
      >
        <MessageCircle className={iconCls} />
      </a>
      <a
        href={settings.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.contact.instagram}
        data-testid="link-social-instagram"
        className={btnCls}
      >
        <Instagram className={iconCls} />
      </a>
      <a
        href={settings.facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.contact.facebook}
        data-testid="link-social-facebook"
        className={btnCls}
      >
        <FacebookCircleIcon className={iconCls} />
      </a>
    </div>
  );
}
