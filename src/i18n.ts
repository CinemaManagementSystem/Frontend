import i18n from 'i18next';
import { initReactI18next, useTranslation as useReactI18nTranslation } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import km from './locales/km.json';

export const resources = {
  en: {
    translation: en,
  },
  km: {
    translation: km,
  },
} as const;

export type TranslationDictionary = typeof en;

export type CallableTranslation = {
  (key: string, defaultValue?: string): string;
} & TranslationDictionary;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'km'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['path', 'localStorage', 'navigator', 'htmlTag'],
      lookupFromPathIndex: 0,
      caches: ['localStorage'],
    },
  });

// Keep <html lang> in sync so the browser and CSS (:lang(km)) apply Khmer typography.
const syncHtmlLang = (lng?: string) => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng?.startsWith('km') ? 'km' : 'en';
};
syncHtmlLang(i18n.resolvedLanguage || i18n.language);
i18n.on('languageChanged', syncHtmlLang);

export function useTranslation() {
  const { t: translateFn, i18n: i18nInstance } = useReactI18nTranslation();
  const currentLng = (i18nInstance?.resolvedLanguage || i18nInstance?.language || 'en').startsWith('km') ? 'km' : 'en';
  const dict = (currentLng === 'km' ? km : en) as TranslationDictionary;

  const fn = (key: string, defaultValue?: string): string => {
    return translateFn(key, defaultValue ? { defaultValue } : undefined) || defaultValue || key;
  };

  const t = Object.assign(fn, dict) as CallableTranslation;

  return {
    t,
    i18n: i18nInstance || i18n,
    language: currentLng,
    changeLanguage: (lng: 'en' | 'km') => i18n.changeLanguage(lng),
  };
}

export default i18n;
