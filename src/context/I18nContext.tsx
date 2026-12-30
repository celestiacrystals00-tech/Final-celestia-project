import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AR, EN, type Lang, type Translations } from '../data/i18n';
import type { LocalizedText } from '../data/catalog';

const LANG_KEY = 'celestia-lang';

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    // ignore storage access errors
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ar')
    ? 'ar'
    : 'en';
}

interface I18nContextValue {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  t: Translations;
  setLang: (next: Lang) => void;
  l: (val: LocalizedText) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectInitialLang());

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.lang = next;
      root.dir = next === 'ar' ? 'rtl' : 'ltr';
    }
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      t: lang === 'ar' ? AR : EN,
      setLang,
      l: (val: LocalizedText) => val[lang] || val.en,
    }),
    [lang, setLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
