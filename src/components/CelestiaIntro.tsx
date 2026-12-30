import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { useStore } from '../context/StoreContext';
import { SparkleStar } from './Logo';

const INTRO_SEEN_KEY = 'celestia-intro-seen';

const SPARKLE_PARTICLES = [
  { top: '22%', left: '11%', size: 'h-1.5 w-1.5', delay: '0.1s' },
  { top: '42%', left: '14%', size: 'h-1 w-1', delay: '0.5s' },
  { top: '65%', left: '24%', size: 'h-1.5 w-1.5', delay: '0.3s' },
  { top: '25%', right: '12%', size: 'h-1 w-1', delay: '0.7s' },
  { top: '54%', right: '14%', size: 'h-1.5 w-1.5', delay: '0.2s' },
  { bottom: '20%', right: '32%', size: 'h-1 w-1', delay: '0.6s' },
  { top: '38%', left: '44%', size: 'h-1 w-1', delay: '0.9s' },
  { bottom: '34%', right: '42%', size: 'h-1.5 w-1.5', delay: '0.4s' },
];

type IntroPhase = 'hidden' | 'entering' | 'visible' | 'leaving';

export function CelestiaIntro() {
  const { settings, introPreviewNonce, introPreviewOverride } = useStore();
  const { pathname } = useRouter();
  const [phase, setPhase] = useState<IntroPhase>('hidden');
  const timersRef = useRef<number[]>([]);
  const isPreviewRef = useRef(false);
  const hasEvaluatedInitialRef = useRef(false);

  const activeIntro =
    introPreviewNonce > 0 && introPreviewOverride ? introPreviewOverride : settings.intro;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const dismissNow = useCallback(() => {
    clearTimers();
    setPhase((curr) => (curr === 'hidden' ? 'hidden' : 'leaving'));
    const hideId = window.setTimeout(() => {
      setPhase('hidden');
      isPreviewRef.current = false;
    }, 380);
    timersRef.current.push(hideId);
  }, [clearTimers]);

  const startSequence = useCallback(
    (durationMs: number) => {
      clearTimers();
      const clamped = Math.min(3500, Math.max(1800, Number(durationMs) || 2500));
      const leaveAt = Math.max(1200, clamped - 450);

      setPhase('entering');

      const enterId = window.setTimeout(() => {
        setPhase('visible');
      }, 24);

      const leaveId = window.setTimeout(() => {
        setPhase('leaving');
      }, leaveAt);

      const endId = window.setTimeout(() => {
        setPhase('hidden');
        isPreviewRef.current = false;
      }, clamped);

      timersRef.current.push(enterId, leaveId, endId);
    },
    [clearTimers]
  );

  // Initial first-visit entry check
  useEffect(() => {
    if (hasEvaluatedInitialRef.current) return;
    hasEvaluatedInitialRef.current = true;

    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin') || pathname.startsWith('/sign-in')) return;
    if (!settings.intro.enabled) return;

    try {
      if (window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1') return;
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // continue even if sessionStorage is restricted
    }

    isPreviewRef.current = false;
    startSequence(settings.intro.durationMs);
  }, [pathname, settings.intro.durationMs, settings.intro.enabled, startSequence]);

  // If live settings disable the intro right after boot (before preview), dismiss cleanly
  useEffect(() => {
    if (!settings.intro.enabled && !isPreviewRef.current && phase !== 'hidden') {
      dismissNow();
    }
  }, [dismissNow, phase, settings.intro.enabled]);

  // Triggered from Admin Dashboard "Preview intro"
  useEffect(() => {
    if (introPreviewNonce <= 0) return;
    isPreviewRef.current = true;
    startSequence(activeIntro.durationMs);
  }, [activeIntro.durationMs, introPreviewNonce, startSequence]);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (phase === 'hidden') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissNow();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dismissNow, phase]);

  if (phase === 'hidden') return null;

  const titleText = (activeIntro.title || 'Celestia').trim() || 'Celestia';
  const subtitleText = (activeIntro.subtitle || '').trim();
  const isDefaultCelestia = titleText.toLowerCase() === 'celestia';
  const isVisible = phase === 'visible';
  const isLeaving = phase === 'leaving';

  return (
    <div
      role="presentation"
      aria-hidden="true"
      onClick={dismissNow}
      data-testid="celestia-intro-overlay"
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-hidden px-6 select-none transition-opacity duration-[450ms] ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0'
      } ${isLeaving ? 'pointer-events-none' : 'cursor-pointer'}`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #fff8fa 0%, #fce5ec 46%, #f8cfda 100%)',
      }}
    >
      {/* Dreamy celestial ambient blush aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 start-1/2 h-[380px] w-[380px] -translate-x-1/2 rounded-full bg-white/55 blur-3xl sm:h-[520px] sm:w-[520px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 end-[12%] h-[280px] w-[280px] rounded-full bg-[hsl(346_80%_86%/0.55)] blur-3xl sm:h-[380px] sm:w-[380px]"
      />

      {/* Tiny glowing floating stars & sparkle particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <SparkleStar
          className="intro-star-float absolute start-[13%] top-[14%] h-3.5 w-3.5 text-[hsl(var(--primary))]"
        />
        <SparkleStar
          className="intro-star-float absolute end-[15%] top-[19%] h-4 w-4 text-[hsl(343_55%_42%/0.7)] [animation-delay:0.35s]"
        />
        <SparkleStar
          className="intro-star-float absolute start-[24%] top-[29%] h-2.5 w-2.5 text-white [animation-delay:0.7s]"
        />
        <SparkleStar
          className="intro-star-float absolute end-[23%] top-[33%] h-3 w-3 text-[hsl(var(--primary))] [animation-delay:0.2s]"
        />
        <SparkleStar
          className="intro-star-float absolute bottom-[27%] start-[17%] h-3.5 w-3.5 text-[hsl(var(--primary))] [animation-delay:0.5s]"
        />
        <SparkleStar
          className="intro-star-float absolute bottom-[22%] end-[19%] h-3 w-3 text-[hsl(343_55%_42%/0.65)] [animation-delay:0.85s]"
        />
        <SparkleStar
          className="intro-star-float absolute bottom-[15%] start-[35%] h-2.5 w-2.5 text-white/90 [animation-delay:0.15s]"
        />
        <SparkleStar
          className="intro-star-float absolute start-[52%] top-[13%] h-2.5 w-2.5 text-[hsl(var(--primary))] [animation-delay:0.6s]"
        />

        {SPARKLE_PARTICLES.map((p, idx) => (
          <span
            key={`particle-${idx}`}
            className={`intro-star-float absolute ${p.size} rounded-full bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.95)]`}
            style={{
              top: p.top,
              left: p.left,
              right: p.right,
              bottom: p.bottom,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Center stage: moon + shooting star + Celestia typography */}
      <div
        className={`relative z-10 flex flex-col items-center text-center transition-all duration-700 ease-out ${
          isVisible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-95 opacity-0'
        }`}
      >
        {/* Subtle glowing crescent moon */}
        {activeIntro.showMoon && (
          <div className="intro-moon-glow mb-3 flex items-center justify-center sm:mb-4">
            <svg
              viewBox="0 0 64 64"
              aria-hidden="true"
              className="h-10 w-10 sm:h-12 sm:w-12"
            >
              <defs>
                <linearGradient id="intro-moon-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fff7fa" />
                  <stop offset="55%" stopColor="#f5c0cf" />
                  <stop offset="100%" stopColor="#d97f9a" />
                </linearGradient>
              </defs>
              <path
                d="M39 10a21 21 0 1 0 15 35A17.5 17.5 0 1 1 39 10Z"
                fill="url(#intro-moon-grad)"
              />
              <path
                d="M47 16l1.4 3.8L52 21.2l-3.6 1.4L47 26.4l-1.4-3.8L42 21.2l3.6-1.4Z"
                fill="#fffafc"
              />
            </svg>
          </div>
        )}

        {/* Wordmark with shooting star pass & sparkle burst */}
        <div className="relative inline-flex flex-col items-center">
          {activeIntro.showShootingStar && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-12 -inset-y-6 overflow-visible sm:-inset-x-24"
            >
              <div className="intro-shooting-star absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center">
                <span className="h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-white/85 to-[#fff9fb] shadow-[0_0_12px_rgba(255,255,255,0.95)] sm:w-36" />
                <SparkleStar className="-ms-1.5 h-4 w-4 text-white drop-shadow-[0_0_10px_rgba(242,155,179,0.95)] sm:h-5 sm:w-5" />
              </div>

              <SparkleStar className="intro-sparkle-burst absolute -end-2 top-1 h-4 w-4 text-[hsl(var(--primary))] drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
              <SparkleStar className="intro-sparkle-burst absolute start-2 bottom-2 h-3 w-3 text-white drop-shadow-[0_0_8px_rgba(242,155,179,0.9)]" />
            </div>
          )}

          <div
            dir="ltr"
            className="font-[Fraunces,serif] text-5xl font-medium italic leading-none tracking-[-0.025em] text-[hsl(var(--wine))] drop-shadow-[0_4px_18px_rgba(255,255,255,0.75)] sm:text-7xl"
          >
            {isDefaultCelestia ? (
              <span>
                Celest
                <span className="relative">
                  i
                  <SparkleStar className="intro-sparkle-burst absolute -top-[0.26em] left-1/2 h-[0.34em] w-[0.34em] -translate-x-1/2 text-[hsl(var(--primary))]" />
                </span>
                a
              </span>
            ) : (
              <span>{titleText}</span>
            )}
          </div>

          {subtitleText && (
            <p className="mt-3.5 font-serif text-xs italic tracking-[0.14em] text-[hsl(var(--wine)/0.78)] sm:mt-4 sm:text-sm">
              {subtitleText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
