import { ShieldCheck, Sparkles, ExternalLink } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { Link } from '../context/RouterContext';
import { HEARTOPIA_NOTICE, type AccountAuthGameSlug } from '../lib/orderValidation';

export function AccountAuthNotice({
  slug,
  compact = false,
}: {
  slug: AccountAuthGameSlug;
  compact?: boolean;
}) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';

  if (slug === 'heartopia') {
    return (
      <div
        data-testid="notice-heartopia-safe-fast"
        className={`rounded-2xl border border-[hsl(var(--rose))]/45 bg-secondary/75 text-[hsl(var(--wine))] ${
          compact ? 'p-3.5 text-xs' : 'p-5 text-sm'
        }`}
      >
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--rose))]" />
          <div className="min-w-0 flex-1 space-y-1.5 leading-relaxed">
            {isAr ? (
              <>
                <p className="text-start font-bold text-[hsl(var(--wine))]">
                  شحن آمن وسريع ✨
                </p>
                <p className="text-start text-foreground/85">
                  سيتم التعامل مع طلبك بعناية وأمان. نهدف إلى توفير تجربة شحن سلسة وآمنة وسريعة.
                </p>
              </>
            ) : (
              <>
                <p className="text-start font-bold text-[hsl(var(--wine))]">
                  {HEARTOPIA_NOTICE.title}
                </p>
                <p className="text-start text-foreground/85">
                  {HEARTOPIA_NOTICE.body}
                </p>
              </>
            )}
            <Link
              href="/support"
              className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold text-[hsl(var(--rose))] underline underline-offset-2 hover:opacity-80"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isAr
                  ? 'لا نطلب كلمة المرور أبدًا — تواصل مع الدعم عند الحاجة.'
                  : 'We never ask for passwords — contact Support for official authorization if needed.'}
              </span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="notice-roblox-auth"
      className={`rounded-2xl border border-[hsl(var(--rose))]/35 bg-secondary/65 text-[hsl(var(--wine))] ${
        compact ? 'p-3 text-xs' : 'max-w-xl p-3.5 text-xs'
      }`}
    >
      <div className="flex items-start gap-2.5 leading-relaxed">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--rose))]" />
        <div className="min-w-0 flex-1 space-y-1">
          <p>
            {isAr
              ? 'لا نطلب أو نخزّن كلمات مرور Roblox أبداً. إذا كان تسجيل الدخول مطلوباً، سيتم استخدام طريقة تفويض رسمية وآمنة عبر فريق الدعم.'
              : 'We never collect or store Roblox passwords. If login is required, official secure account authorization will be provided by our support team.'}
          </p>
          <Link
            href="/support"
            className="inline-flex items-center gap-1 font-bold text-[hsl(var(--rose))] underline underline-offset-2 hover:opacity-80"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            <span>{isAr ? 'التواصل والدعم' : 'Contact & Support'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
