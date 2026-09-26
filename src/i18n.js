import i18n from 'i18next';
import { initReactI18next, useTranslation as useReactI18nTranslation } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import km from './locales/km.json';

const resources = {
  en: {
    translation: en,
  },
  km: {
    translation: km,
  },
};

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

export function useTranslation() {
  const { t: translateFn, i18n: i18nInstance } = useReactI18nTranslation();
  const currentLng = (i18nInstance?.resolvedLanguage || i18nInstance?.language || 'en').startsWith('km') ? 'km' : 'en';
  const dict = currentLng === 'km' ? km : en;

  const fn = (key, defaultValue) => {
    return translateFn(key, defaultValue ? { defaultValue } : undefined) || defaultValue || key;
  };

  const t = Object.assign(fn, dict);

  return {
    t,
    i18n: i18nInstance || i18n,
    language: currentLng,
    changeLanguage: (lng) => i18n.changeLanguage(lng),
  };
}

export default i18n;
