export type Locale = 'en' | 'fr';
export type Text = Record<Locale, string>;

/** The page says which language it is in: `/` is English, `/fr/` is French. */
let locale: Locale = typeof document !== 'undefined' && document.documentElement.lang === 'fr' ? 'fr' : 'en';

export const getLocale = (): Locale => locale;
/** Only for the build, which renders both pages one after the other. */
export const setLocale = (next: Locale): void => {
  locale = next;
};

/** Picks the text in the language of the page. Call it while rendering, not at the top of a module. */
export const t = <T>(text: Record<Locale, T>): T => text[locale];

/** Address of a file in /public, from either page. */
export const publicFile = (path: string): string => `${locale === 'fr' ? '../' : './'}${path}`;

/** "A, B and C" in the language of the page. */
export const list = (items: string[]): string => new Intl.ListFormat(locale === 'fr' ? 'fr' : 'en-GB', { type: 'conjunction' }).format(items);
