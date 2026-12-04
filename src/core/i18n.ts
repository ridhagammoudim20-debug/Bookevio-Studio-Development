import { Language } from './types';

export function t(lang: Language, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}
