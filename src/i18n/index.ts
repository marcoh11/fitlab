// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import es from './es.json';
import en from './en.json';

export const languages = ['es', 'en'] as const;
export type Lang = (typeof languages)[number];
export type Dict = typeof es;
export type Key = keyof Dict;

const dicts: Record<Lang, Dict> = { es, en };

export function useTranslations(lang: Lang) {
  const dict = dicts[lang];
  return (key: Key) => dict[key];
}

export function getDict(lang: Lang): Dict {
  return dicts[lang];
}

export function getLangStaticPaths() {
  return languages.map((lang) => ({ params: { lang } }));
}

export const otherLang = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');
