import i18n from '../i18n';
import en from '../locales/en.json';
import km from '../locales/km.json';

export const translations = {
  en,
  km,
} as const;

export type TranslationDictionary = typeof translations.en;

export type CallableTranslation = {
  (key: string, defaultValue?: string): string;
} & TranslationDictionary;

export function useTranslation() {
  const currentLng = (i18n.resolvedLanguage || i18n.language || 'en').startsWith('km') ? 'km' : 'en';
  const dict = (translations[currentLng] || translations.en) as TranslationDictionary;

  const fn = (key: string, defaultValue?: string): string => {
    return i18n.t(key, defaultValue ? { defaultValue } : undefined) || defaultValue || key;
  };

  const t = Object.assign(fn, dict) as CallableTranslation;

  return {
    t,
    i18n,
    language: currentLng,
    changeLanguage: (lng: 'en' | 'km') => i18n.changeLanguage(lng),
  };
}

export default i18n;
