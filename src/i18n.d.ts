import type { i18n } from 'i18next';
import type en from './locales/en.json';

export type TranslationDictionary = typeof en;

export type CallableTranslation = {
  (key: string, defaultValue?: string): string;
} & TranslationDictionary;

export interface UseTranslationReturn {
  t: CallableTranslation;
  i18n: i18n;
  language: 'en' | 'km';
  changeLanguage: (lng: 'en' | 'km') => Promise<unknown>;
}

export declare function useTranslation(): UseTranslationReturn;

declare const defaultI18n: i18n;
export default defaultI18n;
