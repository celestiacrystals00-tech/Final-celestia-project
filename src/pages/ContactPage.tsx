import { Headphones } from 'lucide-react';
import { PageHead } from '../components/PageHead';
import { SocialCards } from '../components/SocialCards';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';

export function ContactPage() {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  return (
    <>
      <PageHead eyebrow={t.contact.eyebrow} title={t.contact.title}>
        {t.contact.sub}
      </PageHead>
      <div className="mx-auto max-w-4xl space-y-6 px-5 pt-8">
        <div className="soft-card flex flex-wrap items-center justify-between gap-4 rounded-[1.8rem] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-[hsl(var(--wine))]">
              <Headphones className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-normal text-[hsl(var(--wine))]">
                {isAr ? 'التواصل والدعم الفني' : 'Contact & Support'}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {isAr
                  ? 'أبلغ عن مشكلة في الموقع أو الدفع أو الطلب مع إمكانية إرفاق لقطات شاشة.'
                  : 'Report a website bug, payment problem, or order issue with optional screenshots.'}
              </p>
            </div>
          </div>
          <Link
            href="/support"
            data-testid="link-contact-open-support"
            className="btn-rose inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <Headphones className="h-4 w-4" />
            {isAr ? 'افتح نموذج الدعم' : 'Open support form'}
          </Link>
        </div>

        <SocialCards />
        <p className="mt-6 text-xs text-muted-foreground">{t.footer.disclaimer}</p>
      </div>
    </>
  );
}

