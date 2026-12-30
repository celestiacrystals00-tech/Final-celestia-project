import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

const BANNER_DISMISSED_KEY = 'celestia-pwa-banner-dismissed';

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export const PWAInstallButton: React.FC<{
  variant?: 'header' | 'menu';
  onAction?: () => void;
}> = ({ variant = 'header', onAction }) => {
  const { lang } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'ios' | 'browser' | null>(null);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    if (isIOS) {
      setGuideMode('ios');
      return;
    }
    setGuideMode('browser');
  };

  if (variant === 'header' && !isInstallable && !isIOS) {
    return null;
  }

  const buttonCls =
    variant === 'menu'
      ? 'btn-rose flex h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold'
      : 'inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-border bg-card px-3 text-xs font-bold text-[hsl(var(--wine))] transition hover:bg-secondary active:scale-95';

  const label =
    variant === 'menu'
      ? lang === 'ar'
        ? 'تثبيت تطبيق سيليستيا'
        : 'Install Celestia App'
      : lang === 'ar'
        ? 'تثبيت'
        : 'Install';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        data-testid={`button-pwa-install-${variant}`}
        className={buttonCls}
      >
        <Download className={variant === 'menu' ? 'h-4 w-4 shrink-0' : 'h-3.5 w-3.5 shrink-0 text-[hsl(var(--rose))]'} />
        <span>{label}</span>
      </button>

      {guideMode && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[hsl(343_40%_16%/.45)] p-4 backdrop-blur-[2px]"
          onClick={() => setGuideMode(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="soft-card w-full max-w-sm rounded-[1.8rem] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Celestia"
                  className="h-10 w-10 rounded-xl border border-border object-cover"
                />
                <div>
                  <h3 className="text-lg font-bold text-[hsl(var(--wine))]">
                    {guideMode === 'ios'
                      ? lang === 'ar'
                        ? 'تثبيت على iPhone / iPad'
                        : 'Install on iPhone / iPad'
                      : lang === 'ar'
                        ? 'تثبيت تطبيق سيليستيا'
                        : 'Install Celestia App'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="grid h-8 w-8 place-items-center rounded-full border border-border bg-card text-[hsl(var(--wine))] hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {guideMode === 'ios' ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-foreground/85">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-[hsl(var(--wine))]">
                    1
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        اضغط على زر <strong>المشاركة</strong>{' '}
                        <Share className="inline h-3.5 w-3.5 text-[hsl(var(--rose))]" /> في شريط متصفح Safari.
                      </>
                    ) : (
                      <>
                        Tap the <strong>Share</strong>{' '}
                        <Share className="inline h-3.5 w-3.5 text-[hsl(var(--rose))]" /> button in Safari&apos;s toolbar.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-[hsl(var(--wine))]">
                    2
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        مرر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.
                      </>
                    ) : (
                      <>
                        Scroll down and tap <strong>Add to Home Screen</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-foreground/85">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-[hsl(var(--wine))]">
                    1
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        افتح الموقع مباشرة في متصفح الهاتف (Chrome أو Edge) واضغط على قائمة المتصفح <strong>⋮</strong>.
                      </>
                    ) : (
                      <>
                        Open the store directly in your phone browser (Chrome or Edge) and tap the browser menu <strong>⋮</strong>.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-[hsl(var(--wine))]">
                    2
                  </span>
                  <span>
                    {lang === 'ar' ? (
                      <>
                        اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                      </>
                    ) : (
                      <>
                        Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideMode(null)}
              className="btn-rose mt-5 h-10 w-full rounded-full text-sm font-bold"
            >
              {lang === 'ar' ? 'حسناً' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const PWAInstallBanner: React.FC = () => {
  const { lang } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(readDismissed);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      <div
        className="soft-card fixed bottom-4 inset-x-4 z-40 flex items-center justify-between gap-3 rounded-[1.4rem] p-3 shadow-xl sm:inset-x-auto sm:start-5 sm:max-w-sm"
        data-testid="banner-pwa-install"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="Celestia"
            className="h-10 w-10 shrink-0 rounded-xl border border-border object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'تثبيت تطبيق سيليستيا' : 'Install Celestia App'}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {lang === 'ar' ? 'وصول سريع من شاشة هاتفك' : 'Quick access from your home screen'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                void install();
              } else if (isIOS) {
                setShowIOSGuide(true);
              }
            }}
            data-testid="button-pwa-banner-install"
            className="btn-rose inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5" />
            {lang === 'ar' ? 'تثبيت' : 'Install'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Dismiss'}
            className="grid h-8 w-8 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:bg-secondary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[hsl(343_40%_16%/.45)] p-4 backdrop-blur-[2px]"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="soft-card w-full max-w-sm rounded-[1.8rem] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[hsl(var(--wine))]">
              {lang === 'ar' ? 'تثبيت على iPhone / iPad' : 'Install on iPhone / iPad'}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-foreground/85">
              {lang === 'ar' ? (
                <>
                  1. اضغط على زر <strong>المشاركة</strong> في Safari.
                  <br />
                  2. مرر واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </>
              ) : (
                <>
                  1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  <br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-rose mt-4 h-10 w-full rounded-full text-sm font-bold"
            >
              {lang === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
